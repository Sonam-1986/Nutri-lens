import asyncio
import json
import logging
import os
import re
import uuid

import httpx
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field
import time
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone, ImageContent

from nutrition_data import FOODS, NUTRIENT_KEYS, food_entry

router = APIRouter(prefix="/api/nutrition")
USDA_SOURCE = "USDA FoodData Central"
_usda_cache: dict[str, dict | None] = {}
_catalog: dict = {"at": 0.0, "data": None}


def _row_entry(r: dict) -> dict:
    return {"name": r["name"], "aliases": r.get("aliases") or "",
            "per_100g": {k: float(r.get(k) or 0) for k in NUTRIENT_KEYS},
            "units": {**(r.get("units") or {}), "g": 1}, "default_unit": r["default_unit"], "source": r["source"],
            "diet": r.get("diet"), "allergens": r.get("allergens") or []}


async def get_catalog(authorization: str) -> dict:
    if _catalog["data"] and time.time() - _catalog["at"] < 300:
        return _catalog["data"]
    rows = []
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(f"{os.environ['SUPABASE_URL']}/rest/v1/food_items",
                                 params={"select": "*", "is_active": "eq.true"},
                                 headers={"apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"], "Authorization": authorization})
        if r.status_code == 200:
            rows = r.json()
    except httpx.HTTPError:
        rows = []
    if not rows:  # food_items table not created yet: use the bundled seed values
        return {k: food_entry(k) for k in FOODS}
    _catalog.update(at=time.time(), data={r["key"]: _row_entry(r) for r in rows})
    return _catalog["data"]


def catalog_prompt(catalog: dict) -> str:
    return "\n".join(f"{k} | {e['name']} | {e['aliases']} | units: {', '.join(u for u in e['units'] if u != 'g')} (default {e['default_unit']})"
                     for k, e in catalog.items())


FALLBACK_MODEL = ("gemini", "gemini-3-flash-preview")
TEXT_FALLBACKS = [("gemini", "gemini-3-flash-preview"), ("openai", "gpt-5.4-mini"), ("anthropic", "claude-haiku-4-5-20251001")]
IMAGE_FALLBACKS = [("gemini", "gemini-3-flash-preview"), ("anthropic", "claude-sonnet-4-6")]
AI_DEADLINE = 50  # seconds: stay under the 60 s proxy limit
# The Universal Key limits parallel requests; queue our calls so they don't trip "concurrent_request_limit" (429).
_llm_slots_by_loop: dict = {}


def _llm_slots() -> asyncio.Semaphore:
    loop = asyncio.get_running_loop()
    if loop not in _llm_slots_by_loop:
        _llm_slots_by_loop.clear()  # old loops are gone; keep one semaphore per live loop
        _llm_slots_by_loop[loop] = asyncio.Semaphore(2)
    return _llm_slots_by_loop[loop]


async def _llm_once(system: str, text: str, image_b64: str | None, model: tuple) -> str:
    chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=str(uuid.uuid4()), system_message=system)
    chat.with_model(*model)
    msg = UserMessage(text=text, file_contents=[ImageContent(image_base64=image_b64)] if image_b64 else None)
    out = ""
    async for ev in chat.stream_message(msg):
        if isinstance(ev, TextDelta):
            out += ev.content
        elif isinstance(ev, StreamDone):
            break
    if not out.strip():
        raise RuntimeError("empty AI response")
    return out


async def llm_text(system: str, text: str, image_b64: str | None = None, model=("anthropic", "claude-sonnet-4-6")) -> str:
    """Call the AI with retries and automatic fallback to other providers, within one deadline."""
    model = tuple(model)
    chain = [model] + [m for m in (IMAGE_FALLBACKS if image_b64 else TEXT_FALLBACKS) if m != model]
    attempts = [chain[0], chain[0]] + chain[1:]  # retry the preferred model once before switching
    deadline = time.monotonic() + AI_DEADLINE
    last_err: Exception | None = None
    for i, m in enumerate(attempts):
        remaining = deadline - time.monotonic()
        if remaining < 3:
            break
        try:
            async with _llm_slots():
                remaining = deadline - time.monotonic()
                if remaining < 3:
                    break
                return await asyncio.wait_for(_llm_once(system, text, image_b64, m), timeout=min(30, remaining))
        except asyncio.TimeoutError as e:
            last_err = e
        except Exception as e:  # provider errors (auth, rate limits, outages) -> retry / fallback
            msg = str(e).lower()
            if "budget" in msg or "402" in msg:
                raise HTTPException(402, "AI balance is exhausted, please top up the Universal Key balance.")
            last_err = e
            if "429" in msg or "rate" in msg or "concurrent" in msg:
                await asyncio.sleep(min(1.5 * (i + 1), 4))
        logging.warning("LLM %s failed: %s", m, str(last_err)[:200])
    if isinstance(last_err, asyncio.TimeoutError):
        raise HTTPException(504, "The AI took too long to respond. Please try again.")
    busy = "rate" in str(last_err).lower() or "429" in str(last_err)
    raise HTTPException(503, "The AI service is busy, please try again in a minute." if busy else "The AI service is unavailable right now, please try again.")


