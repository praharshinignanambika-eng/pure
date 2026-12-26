import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, verifyFirebaseIdToken } from '../../services/firebase-admin';
import { normalizeReferralCode, referralCodeForUid } from '../../services/referrals';

function getBearer(request: Request): string | null {
  return request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || null;
}

async function verify(request: Request) {
  const bearer = getBearer(request);
  if (!bearer) return null;
  try { return await verifyFirebaseIdToken(bearer); } catch { return null; }
}

export async function GET(request: Request) {
  try {
    const token = await verify(request);
    if (!token) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    const db = adminDb();
    const code = referralCodeForUid(token.uid);
    const codeRef = db.collection('referralCodes').doc(code);
    await db.runTransaction(async (transaction) => {
      const existing = await transaction.get(codeRef);
      if (!existing.exists) {
        transaction.create(codeRef, {
          uid: token.uid,
          code,
          referralCount: 0,
          createdAt: FieldValue.serverTimestamp(),
        });
      } else if (existing.data()?.uid !== token.uid) {
        throw new Error('REFERRAL_CODE_COLLISION');
      }
    });
    const referrals = await db.collection('referrals').where('referrerUid', '==', token.uid).get();
    return NextResponse.json({ code, referralCount: referrals.size, rewardAvailable: false });
  } catch (error) {
    console.error('Referral lookup failed.', error);
    return NextResponse.json({ error: 'Referral details are temporarily unavailable.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const token = await verify(request);
    if (!token) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    const body = await request.json().catch(() => null) as { code?: unknown } | null;
    const code = normalizeReferralCode(body?.code);
    if (!code) return NextResponse.json({ error: 'Enter a valid PUREFLOW referral code.' }, { status: 400 });

    const db = adminDb();
    const codeRef = db.collection('referralCodes').doc(code);
    const referralRef = db.collection('referrals').doc(token.uid);
    const result = await db.runTransaction(async (transaction) => {
      const [codeSnapshot, existingReferral] = await Promise.all([
        transaction.get(codeRef),
        transaction.get(referralRef),
      ]);
      if (!codeSnapshot.exists) throw new Error('REFERRAL_CODE_NOT_FOUND');
      const referrerUid = String(codeSnapshot.data()?.uid || '');
      if (!referrerUid) throw new Error('REFERRAL_CODE_INVALID');
      if (referrerUid === token.uid) throw new Error('REFERRAL_SELF_USE');
      if (existingReferral.exists) {
        if (existingReferral.data()?.referrerUid === referrerUid) return { applied: true, reused: true };
        throw new Error('REFERRAL_ALREADY_APPLIED');
      }
      transaction.create(referralRef, {
        refereeUid: token.uid,
        referrerUid,
        code,
        status: 'registered',
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.update(codeRef, { referralCount: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
      return { applied: true, reused: false };
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'REFERRAL_CODE_NOT_FOUND') return NextResponse.json({ error: 'That referral code was not found.' }, { status: 404 });
    if (message === 'REFERRAL_SELF_USE') return NextResponse.json({ error: 'You cannot apply your own referral code.' }, { status: 400 });
    if (message === 'REFERRAL_ALREADY_APPLIED') return NextResponse.json({ error: 'A referral code has already been applied to this account.' }, { status: 409 });
    if (message === 'REFERRAL_CODE_INVALID') return NextResponse.json({ error: 'That referral code is unavailable.' }, { status: 400 });
    console.error('Referral application failed.', error);
    return NextResponse.json({ error: 'Referral code could not be applied.' }, { status: 500 });
  }
}
