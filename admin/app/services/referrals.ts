import { createHash } from 'node:crypto';

export function referralCodeForUid(uid: string): string {
  const suffix = createHash('sha256').update(uid).digest('hex').slice(0, 10).toUpperCase();
  return `PURE${suffix}`;
}

export function normalizeReferralCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase();
  return /^PURE[A-F0-9]{10}$/.test(normalized) ? normalized : null;
}
