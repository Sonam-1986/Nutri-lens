"""NutriLens reference nutrition table: values per 100 g (edible portion, as eaten)."""

USDA = "USDA FoodData Central (SR Legacy)"
IFCT = "IFCT 2017, National Institute of Nutrition (India)"
RECIPE = "Standard Indian home recipe estimate (IFCT 2017 ingredient values)"
LABEL = "Typical Indian dairy label values"

# key: (name, aliases, kcal, protein, carbs, fat, fibre, sugar, sodium_mg, units{label: grams}, default_unit, source)
FOODS = {
    "egg_boiled": ("Boiled egg", "hard boiled egg, anda", 155, 12.6, 1.1, 10.6, 0, 1.1, 124, {"egg": 50}, "egg", USDA),
    "egg_fried": ("Fried egg", "egg fry, bull's eye", 196, 13.6, 0.8, 14.8, 0, 0.4, 207, {"egg": 46}, "egg", USDA),
    "egg_omelette": ("Omelette", "omelet, masala omelette", 154, 10.6, 0.6, 11.7, 0, 0.3, 155, {"2-egg omelette": 120}, "2-egg omelette", USDA),
    "egg_bhurji": ("Scrambled egg / egg bhurji", "scrambled eggs", 149, 10.0, 1.6, 11.0, 0, 1.4, 145, {"katori": 100}, "katori", USDA),
    "egg_curry": ("Egg curry", "anda curry", 140, 8.0, 5.0, 10.0, 1.0, 2.0, 350, {"katori": 150}, "katori", RECIPE),
    "bread_white": ("White bread", "bread slice, sandwich bread", 266, 7.6, 49.4, 3.3, 2.7, 5.3, 491, {"slice": 25}, "slice", USDA),
    "bread_brown": ("Brown / whole-wheat bread", "brown bread, wheat bread, whole wheat bread", 247, 13.0, 41.3, 3.4, 6.8, 5.6, 450, {"slice": 32}, "slice", USDA),
    "roti": ("Roti / chapati (no ghee)", "chapati, chapatti, phulka, fulka, wheat roti", 240, 8.0, 48.0, 1.1, 8.3, 0.4, 5, {"roti": 40}, "roti", RECIPE),
    "roti_ghee": ("Roti with ghee", "ghee roti, chapati with ghee", 290, 7.6, 45.6, 6.0, 7.9, 0.4, 5, {"roti": 42}, "roti", RECIPE),
    "paratha": ("Plain paratha", "parantha, lachha paratha", 294, 6.5, 39.0, 12.0, 7.0, 0.5, 200, {"paratha": 65}, "paratha", RECIPE),
    "aloo_paratha": ("Aloo paratha", "potato paratha", 242, 5.5, 33.0, 10.0, 4.5, 1.0, 320, {"paratha": 120}, "paratha", RECIPE),
    "puri": ("Puri", "poori", 350, 6.5, 42.0, 17.0, 4.5, 0.5, 150, {"puri": 25}, "puri", RECIPE),
    "rice_white": ("Cooked white rice", "rice, plain rice, chawal, steamed rice, boiled rice", 130, 2.7, 28.2, 0.3, 0.4, 0.1, 1, {"katori": 150, "cup": 158, "plate": 250}, "katori", USDA),
    "rice_brown": ("Cooked brown rice", "brown rice", 123, 2.7, 25.6, 1.0, 1.6, 0.2, 4, {"katori": 150, "cup": 195}, "katori", USDA),
    "jeera_rice": ("Jeera rice", "cumin rice", 160, 2.8, 28.0, 4.0, 0.6, 0.1, 200, {"katori": 150, "plate": 250}, "katori", RECIPE),
    "veg_pulao": ("Veg pulao", "pulav, vegetable pulao", 150, 3.0, 24.0, 4.6, 1.5, 1.0, 260, {"katori": 150, "plate": 250}, "plate", RECIPE),
    "chicken_biryani": ("Chicken biryani", "biryani", 170, 9.0, 21.0, 5.5, 0.8, 0.8, 380, {"plate": 300, "katori": 150}, "plate", RECIPE),
    "veg_biryani": ("Veg biryani", "vegetable biryani", 155, 3.5, 24.0, 5.0, 1.8, 1.2, 330, {"plate": 300, "katori": 150}, "plate", RECIPE),
    "curd_rice": ("Curd rice", "dahi chawal, thayir sadam", 120, 3.0, 19.0, 3.4, 0.5, 2.0, 200, {"katori": 200}, "katori", RECIPE),
    "khichdi": ("Khichdi (rice + moong dal)", "khichri, kichdi, dal khichdi", 120, 4.5, 20.0, 2.5, 2.3, 0.4, 230, {"katori": 200, "plate": 300}, "katori", RECIPE),
    "dal": ("Dal (toor/moong, with tadka)", "daal, toor dal, arhar dal, moong dal, masoor dal, yellow dal, dal tadka, dal fry", 116, 6.8, 15.8, 3.0, 4.0, 0.8, 290, {"katori": 150}, "katori", RECIPE),
    "dal_makhani": ("Dal makhani", "maa ki dal, black dal", 140, 6.0, 13.0, 7.0, 4.0, 1.5, 320, {"katori": 150}, "katori", RECIPE),
    "rajma": ("Rajma curry", "kidney bean curry, rajma masala", 115, 5.5, 15.0, 3.5, 5.0, 1.5, 300, {"katori": 150}, "katori", RECIPE),
    "chole": ("Chole / chana masala", "chickpea curry, chana, chhole", 140, 6.5, 18.0, 5.0, 6.0, 2.5, 320, {"katori": 150}, "katori", RECIPE),
    "sambar": ("Sambar", "sambhar", 65, 3.2, 8.5, 2.0, 2.4, 2.0, 300, {"katori": 150}, "katori", RECIPE),
    "rasam": ("Rasam", "saaru", 30, 1.0, 4.5, 1.0, 0.8, 1.5, 350, {"katori": 150}, "katori", RECIPE),
    "poha": ("Poha", "kanda poha, aval, beaten rice, flattened rice", 165, 3.2, 27.0, 5.0, 1.5, 1.8, 280, {"plate": 150, "katori": 100}, "plate", RECIPE),
    "upma": ("Upma", "rava upma, sooji upma, uppittu", 150, 3.6, 22.0, 5.2, 1.8, 1.2, 300, {"plate": 150, "katori": 100}, "plate", RECIPE),
    "idli": ("Idli", "idly, rice idli", 130, 4.0, 27.0, 0.4, 1.5, 0.3, 250, {"idli": 40}, "idli", RECIPE),
    "dosa": ("Plain dosa", "dosai, sada dosa", 190, 4.2, 29.0, 6.2, 1.4, 0.4, 260, {"dosa": 80}, "dosa", RECIPE),
    "masala_dosa": ("Masala dosa", "potato masala dosa", 195, 4.0, 28.0, 7.5, 2.2, 1.5, 300, {"dosa": 180}, "dosa", RECIPE),
    "medu_vada": ("Medu vada", "vada, urad vada, vadai", 280, 8.0, 26.0, 16.0, 4.0, 0.8, 300, {"vada": 50}, "vada", RECIPE),
    "uttapam": ("Uttapam", "uthappam, onion uttapam", 170, 4.5, 26.0, 5.0, 2.0, 1.2, 280, {"uttapam": 120}, "uttapam", RECIPE),
    "coconut_chutney": ("Coconut chutney", "nariyal chutney, chutney", 220, 2.5, 8.0, 20.0, 4.5, 3.0, 200, {"tbsp": 15, "katori": 50}, "tbsp", RECIPE),
    "dhokla": ("Dhokla", "khaman dhokla, khaman", 160, 6.5, 24.0, 4.5, 2.0, 3.5, 450, {"piece": 30}, "piece", RECIPE),
    "besan_chilla": ("Besan chilla", "chilla, gram flour pancake, cheela", 190, 8.5, 22.0, 7.5, 4.0, 2.0, 280, {"chilla": 70}, "chilla", RECIPE),
    "paneer": ("Paneer", "cottage cheese, raw paneer", 265, 18.3, 1.2, 20.8, 0, 1.2, 18, {"cube": 20, "katori": 100}, "katori", IFCT),
    "palak_paneer": ("Palak paneer", "spinach paneer, saag paneer", 135, 6.8, 5.5, 9.8, 2.2, 1.5, 320, {"katori": 150}, "katori", RECIPE),
    "paneer_butter_masala": ("Paneer butter masala", "paneer makhani, shahi paneer, paneer curry", 210, 7.5, 8.0, 16.5, 1.2, 4.0, 380, {"katori": 150}, "katori", RECIPE),
    "mixed_veg_sabzi": ("Mixed vegetable sabzi", "sabzi, sabji, subzi, veg curry, vegetable curry, mix veg", 85, 2.2, 9.0, 4.6, 3.0, 3.0, 250, {"katori": 150}, "katori", RECIPE),
    "aloo_sabzi": ("Aloo sabzi", "potato sabzi, aloo curry, aloo bhaji, jeera aloo", 110, 1.9, 14.0, 5.2, 1.8, 1.0, 260, {"katori": 150}, "katori", RECIPE),
    "bhindi_sabzi": ("Bhindi sabzi", "okra, bhindi fry, bhindi masala", 90, 2.0, 8.0, 5.5, 3.2, 1.5, 230, {"katori": 150}, "katori", RECIPE),
    "aloo_gobi": ("Aloo gobi", "cauliflower potato sabzi, gobi sabzi", 95, 2.3, 10.5, 5.0, 2.8, 2.2, 250, {"katori": 150}, "katori", RECIPE),
    "chicken_curry": ("Chicken curry", "chicken masala, chicken gravy", 150, 13.0, 5.0, 9.0, 1.0, 2.0, 400, {"katori": 150}, "katori", RECIPE),
    "fish_curry": ("Fish curry", "machli curry, meen curry", 120, 13.0, 4.0, 6.0, 0.8, 1.5, 380, {"katori": 150}, "katori", RECIPE),
    "chicken_breast": ("Grilled chicken breast", "chicken breast, boiled chicken", 165, 31.0, 0, 3.6, 0, 0, 74, {"piece": 120}, "piece", USDA),
    "samosa": ("Samosa", "aloo samosa", 310, 5.0, 32.0, 18.0, 3.0, 2.0, 420, {"samosa": 60}, "samosa", RECIPE),
    "pakora": ("Pakora", "pakoda, bhajji, bhaji", 300, 7.0, 28.0, 18.0, 4.0, 2.0, 400, {"piece": 20}, "piece", RECIPE),
    "raita": ("Raita", "boondi raita, cucumber raita", 60, 2.8, 5.0, 3.0, 0.4, 4.0, 150, {"katori": 100}, "katori", RECIPE),
    "kheer": ("Kheer", "rice kheer, payasam", 130, 3.8, 18.0, 4.5, 0.2, 13.0, 50, {"katori": 100}, "katori", RECIPE),
    "gulab_jamun": ("Gulab jamun", "gulabjamun", 375, 4.0, 55.0, 15.0, 0.3, 45.0, 30, {"piece": 40}, "piece", RECIPE),
    "chai": ("Masala chai (milk + sugar)", "tea, chai, milk tea", 37, 1.1, 5.5, 1.1, 0, 5.4, 15, {"cup": 150}, "cup", RECIPE),
    "coffee_milk": ("Coffee with milk + sugar", "filter coffee, coffee", 40, 1.3, 5.8, 1.3, 0, 5.6, 18, {"cup": 150}, "cup", RECIPE),
    "lassi_sweet": ("Sweet lassi", "lassi", 90, 3.0, 13.0, 3.0, 0, 12.5, 45, {"glass": 250}, "glass", RECIPE),
    "buttermilk": ("Buttermilk / chaas", "chaas, chhaas, mattha, majjige", 25, 1.5, 2.2, 1.0, 0, 2.0, 180, {"glass": 250}, "glass", RECIPE),
    "milk_whole": ("Whole milk", "milk, full cream milk, doodh", 61, 3.2, 4.8, 3.3, 0, 5.1, 43, {"glass": 250, "cup": 240}, "glass", USDA),
    "milk_toned": ("Toned milk", "toned milk, low fat milk", 58, 3.1, 4.7, 3.0, 0, 4.7, 45, {"glass": 250, "cup": 240}, "glass", LABEL),
    "curd": ("Curd / dahi (plain)", "dahi, yogurt, yoghurt, plain curd", 61, 3.5, 4.7, 3.3, 0, 4.7, 46, {"katori": 150, "tbsp": 15}, "katori", USDA),
    "oats_cooked": ("Oats porridge (with water)", "oatmeal, oats", 71, 2.5, 12.0, 1.5, 1.7, 0.3, 4, {"katori": 150, "cup": 234}, "katori", USDA),
    "banana": ("Banana", "kela", 89, 1.1, 22.8, 0.3, 2.6, 12.2, 1, {"banana": 118}, "banana", USDA),
    "apple": ("Apple", "seb", 52, 0.3, 13.8, 0.2, 2.4, 10.4, 1, {"apple": 182}, "apple", USDA),
    "orange": ("Orange", "santra, narangi", 47, 0.9, 11.8, 0.1, 2.4, 9.4, 0, {"orange": 131}, "orange", USDA),
    "mango": ("Mango", "aam", 60, 0.8, 15.0, 0.4, 1.6, 13.7, 1, {"mango": 200, "cup": 165}, "mango", USDA),
    "papaya": ("Papaya", "papita", 43, 0.5, 10.8, 0.3, 1.7, 7.8, 8, {"cup": 145}, "cup", USDA),
    "potato_boiled": ("Boiled potato", "aloo, potato", 87, 1.9, 20.1, 0.1, 1.8, 0.9, 4, {"potato": 150}, "potato", USDA),
    "cucumber": ("Cucumber", "kheera, salad", 15, 0.7, 3.6, 0.1, 0.5, 1.7, 2, {"cup": 104}, "cup", USDA),
    "peanuts": ("Peanuts (roasted)", "moongphali, groundnuts", 585, 23.7, 21.5, 49.7, 8.0, 4.2, 6, {"handful": 28, "tbsp": 9}, "handful", USDA),
    "almonds": ("Almonds", "badam", 579, 21.2, 21.6, 49.9, 12.5, 4.4, 1, {"almond": 1.2, "handful": 28}, "handful", USDA),
    "ghee": ("Ghee", "clarified butter", 900, 0, 0, 99.5, 0, 0, 2, {"tsp": 5, "tbsp": 13}, "tsp", USDA),
    "butter": ("Butter (salted)", "makhan", 717, 0.9, 0.1, 81.1, 0, 0.1, 643, {"tsp": 5, "tbsp": 14}, "tsp", USDA),
    "sugar": ("Sugar", "cheeni, shakkar", 387, 0, 100, 0, 0, 100, 1, {"tsp": 4}, "tsp", USDA),
}

