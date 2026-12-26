import { FieldValue } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import { adminDb } from '../../../services/firebase-admin';
import { isAuthorizedMarketingUpload } from '../../../services/marketing-upload';
import { normalizeAutomationError, type AutomationErrorInput } from '../../../services/automation-error-policy';

export async function POST(request: Request) {
  if (!isAuthorizedMarketingUpload(request.headers.get('authorization'), process.env.PUREFLOW_MARKETING_UPLOAD_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  const declaredLength = Number(request.headers.get('content-length') ?? 0);
  if (declaredLength > 24_000) return NextResponse.json({ error: 'Error event is too large.' }, { status: 413 });
  try {
    const input = await request.json() as AutomationErrorInput;
    const safe = normalizeAutomationError(input);
    const db = adminDb();
    const ref = db.collection('automationErrors').doc(safe.id);
    await ref.set({ ...safe, status: 'failed', receivedAt: FieldValue.serverTimestamp() }, { merge: true });
    return NextResponse.json({ recorded: true, eventId: safe.id });
  } catch (error) {
    console.error('Marketing automation error could not be recorded.', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Automation error could not be recorded.' }, { status: 500 });
  }
}
