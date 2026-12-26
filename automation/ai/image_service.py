from __future__ import annotations

import asyncio
import hmac
import io
import os
import traceback
from pathlib import Path
from typing import Annotated

import torch
from diffusers import StableDiffusionXLImg2ImgPipeline
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from PIL import Image, ImageOps
from starlette.responses import Response

ROOT = Path(__file__).resolve().parents[2]
MODEL_ID = "segmind/Segmind-Vega"
MODEL_CACHE = ROOT / "automation" / ".cache" / "huggingface"
API_TOKEN = os.environ.get("PUREFLOW_IMAGE_API_KEY", "").strip()
MODEL_LOCK = asyncio.Lock()
pipeline: StableDiffusionXLImg2ImgPipeline | None = None

app = FastAPI(title="PUREFLOW local product-image generator", docs_url=None, redoc_url=None)


def load_pipeline() -> StableDiffusionXLImg2ImgPipeline:
    global pipeline
    if pipeline is None:
        if not torch.cuda.is_available():
            raise RuntimeError("CUDA-enabled PyTorch and a compatible NVIDIA GPU are required.")
        MODEL_CACHE.mkdir(parents=True, exist_ok=True)
        pipeline = StableDiffusionXLImg2ImgPipeline.from_pretrained(
            MODEL_ID,
            torch_dtype=torch.float16,
            variant="fp16",
            use_safetensors=True,
            cache_dir=str(MODEL_CACHE),
            low_cpu_mem_usage=True,
        )
        pipeline.enable_model_cpu_offload()
        pipeline.vae.enable_slicing()
        pipeline.vae.enable_tiling()
    return pipeline


@app.get("/health")
async def health() -> dict[str, object]:
    return {
        "service": "pureflow-local-image-generator",
        "model": MODEL_ID,
        "model_loaded": pipeline is not None,
        "cuda_available": torch.cuda.is_available(),
        "license": "Apache-2.0",
    }


@app.post("/generate")
async def generate(
    product_name: Annotated[str, Form(min_length=2, max_length=120)],
    category: Annotated[str, Form(min_length=2, max_length=120)],
    verified_benefits: Annotated[str, Form(max_length=1000)] = "",
    reference_image: Annotated[UploadFile, File()] = ...,
    x_pureflow_key: Annotated[str | None, Header(alias="X-Pureflow-Key")] = None,
) -> Response:
    if not API_TOKEN or x_pureflow_key is None or not hmac.compare_digest(x_pureflow_key, API_TOKEN):
        raise HTTPException(status_code=401, detail="Local image service authorization failed.")
    if reference_image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Use a JPEG, PNG, or WebP reference image.")
    contents = await reference_image.read(10 * 1024 * 1024 + 1)
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Reference image exceeds the 10 MiB limit.")
    try:
        with Image.open(io.BytesIO(contents)) as source:
            reference = ImageOps.fit(source.convert("RGB"), (512, 512), method=Image.Resampling.LANCZOS)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Reference image could not be decoded.") from exc

    facts = verified_benefits.strip() or "No additional verified product facts supplied."
    prompt = (
        "Premium realistic commercial product photography of the exact water purifier shown in the input reference. "
        "Preserve the same product silhouette, visible materials, ports, controls, proportions, and component layout. "
        "Place that same purifier in a restrained modern Indian home kitchen with a clean pale background, deep navy and aqua accents, "
        "soft studio lighting, realistic material finish, and uncluttered composition. Square product image, no text, no labels, no logo additions. "
        f"Catalog item: {product_name}. Product category: {category}. Verified source information: {facts}"
    )
    negative = (
        "different product, changed silhouette, extra appliance, extra hose, altered controls, extra ports, text, typography, "
        "watermark, logo, hands, person, cartoon, illustration, low quality, distorted geometry, duplicate object"
    )

    try:
        async with MODEL_LOCK:
            generator = torch.Generator(device="cpu").manual_seed(241109)
            result = load_pipeline()(
                prompt=prompt,
                negative_prompt=negative,
                image=reference,
                strength=0.22,
                num_inference_steps=12,
                guidance_scale=6.0,
                generator=generator,
            )
            image = result.images[0].resize((1024, 1024), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            image.save(output, format="JPEG", quality=92, optimize=True)
            return Response(content=output.getvalue(), media_type="image/jpeg", headers={"Cache-Control": "no-store"})
    except HTTPException:
        raise
    except Exception as exc:
        print(f"PUREFLOW image generation failed: {type(exc).__name__}: {exc}")
        traceback.print_exc()
        raise HTTPException(status_code=503, detail="Image generation failed. Check local model runtime logs.") from exc

