import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, verifyFirebaseIdToken } from '../../../services/firebase-admin';
import { sendEmail, sendExpoPush, sendTextBeeSms } from '../../../services/notifications';
import { validateServiceBooking } from '../../../../../shared/service-booking-policy';

export async function POST(request: Request) {
  try {
    const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!bearer) return NextResponse.json({ error: 'Sign in before booking service.' }, { status: 401 });
    const token = await verifyFirebaseIdToken(bearer);
    const body = validateServiceBooking(await request.json());
    if (!body) return NextResponse.json({ error: 'Service booking details are invalid.' }, { status: 400 });

    const db = adminDb();
    const bookingRef = db.collection('serviceBookings').doc();
    const sessionId = createHash('sha256').update(`${token.uid}:${body.idempotencyKey}`).digest('hex');
    const sessionRef = db.collection('serviceBookingSessions').doc(sessionId);
    const notificationRef = db.collection('notifications').doc(`service-${bookingRef.id}-requested`);
    const result = await db.runTransaction(async (transaction) => {
      const existing = await transaction.get(sessionRef);
      if (existing.exists) return { bookingId: String(existing.data()?.bookingId), created: false };
      transaction.create(bookingRef, {
        uid: token.uid,
        productName: body.productName,
        serviceType: body.serviceType,
        problem: body.problem,
        preferredDate: body.preferredDate,
        address: body.address,
        status: 'requested',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.create(sessionRef, { uid: token.uid, bookingId: bookingRef.id, createdAt: FieldValue.serverTimestamp() });
      transaction.create(notificationRef, {
        uid: token.uid,
        type: 'service',
        title: 'Service request received',
        message: `Your PUREFLOW ${body.serviceType.toLowerCase()} request has been received.`,
        bookingId: bookingRef.id,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
      return { bookingId: bookingRef.id, created: true };
    });

    const delivery = result.created
      ? await Promise.all([
          sendExpoPush(token.uid, 'Service request received', `Your PUREFLOW service request ${result.bookingId} has been received.`, { bookingId: result.bookingId }),
          sendEmail(token.email, 'PUREFLOW service request received', `<p>Your service request <strong>${result.bookingId}</strong> has been received.</p><p>Type: ${body.serviceType}</p><p>Preferred date: ${body.preferredDate}</p>`),
          db.collection('users').doc(token.uid).get().then((user) => sendTextBeeSms(user.data()?.phone, `PUREFLOW service request ${result.bookingId} received.`, `pureflow-service-${result.bookingId}-requested`)),
        ])
      : undefined;
    return NextResponse.json({ created: true, bookingId: result.bookingId, reused: !result.created, delivery });
  } catch (error) {
    console.error('Service booking request failed.', error);
    return NextResponse.json({ error: 'Service booking could not be completed.' }, { status: 500 });
  }
}
