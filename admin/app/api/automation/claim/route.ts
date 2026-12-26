import { FieldValue } from 'firebase-admin/firestore';
import { NextResponse } from 'next/server';
import { adminDb } from '../../../services/firebase-admin';
import { isAuthorizedMarketingUpload } from '../../../services/marketing-upload';
import { canRecoverGeneratedAutomationRun, chooseDailyAutomationProduct, isStaleAutomationReservation, isValidAutomationRunDate, type AutomationProduct } from '../../../services/automation-policy';

export async function POST(request: Request) {
  if (!isAuthorizedMarketingUpload(request.headers.get('authorization'), process.env.PUREFLOW_MARKETING_UPLOAD_SECRET)) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }
  try {
    const body = await request.json() as { runDate?: unknown };
    if (!isValidAutomationRunDate(body.runDate)) return NextResponse.json({ error: 'A valid Asia/Kolkata run date is required.' }, { status: 400 });
    const db = adminDb();
    const productsSnapshot = await db.collection('products').where('status', '==', 'active').get();
    const historySnapshot = await db.collection('automationPosts').get();
    const publishedIds = new Set(historySnapshot.docs.filter((doc) => doc.data().status === 'published').map((doc) => String(doc.data().productId || '')));
    const products = productsSnapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id } as AutomationProduct));
    const product = chooseDailyAutomationProduct(products, body.runDate, publishedIds);
    if (!product) return NextResponse.json({ error: 'No active catalog products are available.' }, { status: 503 });

    const runRef = db.collection('automationPosts').doc(`daily-${body.runDate}`);
    const decision = await db.runTransaction(async (transaction) => {
      const current = await transaction.get(runRef);
      if (current.exists) {
        const status = String(current.data()?.status || '');
        if (status === 'published') return { kind: 'published' as const };
        if (status === 'reserved') {
          const updatedAt = current.data()?.updatedAt;
          const updatedAtMillis = typeof updatedAt?.toMillis === 'function' ? updatedAt.toMillis() : null;
          if (!isStaleAutomationReservation(updatedAtMillis)) return { kind: 'in_progress' as const };
          transaction.update(runRef, { status: 'reserved', attempts: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp(), recoveredStaleReservation: true });
          return { kind: 'claimed' as const, productId: String(current.data()?.productId || product.id), reused: true, reclaimedStaleReservation: true };
        }
        if (status === 'generated') {
          const updatedAt = current.data()?.updatedAt;
          const updatedAtMillis = typeof updatedAt?.toMillis === 'function' ? updatedAt.toMillis() : null;
          if (!canRecoverGeneratedAutomationRun(status, updatedAtMillis)) return { kind: 'in_progress' as const };
          transaction.update(runRef, {
            status: 'reserved',
            attempts: FieldValue.increment(1),
            updatedAt: FieldValue.serverTimestamp(),
            recoveredStaleGeneratedRun: true,
          });
          return { kind: 'claimed' as const, productId: String(current.data()?.productId || product.id), reused: true, reclaimedStaleReservation: true };
        }
        if (status === 'publishing') return { kind: 'in_progress' as const };
        if (status === 'failed') {
          transaction.update(runRef, { status: 'reserved', attempts: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
          return { kind: 'claimed' as const, productId: String(current.data()?.productId || product.id), reused: true, reclaimedStaleReservation: false };
        }
      }
      transaction.create(runRef, {
        runDate: body.runDate,
        productId: product.id,
        status: 'reserved',
        attempts: 1,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { kind: 'claimed' as const, productId: product.id, reused: false, reclaimedStaleReservation: false };
    });
    if (decision.kind === 'published') return NextResponse.json({ error: 'A post is already recorded for this date.' }, { status: 409 });
    if (decision.kind === 'in_progress') return NextResponse.json({ error: 'A workflow run is already reserved for this date.' }, { status: 409 });

    const selected = products.find((entry) => entry.id === decision.productId) || product;
    const safeProduct = {
      id: selected.id,
      name: selected.name,
      category: selected.category,
      sku: selected.sku,
      description: selected.description,
      price: selected.price,
      stock: selected.stock,
      minimumOrderQuantity: selected.minimumOrderQuantity,
      warranty: selected.warranty,
      specifications: selected.specifications,
      imageUrl: new URL(`/catalog/${selected.id}.webp`, request.url).toString(),
    };
    return NextResponse.json({ claimed: true, reused: decision.reused, reclaimedStaleReservation: decision.reclaimedStaleReservation, runDate: body.runDate, product: safeProduct });
  } catch (error) {
    console.error('Marketing product claim failed.', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Marketing product could not be reserved.' }, { status: 500 });
  }
}