NUTRIENT_KEYS = ("kcal", "protein", "carbs", "fat", "fibre", "sugar", "sodium")


def food_entry(key: str) -> dict:
    name, aliases, *vals, units, default_unit, source = FOODS[key]
    return {
        "name": name,
        "aliases": aliases,
        "per_100g": dict(zip(NUTRIENT_KEYS, vals)),
        "units": {**units, "g": 1},
        "default_unit": default_unit,
        "source": source,
        **food_tags(key),
    }


def catalog_prompt() -> str:
    lines = []
    for key, (name, aliases, *_vals, units, default_unit, _src) in FOODS.items():
        lines.append(f"{key} | {name} | {aliases} | units: {', '.join(units)} (default {default_unit})")
    return "\n".join(lines)


NONVEG = {"chicken_curry": "meat", "chicken_breast": "meat", "chicken_biryani": "meat", "fish_curry": "fish"}
EGG = {"egg_boiled", "egg_fried", "egg_omelette", "egg_bhurji", "egg_curry"}
VEGAN = {"rice_white", "rice_brown", "rajma", "chole", "sambar", "rasam", "poha", "upma", "idli", "dosa", "masala_dosa",
         "medu_vada", "uttapam", "coconut_chutney", "dhokla", "besan_chilla", "mixed_veg_sabzi", "aloo_sabzi",
         "bhindi_sabzi", "aloo_gobi", "samosa", "pakora", "roti", "puri", "oats_cooked", "banana", "apple", "orange",
         "mango", "papaya", "potato_boiled", "cucumber", "peanuts", "almonds", "sugar", "veg_pulao", "veg_biryani"}
