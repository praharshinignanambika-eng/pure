import { timingSafeEqual, createHash } from 'node:crypto';

export const MAX_MARKETING_IMAGE_BYTES = 4 * 1024 * 1024;

export type MarketingImageType = 'image/jpeg' | 'image/png' | 'image/webp';

export function isAuthorizedMarketingUpload(header: string | null, expected: string | undefined): boolean {
  if (!header || !expected) return false;
  const match = /^Bearer ([A-Za-z0-9._~-]+)$/.exec(header);
  if (!match) return false;
  const supplied = Buffer.from(match[1], 'utf8');
  const configured = Buffer.from(expected, 'utf8');
  return supplied.length === configured.length && timingSafeEqual(supplied, configured);
}

export function getMarketingImageType(value: string | null): MarketingImageType | null {
  const normalized = value?.split(';', 1)[0]?.trim().toLowerCase();
  if (normalized === 'image/jpeg' || normalized === 'image/png' || normalized === 'image/webp') return normalized;
  return null;
}

export function makeMarketingImagePath(productId: string, runDate: string, body: Buffer, type: MarketingImageType): string {
  const safeProductId = productId.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  if (!safeProductId || !/^\d{4}-\d{2}-\d{2}$/.test(runDate)) throw new Error('Invalid product or run date.');
  const digest = createHash('sha256').update(body).digest('hex').slice(0, 24);
  const extension = type === 'image/jpeg' ? 'jpg' : type === 'image/png' ? 'png' : 'webp';
  return `daily/${runDate}/${safeProductId}-${digest}.${extension}`;
}
