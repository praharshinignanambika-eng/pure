import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import {
  getMarketingImageType,
  isAuthorizedMarketingUpload,
  makeMarketingImagePath,
  MAX_MARKETING_IMAGE_BYTES,
} from '../../../services/marketing-upload';

export async function POST(request: Request) {
  const configuredSecret = process.env.PUREFLOW_MARKETING_UPLOAD_SECRET;
  if (!isAuthorizedMarketingUpload(request.headers.get('authorization'), configuredSecret)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const productId = request.headers.get('x-pureflow-product-id') ?? '';
  const runDate = request.headers.get('x-pureflow-run-date') ?? '';
  let contentType = getMarketingImageType(request.headers.get('content-type'));
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (!productId || productId.length > 96 || !/^\d{4}-\d{2}-\d{2}$/.test(runDate)) {
    return NextResponse.json({ error: 'A supported image, product ID and ISO run date are required.' }, { status: 400 });
  }
  if (declaredLength > MAX_MARKETING_IMAGE_BYTES) {
    return NextResponse.json({ error: 'Image exceeds the 4 MB upload limit.' }, { status: 413 });
  }

  try {
    let body: Buffer;
    if (request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('image');
      if (!(file instanceof File)) return NextResponse.json({ error: 'Multipart upload must contain an image file.' }, { status: 400 });
      contentType = getMarketingImageType(file.type);
      if (!contentType) return NextResponse.json({ error: 'Image must be JPEG, PNG or WebP.' }, { status: 415 });
      body = Buffer.from(await file.arrayBuffer());
    } else {
      if (!contentType) return NextResponse.json({ error: 'Image must be JPEG, PNG or WebP.' }, { status: 415 });
      body = Buffer.from(await request.arrayBuffer());
    }
    if (!body.length || body.length > MAX_MARKETING_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Image is empty or exceeds the 4 MB upload limit.' }, { status: 413 });
    }
    const pathname = makeMarketingImagePath(productId, runDate, body, contentType);
    const result = await put(pathname, body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 31536000,
      contentType,
      storeId: process.env.MARKETING_STORE_ID,
    });
    return NextResponse.json({ uploaded: true, url: result.url, pathname: result.pathname, contentType, bytes: body.length });
  } catch (error) {
    console.error('Marketing image upload failed.', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Marketing image could not be uploaded.' }, { status: 502 });
  }
}