LACTOSE = {"paneer", "palak_paneer", "paneer_butter_masala", "dal_makhani", "curd_rice", "raita", "kheer",
           "gulab_jamun", "chai", "coffee_milk", "lassi_sweet", "buttermilk", "milk_whole", "milk_toned", "curd", "butter",
           "ghee", "roti_ghee"}
GLUTEN = {"bread_white", "bread_brown", "roti", "roti_ghee", "paratha", "aloo_paratha", "puri", "samosa", "upma", "oats_cooked"}
ALLERGEN_EXTRA = {"peanuts": ["peanut"], "poha": ["peanut"], "almonds": ["nut"]}
HIGHLIGHTS = {"paneer": ["calcium"], "curd": ["calcium"], "milk_whole": ["calcium"], "milk_toned": ["calcium"],
              "palak_paneer": ["calcium", "iron"], "almonds": ["calcium", "healthy_fat"], "peanuts": ["healthy_fat"],
              "rajma": ["iron"], "chole": ["iron"], "dal": ["iron"], "besan_chilla": ["iron"],
              "buttermilk": ["calcium"], "raita": ["calcium"]}
SLOTS = {"breakfast": {"egg_boiled", "egg_omelette", "egg_bhurji", "bread_brown", "poha", "upma", "idli", "dosa",
                       "masala_dosa", "uttapam", "besan_chilla", "oats_cooked", "paratha", "aloo_paratha", "milk_toned",
                       "milk_whole", "chai", "coffee_milk", "dhokla"},
         "snack": {"banana", "apple", "orange", "mango", "papaya", "peanuts", "almonds", "dhokla", "buttermilk",
                   "lassi_sweet", "curd", "egg_boiled", "samosa", "pakora", "chai", "cucumber"}}


def food_tags(key: str) -> dict:
    diet = NONVEG.get(key) or ("egg" if key in EGG else "vegan" if key in VEGAN else "veg")
    allergens = (["lactose"] if key in LACTOSE else []) + (["gluten"] if key in GLUTEN else []) + ALLERGEN_EXTRA.get(key, [])
    slots = [s for s, keys in SLOTS.items() if key in keys] or ["lunch", "dinner"]
    return {"diet": diet, "allergens": allergens, "highlights": HIGHLIGHTS.get(key, []), "meal_slots": slots}
