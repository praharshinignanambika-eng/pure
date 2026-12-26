# PUREFLOW Instagram automation

`pureflow-instagram-daily.json` and `pureflow-instagram-error-handler.json` are self-hostable n8n workflow exports. Both are intentionally inactive and contain no credentials. Import both, select your own Google Sheets credential, create an `Errors` sheet with the error handler's column names, then select the error handler under the daily workflow's Error Workflow setting. Configure the Cloudinary upload preset and environment values below, then run a manual execution against a test row before activating the 09:00 `Asia/Kolkata` schedule.

## Google Sheet

Create a `Products` tab with the headings in `Products-sheet-template.csv`. Populate `product_name`, `sku`, `category`, and only verified `description` / `verified_benefits`. Set `reference_image_url` to a public HTTPS URL for the exact product, and set `status` to `ready` for products allowed into the queue. Do not use an unrelated stock photo. The AI image step receives this exact reference and is prompted to preserve product identity. The workflow selects one ready/blank row and first changes it to `processing`. It marks a row `posted` only after Instagram returns a media ID. A `processing` row is intentionally skipped on later scheduled runs, preventing normal retry runs from producing an accidental duplicate. Avoid concurrent manual executions. If an execution fails, inspect the Meta media ID and execution log before changing the row back to `ready`.

## Credentials and requirements

- **n8n** must stay online for the schedule to run. Use persistent storage, set the instance timezone to `Asia/Kolkata`, and configure an error workflow / execution retention policy. The JSON is inactive on import.
- **Google Sheets** OAuth credential needs read/update permission on the schedule sheet. Keep the credential inside n8n.
- **Image generation** uses the local `segmind/Segmind-Vega` Diffusers model under Apache-2.0. It runs on the PC at `http://127.0.0.1:8787`, uses the product reference image, and costs no provider fee. The local Python service must remain running for n8n's scheduled workflow. Its reference conditioning is generative and needs visual review.
- **Captions** use the local Apache-2.0 `Qwen/Qwen2.5-0.5B-Instruct` model on the project-local Python runtime. Hooks and hashtags are selected from an allowlist. Product name, category, and verified benefits are composed verbatim into the caption so model output cannot add product specifications.
- Cloudflare Workers AI's official pricing docs list 10,000 Neurons per day at no charge and a FLUX.1 Schnell text-to-image endpoint. This is a feasible hosted alternative after account authorization, but the current workflow defaults to the local reference-conditioned image service to preserve product identity.
- **Product visual matching** depends on a sheet reference. Each row must provide a public direct HTTPS photo of that exact product. The image model receives the photo and is prompted to preserve visible shape, materials and controls. Review generated output because image models can still alter details.
- **Cloudinary** needs an image upload preset. The sample flow uses an unsigned preset to avoid embedding a Cloudinary secret in a workflow. Restrict the preset to image uploads, the `pureflow/instagram` folder, size limits, and moderation/format rules. If your plan supports a safer n8n credential-based signed upload, use that in place of the preset.
- **Instagram** uses the Instagram Login API host (`graph.instagram.com`) and needs an Instagram professional account, an Instagram user access token authorized to publish, and a publicly reachable JPEG media URL. Configure the Instagram API product and the endpoint's required permissions, including `instagram_business_basic` and `instagram_business_content_publish`. Standard Access is for accounts you own/manage and have added to the app. Serving accounts outside those roles requires the applicable Advanced Access/App Review. This workflow has not been run against a real Meta account. See Meta's [Instagram Login content publishing requirements](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/content-publishing).

Set these variables in the n8n host, not in Git:

```text
GEMINI_API_KEY
CLOUDINARY_CLOUD_NAME
CLOUDINARY_UNSIGNED_PRESET
INSTAGRAM_GRAPH_VERSION=v24.0
INSTAGRAM_BUSINESS_ACCOUNT_ID
INSTAGRAM_ACCESS_TOKEN
```

If the n8n deployment blocks `$env` expressions, create Header Auth / query parameter credentials for the HTTP Request nodes and replace the expressions with credential references. Never put secret values directly into a JSON export.

## Idempotency and testing

The Google Sheet status is the idempotency lock. A product is claimed as `processing` before AI calls. Only one row is selected per daily run. Do a manual test with a dedicated test professional account and one approved test product. Confirm the output JPEG/HTTPS URL can be fetched anonymously, confirm the media container is ready, check the published media ID, and verify the sheet row changed to `posted`. The export currently uses a fixed 60-second container processing wait. If Meta returns a container-not-ready response for your account, adjust the wait or add a status-poll loop before the publish node. Execution records are the error log. No post is considered successful until the Graph API response and sheet update both complete.

## Credential and authorization checklist

- n8n host URL, persistent storage, and a continuously running worker.
- Google Sheets OAuth consent for the schedule sheet.
- Local NVIDIA-compatible Python environment, model files, `PUREFLOW_IMAGE_API_KEY`, and the image service running on loopback.
- Local Qwen caption model cached under `automation/.cache/huggingface`.
- Cloudinary cloud name and restricted unsigned upload preset.
- Instagram professional account, Meta developer app with Instagram Login configured, account linking, endpoint-required permissions/App Review if needed, and a valid publishing access token plus account ID. Do not paste the token into the workflow export.
- Select the exported error workflow in n8n's Error Workflow settings.

No Google Sheets, Cloudinary, or Meta credential is present in the export. The two local AI endpoints have returned an actual product image and a factual caption. The workflow imports into n8n, but a full scheduled execution and Instagram publication remain unverified until the provider credentials and account permissions are configured.

## Image runtime and provider verification

Checked the official [Segmind Vega model card](https://huggingface.co/segmind/Segmind-Vega), which declares Apache-2.0 and describes Diffusers usage, and Cloudflare's [FLUX.1 Schnell model](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/) plus [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). Cloudflare's free allocation is 10,000 Neurons per day. Google’s [Gemini model list](https://ai.google.dev/gemini-api/docs/models) and [pricing](https://ai.google.dev/gemini-api/docs/pricing) show the previous `gemini-nano-banana-3` was not a public model ID and list no free tier for its public image-generation model. The image node now uses the local Apache-2.0 model service instead. 

Pollinations classic is labeled free/best-effort by its [README](https://github.com/pollinations/pollinations), but it adds a logo and has an IP concurrency limit, so it was not selected for the brand's clean product-specific images.

## Local start

1. Install `automation/ai/requirements.txt` into the project-local `automation/.venv` using the CUDA 12.8 PyTorch wheel index.
2. Start `automation/ai/run-image-service.ps1` and `automation/ai/run-caption-service.ps1`. The public models are cached under `automation/.cache/huggingface`.
3. Start n8n with `automation/run-n8n.ps1`. Its SQLite/workflow state stays under `automation/runtime`.
4. The workflow calls the loopback services at ports 8787 and 8788 using `PUREFLOW_IMAGE_API_URL`, `PUREFLOW_CAPTION_API_URL`, and the local `X-Pureflow-Key` from ignored `automation/.env`. In Docker mode use `http://host.docker.internal:8787` and `http://host.docker.internal:8788`.

The local model endpoint binds to loopback. Keep `automation/.env`, model cache and generated campaign images untracked.
