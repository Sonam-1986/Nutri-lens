import json

from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

from nutrition import extract_json, get_catalog, llm_text, require_user, resolve

router = APIRouter(prefix="/api/ai")
SLOTS = ["breakfast", "morning_snack", "lunch", "evening_snack", "dinner"]
DIET_ALLOWED = {
    "vegan": {"vegan"}, "vegetarian": {"vegan", "veg"}, "eggetarian": {"vegan", "veg", "egg"},
    "pescatarian": {"vegan", "veg", "egg", "fish"}, "non_vegetarian": {"vegan", "veg", "egg", "fish", "meat"},
}
RESTRICTION_ALLERGEN = {"lactose_intolerance": "lactose", "gluten_intolerance": "gluten", "peanut_allergy": "peanut",
                        "nut_allergy": "nut", "soy_allergy": "soy"}


class Context(BaseModel):
    targets: dict = Field(default_factory=dict)
    diet_type: str | None = None
    restrictions: list[str] = Field(default_factory=list)
    other_allergies: str | None = Field(default=None, max_length=300)
    fitness_goal: str | None = None
    age: float | None = None
    gender: str | None = None
    bmi: float | None = None
    intake: dict = Field(default_factory=dict)


class ReportIn(Context):
    concerns: list[str] = Field(min_length=1, max_length=15)
    description: str | None = Field(default=None, max_length=1500)


def allowed_catalog(catalog: dict, ctx: Context) -> dict:
    diets = DIET_ALLOWED.get(ctx.diet_type or "non_vegetarian", DIET_ALLOWED["non_vegetarian"])
    blocked = {RESTRICTION_ALLERGEN[r] for r in ctx.restrictions if r in RESTRICTION_ALLERGEN}
    return {k: e for k, e in catalog.items()
            if (e.get("diet") or "veg") in diets and not blocked.intersection(e.get("allergens") or [])}


DIET_RULES = {
    "vegetarian": "Indian vegetarian: NO meat, poultry, fish, seafood or EGGS (dairy is fine).",
    "vegan": "Vegan: NO meat, poultry, fish, seafood, eggs, dairy (milk, curd, paneer, ghee, butter) or honey.",
    "eggetarian": "Eggetarian: eggs and dairy allowed; NO meat, poultry, fish or seafood.",
    "pescatarian": "Pescatarian: fish, seafood, eggs and dairy allowed; NO meat or poultry.",
    "non_vegetarian": "Non-vegetarian: all foods allowed.",
}
ALLERGEN_WORDS = {"lactose": "milk, curd, paneer, cheese, cream, lassi, kheer and other lactose-containing dairy",
                  "gluten": "wheat, roti, bread, semolina/rava, barley, rye and other gluten foods",
                  "peanut": "peanuts, groundnut and peanut oil/butter", "nut": "almonds, cashews, walnuts and other tree nuts",
                  "soy": "soy, tofu, soy milk and soya chunks"}


def diet_rules(ctx: Context) -> str:
    blocked = [ALLERGEN_WORDS[RESTRICTION_ALLERGEN[r]] for r in ctx.restrictions if r in RESTRICTION_ALLERGEN]
    rules = DIET_RULES.get(ctx.diet_type or "", "No diet type set: any foods allowed.")
    avoid = "; ".join(blocked) or "none"
    return (f"STRICT FOOD RULES (apply to every food you mention): {rules} Must avoid due to restrictions: {avoid}. "
            f"Other allergies: {ctx.other_allergies or 'none'}. Never suggest a forbidden food, not even as an option.")


@router.post("/diet-plan")
async def diet_plan(ctx: Context, authorization: str | None = Header(default=None)):
    await require_user(authorization)
    foods = allowed_catalog(await get_catalog(authorization), ctx)
    menu = "\n".join(f"{k} | {e['name']} | units: {', '.join(u for u in e['units'] if u != 'g')} | "
                     f"per 100g: {round(e['per_100g']['kcal'])} kcal, P{e['per_100g']['protein']}g" for k, e in foods.items())
    system = f"""You are a nutrition planner. Build a one-day meal plan using ONLY these foods (key | name | units | per 100 g):
{menu}
Return ONLY JSON: {{"meals": {{"breakfast": [{{"key": "...", "quantity": 1, "unit": "..."}}], "morning_snack": [], "lunch": [], "evening_snack": [], "dinner": []}}, "notes": ["short practical tips"]}}
Aim close to the daily targets, keep meals realistic and culturally familiar (Indian home food welcome), 1-4 items per meal.
"quantity" is the NUMBER OF UNITS (e.g. 2 roti, 1 katori, 0.5 plate), never grams.
Other allergies to avoid: {ctx.other_allergies or 'none'}. Never add medical claims."""
    data = extract_json(await llm_text(system, f"Targets: {json.dumps(ctx.targets)}. Goal: {ctx.fitness_goal}."))
    catalog = await get_catalog(authorization)
    meals = {}
    for slot in SLOTS:
        picks = [p for p in (data.get("meals", {}).get(slot) or []) if p.get("key") in foods]
        items = [await resolve({**p, "portion_given": True}, catalog) for p in picks[:5]]
        for it in items:
            grams = it["units"].get(it["unit"], 1)
            if it["unit"] != "g" and it["quantity"] > 6 and grams > 1:  # model returned grams instead of units
                it["quantity"] = max(0.5, round(it["quantity"] / grams * 2) / 2)
        meals[slot] = items
    if not any(meals.values()):
        raise HTTPException(502, "Could not build a plan, please try again")
    return {"meals": meals, "notes": [str(n)[:300] for n in data.get("notes", [])][:6]}


@router.post("/wellness-report")
async def wellness_report(body: ReportIn, authorization: str | None = Header(default=None)):
    await require_user(authorization)
    system = """You are a careful nutrition and wellness educator (not a doctor). Write a general wellness report.
Never diagnose, never promise cures, never recommend medicines or supplement doses. Respect the user's diet type and allergies in all food suggestions.
Base nutrition comments on the logged intake provided; say when data is limited. NutriLens only tracks energy, protein, carbs, fat, fibre, sugar and sodium.
Return ONLY JSON with keys:
{"overview": "...", "nutrition_factors": ["..."], "relevant_nutrients": [{"nutrient": "...", "why": "...", "food_sources": ["..."]}],
"recommended_foods": ["..."], "meal_suggestions": [{"meal": "Breakfast|Lunch|Dinner|Snacks", "suggestion": "..."}],
"lifestyle": ["..."], "general_advice": ["..."], "see_doctor_when": ["..."]}
Be concise: overview max 70 words; each list max 4 short items (max 20 words each); relevant_nutrients max 4."""
    ctx = body.model_dump()
    data = extract_json(await llm_text(f"{system}\n{diet_rules(body)}", f"User context: {json.dumps(ctx)}", model=("anthropic", "claude-haiku-4-5-20251001")))
    return {"report": data}
