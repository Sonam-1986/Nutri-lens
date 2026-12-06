# Manual stress check: 8 parallel real parse_meal calls, run in two separate event loops
import asyncio, os, time
for _k in ("SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "USDA_API_KEY"):
    os.environ.setdefault(_k, "x")
import nutrition
from nutrition_data import FOODS, food_entry
CAT = {k: food_entry(k) for k in FOODS}
MEALS = ["2 roti, dal", "poha and chai", "1 masala dosa with sambar", "150g rice, rajma", "pasta with cheese",
         "2 idli, coconut chutney", "paneer butter masala and 2 naan", "banana and a glass of milk"]

async def run():
    t = time.monotonic()
    res = await asyncio.gather(*[nutrition.parse_meal(m, CAT) for m in MEALS], return_exceptions=True)
    print("elapsed", round(time.monotonic() - t, 1))
    for m, r in zip(MEALS, res):
        print(" ", m, "->", repr(r) if isinstance(r, Exception) else [(i.get("key"), i.get("quantity")) for i in r])

orig = nutrition.offline_parse
used = []
nutrition.offline_parse = lambda t, c: (used.append(t), orig(t, c))[1]
for n in range(int(os.environ.get("RUNS", "1"))):
    asyncio.run(run())
print("offline fallback used for:", used)