def extract_json(out: str) -> dict:
    match = re.search(r"\{.*\}", out, re.S)
    if not match:
        raise HTTPException(502, "The AI response could not be read, please try again")
    try:
        return json.loads(match.group(0))
    except json.JSONDecodeError:
        raise HTTPException(502, "The AI response could not be read, please try again")


def build_system(catalog: dict, image: bool = False) -> str:
    task = ("You identify every distinct food visible in a meal photo and estimate its portion." if image
            else "You split a meal description into individual food items.")
    return f"""{task} You NEVER provide nutrition numbers.
Reference catalog (key | name | aliases | serving units):
{catalog_prompt(catalog)}

Return ONLY JSON: {{"items": [{{"input": "<the words for this item>", "key": "<catalog key or null>", "name": "<clean food name>",
"quantity": <number or null>, "unit": "<unit>", "portion_given": <true|false>, "usda_query": "<short generic English USDA search phrase>", "grams_per_unit": <number>}}]}}
Rules:
- Use a catalog key when the food clearly matches it (aliases, Hindi/regional names, spelling variants). Otherwise key = null.
- For catalog items, unit must be one of that item's units or "g"; map "slices", "pieces", "bowl", "katori" etc. to the closest listed unit.
- If the user gave grams or ml, use unit "g" with that number.
- If no quantity/portion was stated for an item (e.g. "poha", "rice", "dal with chai"), set portion_given=false and quantity=null. Words like "a", "an", "one", "2" count as a stated quantity.
- For non-catalog items give a realistic grams_per_unit for the unit and a usda_query (e.g. "pasta cooked", "pizza cheese").
- Ignore words that are not foods. If nothing edible is described or visible, return {{"items": []}}.
{"- For photos: always estimate a quantity from what is visible and set portion_given=false (it is a visual estimate)." if image else ""}"""


class AnalyzeIn(BaseModel):
    text: str = Field(min_length=1, max_length=600)


class ScanIn(BaseModel):
    image_base64: str = Field(min_length=100, max_length=8_000_000)


async def require_user(authorization: str | None) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Not signed in")
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            f"{os.environ['SUPABASE_URL']}/auth/v1/user",
            headers={"apikey": os.environ["SUPABASE_PUBLISHABLE_KEY"], "Authorization": authorization},
        )
    if r.status_code != 200:
        raise HTTPException(401, "Session expired, please log in again")
    return r.json()["id"]


