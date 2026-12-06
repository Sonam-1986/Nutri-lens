# Tests for NutriLens AI resilience: llm_text concurrency/fallback/image, offline_parse, parse_meal fallback
import asyncio
import base64
import io
import os
import time

import pytest
from fastapi import HTTPException

for _k in ("SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "USDA_API_KEY"):
    os.environ.setdefault(_k, "x")

import nutrition  # noqa: E402
from nutrition_data import FOODS, food_entry  # noqa: E402

CATALOG = {k: food_entry(k) for k in FOODS}
needs_key = pytest.mark.skipif(not os.environ.get("EMERGENT_LLM_KEY"), reason="EMERGENT_LLM_KEY not set")


def _by_key(items):
    return {i["key"]: i for i in items}


# --- llm_text: parallel calls (previously 429 concurrent_request_limit -> 503)
@needs_key
def test_llm_parallel_calls():
    async def run():
        t = time.monotonic()
        res = await asyncio.gather(*[nutrition.llm_text("Reply with one word.", f"Say the number {i}") for i in range(7)],
                                   return_exceptions=True)
        return res, time.monotonic() - t
    res, dt = asyncio.run(run())
    print("parallel elapsed", round(dt, 1), [r if isinstance(r, str) else repr(r) for r in res])
    errs = [r for r in res if not isinstance(r, str)]
    assert not errs, f"{len(errs)}/7 failed: {errs}"
    assert all(r.strip() for r in res)


# --- llm_text: fallback when preferred model is invalid
@needs_key
def test_llm_fallback_invalid_model():
    t = time.monotonic()
    out = asyncio.run(nutrition.llm_text("Reply briefly.", "Say hello", model=("anthropic", "claude-nonexistent-model")))
    dt = time.monotonic() - t
    print("fallback elapsed", round(dt, 1), out[:80])
    assert out.strip()
    assert dt < 55


# --- llm_text: image input with gpt-5.4
@needs_key
def test_llm_image():
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (256, 256), "white")
    d = ImageDraw.Draw(img)
    d.ellipse((20, 20, 236, 236), fill=(240, 240, 235), outline="gray")
    d.ellipse((60, 60, 140, 140), fill=(240, 200, 60))
    d.ellipse((130, 110, 200, 190), fill=(180, 120, 40))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=70)
    b64 = base64.b64encode(buf.getvalue()).decode()
    out = asyncio.run(nutrition.llm_text("Describe the image in one sentence.", "What is in this image?",
                                         image_b64=b64, model=("openai", "gpt-5.4")))
    print("image out", out[:150])
    assert out.strip()


# --- offline_parse
def test_offline_two_dosa():
    items = offline_parse_by("2 dosa")
    assert items["dosa"]["quantity"] == 2


def test_offline_roti_dal_rice_curd():
    items = offline_parse_by("2 roti, dal, 150g rice with curd")
    assert items["roti"]["quantity"] == 2
    assert "dal" in items
    assert items["rice_white"]["quantity"] == 150 and items["rice_white"]["unit"] == "g"
    assert "curd" in items


def test_offline_masala_dosa_sambar():
    items = offline_parse_by("one masala dosa + sambar")
    assert items["masala_dosa"]["quantity"] == 1
    assert "sambar" in items
    assert "dosa" not in items


def offline_parse_by(text):
    items = nutrition.offline_parse(text, CATALOG)
    print(text, "->", [(i["key"], i["quantity"], i["unit"]) for i in items])
    return _by_key(items)


# --- parse_meal falls back to offline parsing on 503
def test_parse_meal_offline_fallback(monkeypatch):
    async def boom(*a, **k):
        raise HTTPException(503, "The AI service is unavailable right now, please try again.")
    monkeypatch.setattr(nutrition, "llm_text", boom)
    items = _by_key(asyncio.run(nutrition.parse_meal("2 roti, dal", CATALOG)))
    assert items["roti"]["quantity"] == 2 and "dal" in items


def test_parse_meal_non_ai_error_propagates(monkeypatch):
    async def boom(*a, **k):
        raise HTTPException(402, "balance")
    monkeypatch.setattr(nutrition, "llm_text", boom)
    with pytest.raises(HTTPException) as e:
        asyncio.run(nutrition.parse_meal("2 roti", CATALOG))
    assert e.value.status_code == 402
