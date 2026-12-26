import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, verifyFirebaseIdToken } from '../../../services/firebase-admin';
import { sendEmail, sendExpoPush, sendTextBeeSms } from '../../../services/notifications';
import { verifyRazorpaySignature } from '../../../services/payment-verification';

export async function POST(request:Request){
  try{
    const bearer=request.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
    if(!bearer)return NextResponse.json({error:'Sign in before verifying payment.'},{status:401});
    const token=await verifyFirebaseIdToken(bearer);
    const body=await request.json() as {orderId?:string;razorpayOrderId?:string;razorpayPaymentId?:string;razorpaySignature?:string};
    if(!body.orderId||!body.razorpayOrderId||!body.razorpayPaymentId||!body.razorpaySignature)return NextResponse.json({error:'Payment verification data is incomplete.'},{status:400});
    const secret=process.env.RAZORPAY_KEY_SECRET;
    if(!secret)return NextResponse.json({error:'Payment verification is not configured.'},{status:503});
    if(!verifyRazorpaySignature(body.razorpayOrderId,body.razorpayPaymentId,body.razorpaySignature,secret))return NextResponse.json({error:'Payment signature did not verify.'},{status:400});
    const db=adminDb();
    const ref=db.collection('orders').doc(body.orderId);
    const noticeRef=db.collection('notifications').doc(`order-${body.orderId}-confirmed`);
    const newlyPaid=await db.runTransaction(async tx=>{const snap=await tx.get(ref);const notice=await tx.get(noticeRef);if(!snap.exists||snap.data()?.uid!==token.uid)throw new Error('ORDER_NOT_FOUND');if(snap.data()?.razorpayOrderId!==body.razorpayOrderId)throw new Error('ORDER_MISMATCH');if(snap.data()?.status==='cancelled')throw new Error('ORDER_CANCELLED');if(snap.data()?.paymentStatus==='paid'){if(snap.data()?.paymentId!==body.razorpayPaymentId)throw new Error('PAYMENT_CONFLICT');return false;}if(snap.data()?.paymentStatus!=='pending')throw new Error('PAYMENT_NOT_PENDING');tx.update(ref,{paymentStatus:'paid',paymentId:body.razorpayPaymentId,status:'confirmed',paidAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()});if(!notice.exists)tx.create(noticeRef,{uid:token.uid,type:'order',title:'Order confirmed',message:`Your PUREFLOW order ${body.orderId} is confirmed.`,orderId:body.orderId,read:false,createdAt:FieldValue.serverTimestamp()});return true;});
    const delivery=newlyPaid?await Promise.all([sendExpoPush(token.uid,'Order confirmed',`Your PUREFLOW order ${body.orderId} is confirmed.`,{orderId:body.orderId}),sendEmail(token.email,'Your PUREFLOW order is confirmed',`<p>Your payment is verified and order <strong>${body.orderId}</strong> is confirmed.</p><p>Track your order in the PUREFLOW app.</p>`),db.collection('users').doc(token.uid).get().then(customer=>sendTextBeeSms(customer.data()?.phone,`PUREFLOW order ${body.orderId} confirmed.`, `pureflow-${body.orderId}-confirmed`))]):[];
    return NextResponse.json({verified:true,orderId:body.orderId,notifications:newlyPaid?{push:delivery[0],email:delivery[1],sms:delivery[2]}:undefined});
  }catch(error){const message=error instanceof Error?error.message:'';if(['ORDER_NOT_FOUND','ORDER_MISMATCH','PAYMENT_CONFLICT','PAYMENT_NOT_PENDING','ORDER_CANCELLED'].includes(message))return NextResponse.json({error:'Order/payment state does not match.'},{status:409});console.error('Payment verification route failed.',error);return NextResponse.json({error:'Payment verification could not be completed.'},{status:500});}
}