_NUM_WORDS = {"a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "half": 0.5, "ek": 1, "do": 2, "teen": 3}


def _norm(t: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", " ", t.lower()).strip()


def offline_parse(text: str, catalog: dict) -> list[dict]:
    """Match a typed meal against the food database without AI (used when every AI provider is down)."""
    names = []
    for key, e in catalog.items():
        for n in [e["name"], key.replace("_", " "), *e["aliases"].split(",")]:
            for part in re.split(r"[/()]", n):
                if _norm(part):
                    names.append((_norm(part), key))
    names.sort(key=lambda x: -len(x[0]))
    items = []
    for piece in re.split(r",|;|\+|&|\band\b|\bwith\b|\baur\b|\n", text, flags=re.I):
        words = _norm(piece)
        if not words:
            continue
        qty, unit, rest = None, None, words
        m = re.match(r"^(\d+(?:\.\d+)?)\s*(g|gm|gms|grams?|ml)?\b\s*(.*)$", rest)
        if m:
            qty, unit, rest = float(m.group(1)), ("g" if m.group(2) else None), m.group(3)
        else:
            first, _, tail = rest.partition(" ")
            if first in _NUM_WORDS:
                qty, rest = _NUM_WORDS[first], tail
        padded = f" {rest} "
        key = next((k for n, k in names if f" {n} " in padded or f" {n}s " in padded), None)
        if key is None:
            key = next((k for n, k in names if len(n) >= 4 and n in rest), None)
        entry_units = catalog[key]["units"] if key else {}
        if unit is None and key:
            unit = next((u for u in entry_units if u != "g" and re.search(rf"\b{re.escape(_norm(u))}s?\b", rest)), None)
        items.append({"input": piece.strip(), "key": key, "name": catalog[key]["name"] if key else rest.strip(),
                      "quantity": qty, "unit": unit or (catalog[key]["default_unit"] if key else "serving"),
                      "portion_given": qty is not None, "usda_query": rest.strip(), "grams_per_unit": 100})
    return items


async def parse_meal(text: str, catalog: dict) -> list[dict]:
    try:
        return extract_json(await llm_text(build_system(catalog), text)).get("items", [])
    except HTTPException as e:
        if e.status_code in (502, 503, 504):
            logging.warning("AI unavailable (%s), using offline food matching", e.status_code)
            return offline_parse(text, catalog)
        raise


def _usda_value(nutrients: list[dict], *names: str) -> float:
    for n in nutrients:
        if n.get("nutrientName") in names and (n.get("unitName") or "").upper() in ("G", "MG", "KCAL"):
            return float(n.get("value") or 0)
    return 0.0


async def usda_lookup(query: str) -> dict | None:
    q = query.strip().lower()
    if q in _usda_cache:
        return _usda_cache[q]
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            r = await client.get(
                "https://api.nal.usda.gov/fdc/v1/foods/search",
                params={"api_key": os.environ.get("USDA_API_KEY") or "DEMO_KEY", "query": q, "pageSize": 5,
                        "dataType": "Foundation,SR Legacy,Survey (FNDDS)"},
            )
        r.raise_for_status()
        foods = r.json().get("foods", [])
    except (httpx.HTTPError, ValueError):
        return None  # not cached: a temporary outage should not stick
    result = None
    for f in foods:
        nut = f.get("foodNutrients", [])
        kcal = next((n["value"] for n in nut if n.get("nutrientName") == "Energy" and n.get("unitName") == "KCAL"), None)
        if kcal is None:
            continue
        result = {
            "name": f["description"],
            "source": f"{USDA_SOURCE} ({f.get('dataType')}, FDC #{f.get('fdcId')})",
            "per_100g": {
                "kcal": float(kcal),
                "protein": _usda_value(nut, "Protein"),
                "carbs": _usda_value(nut, "Carbohydrate, by difference"),
                "fat": _usda_value(nut, "Total lipid (fat)"),
                "fibre": _usda_value(nut, "Fiber, total dietary"),
                "sugar": _usda_value(nut, "Sugars, total including NLEA", "Total Sugars", "Sugars, Total"),
                "sodium": _usda_value(nut, "Sodium, Na"),
            },
        }
        break
    _usda_cache[q] = result
    return result


def _num(v) -> float | None:
    try:
        v = float(v)
        return v if v > 0 else None
    except (TypeError, ValueError):
        return None


async def resolve(item: dict, catalog: dict) -> dict:
    qty = _num(item.get("quantity"))
    key = item.get("key")
    base = {"id": str(uuid.uuid4()), "input": item.get("input") or item.get("name") or "",
            "portion_estimated": qty is None or item.get("portion_given") is False, "grams_estimated": False}
    if key in catalog:
        entry = catalog[key]
        unit = item.get("unit") if item.get("unit") in entry["units"] else entry["default_unit"]
        if unit == "g" and qty is None:
            unit = entry["default_unit"]
        return {**base, "key": key, "found": True, "name": entry["name"], "source": entry["source"],
                "per_100g": entry["per_100g"], "units": entry["units"], "unit": unit, "quantity": qty or 1}

    name = (item.get("name") or base["input"]).strip()
    unit = (item.get("unit") or "serving").strip()[:30] or "serving"
    gpu = 1 if unit == "g" else (_num(item.get("grams_per_unit")) or 100)
    units = {unit: gpu, "g": 1}
    found = await usda_lookup(item.get("usda_query") or name)
    if not found:
        return {**base, "key": None, "found": False, "name": name, "source": None, "per_100g": None,
                "units": units, "unit": unit, "quantity": qty or 1}
    return {**base, "key": None, "found": True, "name": name, "matched_name": found["name"], "source": found["source"],
            "per_100g": found["per_100g"], "units": units, "unit": unit, "quantity": qty or 1,
            "grams_estimated": unit != "g"}


@router.post("/analyze")
async def analyze(body: AnalyzeIn, authorization: str | None = Header(default=None)):
    await require_user(authorization)
    catalog = await get_catalog(authorization)
    parsed = await parse_meal(body.text.strip(), catalog)
    items = [await resolve(i, catalog) for i in parsed[:15]]
    return {"items": items, "nutrients": list(NUTRIENT_KEYS)}


@router.post("/scan")
async def scan(body: ScanIn, authorization: str | None = Header(default=None)):
    await require_user(authorization)
    catalog = await get_catalog(authorization)
    b64 = body.image_base64.split(",", 1)[-1]
    out = await llm_text(build_system(catalog, image=True), "Identify the foods in this meal photo.", b64, ("openai", "gpt-5.4"))
    items = [await resolve(i, catalog) for i in extract_json(out).get("items", [])[:12]]
    for i in items:
        i["portion_estimated"] = True
    return {"items": items}
