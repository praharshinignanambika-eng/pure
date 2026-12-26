import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, verifyFirebaseIdToken } from '../../../services/firebase-admin';
import { sendEmail, sendExpoPush } from '../../../services/notifications';
import { canCustomerCancelOrder } from '../../../../../shared/order-policy';
export async function POST(request: Request) {
  try {
    const bearer = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
    if (!bearer) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    const token = await verifyFirebaseIdToken(bearer);
    const { orderId } = await request.json() as { orderId?: string };
    if (!orderId || orderId.length > 128) return NextResponse.json({ error: 'Valid order ID required.' }, { status: 400 });
    const db = adminDb(), orderRef = db.collection('orders').doc(orderId);
    const noticeRef = db.collection('notifications').doc(`order-${orderId}-cancelled-by-customer`);
    const result = await db.runTransaction(async tx => {
      const [orderSnap, noticeSnap] = await Promise.all([tx.get(orderRef), tx.get(noticeRef)]);
      if (!orderSnap.exists || orderSnap.data()?.uid !== token.uid) return { ok: false as const, code: 'NOT_FOUND' };
      const order = orderSnap.data()!;
      if (order.status === 'cancelled') return { ok: true as const, alreadyCancelled: true };
      if (!canCustomerCancelOrder(order)) return { ok: false as const, code: 'NOT_ELIGIBLE' };
      tx.update(orderRef, { status: 'cancelled', cancelledAt: FieldValue.serverTimestamp(), cancelledBy: 'customer', updatedAt: FieldValue.serverTimestamp() });
      if (!noticeSnap.exists) tx.create(noticeRef, { uid: token.uid, type: 'order', title: 'Order cancelled', message: `Your unpaid PUREFLOW order ${orderId} was cancelled.`, orderId, read: false, createdAt: FieldValue.serverTimestamp() });
      return { ok: true as const, alreadyCancelled: false };
    });
    if (!result.ok && result.code === 'NOT_FOUND') return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    if (!result.ok && result.code === 'NOT_ELIGIBLE') return NextResponse.json({ error: 'Only unpaid orders awaiting payment can be cancelled. Contact support for paid orders.' }, { status: 409 });
    let delivery: unknown;
    if (!result.alreadyCancelled) {
      const user = await db.collection('users').doc(token.uid).get();
      const message = `Your unpaid PUREFLOW order ${orderId} was cancelled.`;
      delivery = await Promise.all([sendExpoPush(token.uid, 'Order cancelled', message, { orderId }), sendEmail(user.data()?.email, 'PUREFLOW order cancelled', `<p>${message}</p>`)]);
    }
    return NextResponse.json({ cancelled: true, orderId, alreadyCancelled: result.alreadyCancelled, delivery });
  } catch (error) {
    console.error('Customer order cancellation failed.', error);
    return NextResponse.json({ error: 'Order cancellation could not be completed.' }, { status: 500 });
  }
}
