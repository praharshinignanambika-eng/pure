import { FieldValue } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import { adminDb } from '../../../services/firebase-admin';
import { isAuthorizedMarketingUpload } from '../../../services/marketing-upload';
import { isAutomationTransitionAllowed, isValidAutomationRunDate, type AutomationStatus } from '../../../services/automation-policy';

type RecordBody = {
  runDate?: unknown;
  productId?: unknown;
  status?: unknown;
  caption?: unknown;
  imageUrl?: unknown;
  mediaContainerId?: unknown;
  instagramMediaId?: unknown;
  errorCode?: unknown;
};

function isPublicHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

export async function POST(request: Request) {
  if (!isAuthorizedMarketingUpload(request.headers.get('authorization'), process.env.PUREFLOW_MARKETING_UPLOAD_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = await request.json() as RecordBody;
    const statuses: AutomationStatus[] = ['generated', 'publishing', 'published', 'failed'];
    if (!isValidAutomationRunDate(body.runDate) || typeof body.productId !== 'string' || !body.productId || typeof body.status !== 'string' || !statuses.includes(body.status as AutomationStatus)) {
      return NextResponse.json({ error: 'A valid run date, product ID and status are required.' }, { status: 400 });
    }
    if ((body.status === 'generated' || body.status === 'publishing' || body.status === 'published') && (!isPublicHttpsUrl(body.imageUrl) || typeof body.caption !== 'string' || body.caption.length < 2 || body.caption.length > 1800)) {
      return NextResponse.json({ error: 'Generated and published records require a public HTTPS image and bounded caption.' }, { status: 400 });
    }
    if (body.status === 'publishing' && (typeof body.mediaContainerId !== 'string' || !body.mediaContainerId)) return NextResponse.json({ error: 'Instagram media container ID is required.' }, { status: 400 });
    if (body.status === 'published' && (typeof body.instagramMediaId !== 'string' || !body.instagramMediaId)) return NextResponse.json({ error: 'Instagram media ID is required.' }, { status: 400 });

    const ref = adminDb().collection('automationPosts').doc(`daily-${body.runDate}`);
    const result = await adminDb().runTransaction(async (transaction) => {
      const snap = await transaction.get(ref);
      if (!snap.exists || snap.data()?.productId !== body.productId) return { ok: false as const, code: 'NOT_FOUND' };
      const data = snap.data()!;
      const from = String(data.status) as AutomationStatus;
      const to = body.status as AutomationStatus;
      if (from === 'published') {
        return to === 'published' && data.instagramMediaId === body.instagramMediaId
          ? { ok: true as const, alreadyPublished: true }
          : { ok: false as const, code: 'ALREADY_PUBLISHED' };
      }
      if (!isAutomationTransitionAllowed(from, to)) return { ok: false as const, code: 'INVALID_TRANSITION' };
      const update: Record<string, unknown> = { status: to, updatedAt: FieldValue.serverTimestamp() };
      if (typeof body.caption === 'string') update.caption = body.caption;
      if (isPublicHttpsUrl(body.imageUrl)) update.imageUrl = body.imageUrl;
      if (typeof body.mediaContainerId === 'string') update.mediaContainerId = body.mediaContainerId;
      if (typeof body.instagramMediaId === 'string') update.instagramMediaId = body.instagramMediaId;
      if (to === 'published') update.postedAt = FieldValue.serverTimestamp();
      if (to === 'failed') update.failureCode = typeof body.errorCode === 'string' ? body.errorCode.slice(0, 80) : 'workflow_failed';
      transaction.update(ref, update);
      return { ok: true as const, alreadyPublished: false };
    });
    if (!result.ok && result.code === 'NOT_FOUND') return NextResponse.json({ error: 'Reserved marketing run not found.' }, { status: 404 });
    if (!result.ok && result.code === 'ALREADY_PUBLISHED') return NextResponse.json({ error: 'A different post is already recorded for this date.' }, { status: 409 });
    if (!result.ok && result.code === 'INVALID_TRANSITION') return NextResponse.json({ error: 'Marketing post status transition is not allowed.' }, { status: 409 });
    return NextResponse.json({ recorded: true, runDate: body.runDate, productId: body.productId, status: body.status, alreadyPublished: result.alreadyPublished });
  } catch (error) {
    console.error('Marketing publication record failed.', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Marketing publication status could not be recorded.' }, { status: 500 });
  }
}
