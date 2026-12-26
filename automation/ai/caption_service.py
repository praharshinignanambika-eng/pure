from __future__ import annotations

import hmac
import os
import re
import traceback
from threading import Lock
from typing import Annotated

import torch
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_ID = "Qwen/Qwen2.5-0.5B-Instruct"
TOKEN = os.environ.get("PUREFLOW_IMAGE_API_KEY", "").strip()
MODEL_CACHE = os.environ.get("HF_HOME", "")
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
MODEL_DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32
torch.set_num_threads(max(1, min(4, os.cpu_count() or 1)))
model = None
tokenizer = None
lock = Lock()
app = FastAPI(title="PUREFLOW local caption generator", docs_url=None, redoc_url=None)


class CaptionRequest(BaseModel):
    product_name: str = Field(min_length=2, max_length=120)
    category: str = Field(min_length=2, max_length=120)
    verified_benefits: str = Field(default="", max_length=1000)
    sku: str = Field(default="", max_length=80)


def get_model():
    global model, tokenizer
    if model is None or tokenizer is None:
        kwargs = {"cache_dir": MODEL_CACHE or None, "trust_remote_code": False}
        tokenizer = AutoTokenizer.from_pretrained(MODEL_ID, **kwargs)
        model = AutoModelForCausalLM.from_pretrained(
            MODEL_ID, torch_dtype=MODEL_DTYPE, low_cpu_mem_usage=True, **kwargs
        ).to(DEVICE).eval()
    return tokenizer, model


@app.get("/health")
async def health():
    return {"service": "pureflow-local-caption-generator", "model": MODEL_ID, "model_loaded": model is not None, "license": "Apache-2.0"}


@app.post("/caption")
def caption(
    payload: CaptionRequest,
    x_pureflow_key: Annotated[str | None, Header(alias="X-Pureflow-Key")] = None,
):
    if not TOKEN or x_pureflow_key is None or not hmac.compare_digest(x_pureflow_key, TOKEN):
        raise HTTPException(status_code=401, detail="Local caption service authorization failed.")
    facts = payload.verified_benefits.strip() or "No verified benefits supplied. State only the product name and category."
    safe_hooks = [
        "Make water care part of your everyday routine.",
        "Find the PUREFLOW fit for your home.",
        "Explore a smarter water-care routine.",
        "Discover PUREFLOW for your home.",
    ]
    safe_tags = ["#PUREFLOW", "#WaterCare", "#WaterPurifier", "#ROPurifier", "#HomeWaterCare", "#SmartLiving", "#WaterFiltration", "#CleanWater"]
    prompt = (
        "Choose one short marketing hook and 5 suitable hashtags. Do not make product claims. "
        "Return only JSON: {\"hook\":string,\"hashtags\":[string]}.\n"
        f"Hooks: {safe_hooks}\nHashtags: {safe_tags}\nCategory: {payload.category}"
    )
    try:
        with lock:
            active_tokenizer, active_model = get_model()
            messages = [{"role": "user", "content": prompt}]
            encoded = active_tokenizer.apply_chat_template(
                messages, tokenize=True, add_generation_prompt=True, return_tensors="pt", return_dict=True
            )
            input_ids = encoded["input_ids"].to(DEVICE)
            attention_mask = encoded.get("attention_mask")
            if attention_mask is not None:
                attention_mask = attention_mask.to(DEVICE)
            with torch.inference_mode():
                output = active_model.generate(
                    input_ids,
                    attention_mask=attention_mask,
                    max_new_tokens=64,
                    do_sample=False,
                    pad_token_id=active_tokenizer.eos_token_id,
                    eos_token_id=active_tokenizer.eos_token_id,
                    use_cache=True,
                )
            generated = active_tokenizer.decode(output[0][input_ids.shape[-1]:], skip_special_tokens=True).strip()
        import json

        try:
            parsed = json.loads(generated)
        except json.JSONDecodeError:
            parsed = {"hook": next((value for value in safe_hooks if value in generated), safe_hooks[0]),
                      "hashtags": [value for value in safe_tags if value.lower() in generated.lower()]}
        hook = str(parsed.get("hook", "")).strip()
        if hook not in safe_hooks:
            hook = next((value for value in safe_hooks if value in generated), safe_hooks[0])
        allowed_tags = {"#pureflow", "#watercare", "#waterpurifier", "#ropurifier", "#homewatercare", "#smartliving", "#waterfiltration", "#cleanwater"}
        tags = [str(tag).strip() for tag in parsed.get("hashtags", []) if str(tag).strip().lower() in allowed_tags][:8]
        if not tags:
            tags = [value for value in safe_tags if value.lower() in generated.lower()][:5]
        for tag in ["#PUREFLOW", "#WaterCare", "#WaterPurifier"]:
            if tag.lower() not in {value.lower() for value in tags}:
                tags.append(tag)
        clean_caption = f"{payload.product_name} | {payload.category}"
        if payload.verified_benefits.strip():
            clean_caption += f"\n\n{payload.verified_benefits.strip()}"
        clean_caption += f"\n\n{hook}"
        return {"caption": clean_caption[:1200], "hashtags": tags[:8], "model": MODEL_ID}
    except Exception as exc:
        print(f"PUREFLOW caption generation failed: {type(exc).__name__}: {exc}")
        traceback.print_exc()
        raise HTTPException(status_code=503, detail="Local AI caption generation failed. Check runtime logs.") from exc
