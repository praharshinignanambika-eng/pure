import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, verifyFirebaseIdToken } from '../../../services/firebase-admin';
import { resolveOrderRole } from '../../../../../shared/order-policy';

type CartRequest={items?:Array<{productId:string;quantity:number}>;addressSnapshot?:Record<string,unknown>;idempotencyKey?:string};
function fail(message:string,status:number){return NextResponse.json({error:message},{status});}

export async function POST(request:Request){
  try{
    const bearer=request.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
    if(!bearer)return fail('Sign in before checkout.',401);
    const token=await verifyFirebaseIdToken(bearer);
    const body=await request.json() as CartRequest;
    if(!Array.isArray(body.items)||body.items.length===0||body.items.length>30)return fail('Cart is empty or contains too many lines.',400);
    if(!body.idempotencyKey||! /^[a-zA-Z0-9_-]{10,80}$/.test(body.idempotencyKey))return fail('A valid checkout idempotency key is required.',400);
    if(!body.addressSnapshot||typeof body.addressSnapshot!=='object')return fail('A delivery address is required.',400);
    const db=adminDb();
    const userSnap=await db.collection('users').doc(token.uid).get();
    if(!userSnap.exists)return fail('User profile is missing.',403);
    const user=userSnap.data()!;
    const role=resolveOrderRole(user);
    const cleaned=new Map<string,number>();
    for(const line of body.items){
      if(!line||typeof line.productId!=='string'||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>99)return fail('Invalid cart line.',400);
      cleaned.set(line.productId,(cleaned.get(line.productId)||0)+line.quantity);
    }
    const lines=[] as Array<{productId:string;sku:string;name:string;quantity:number;unitPrice:number;lineTotal:number}>;
    let subtotal=0;
    for(const [productId,quantity] of cleaned){
      const snap=await db.collection('products').doc(productId).get();
      if(!snap.exists)return fail(`Product ${productId} is unavailable.`,409);
      const product=snap.data()!;
      if(typeof product.stock!=='number'||product.stock<quantity)return fail(`${product.name||'Product'} does not have enough stock.`,409);
      if(role==='dealer'&&quantity<Number(product.minimumOrderQuantity||1))return fail(`${product.name||'Product'} has a dealer minimum order quantity of ${Number(product.minimumOrderQuantity||1)}.`,409);
      const dealerSnap=role==='dealer'?await db.collection('dealerPricing').doc(productId).get():null;
      const unitPrice=role==='dealer'?dealerSnap?.data()?.dealerPrice:product.price;
      if(typeof unitPrice!=='number'||!Number.isFinite(unitPrice)||unitPrice<=0)return fail('Product pricing is incomplete.',409);
      lines.push({productId,sku:String(product.sku||''),name:String(product.name||''),quantity,unitPrice,lineTotal:quantity*unitPrice});
      subtotal+=quantity*unitPrice;
    }
    const deliveryFee=subtotal>=1499?0:99;
    const total=subtotal+deliveryFee;
    const idemRef=db.collection('checkoutSessions').doc(createHash('sha256').update(`${token.uid}:${body.idempotencyKey}`).digest('hex'));
    const previous=await idemRef.get();
    if(previous.exists){const session=previous.data()!;return NextResponse.json({orderId:session.orderId,razorpayOrderId:session.razorpayOrderId,keyId:process.env.RAZORPAY_KEY_ID,amount:session.amount,currency:'INR',reused:true});}
    if(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return fail('Razorpay Test Mode credentials are not configured on the server.',503);
    const orderRef=db.collection('orders').doc();
    const gateway=await fetch('https://api.razorpay.com/v1/orders',{method:'POST',headers:{Authorization:`Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64')}`,'Content-Type':'application/json'},body:JSON.stringify({amount:Math.round(total*100),currency:'INR',receipt:orderRef.id,notes:{pureflowOrderId:orderRef.id,userId:token.uid}}),cache:'no-store'});
    const gatewayResult=await gateway.json() as {id?:string;error?:{description?:string}};
    if(!gateway.ok||!gatewayResult.id)return fail(gatewayResult.error?.description||'Razorpay order creation failed.',502);
    const orderData={uid:token.uid,items:lines,subtotal,deliveryFee,total,currency:'INR',roleAtPurchase:role,addressSnapshot:body.addressSnapshot,status:'pending_payment',paymentStatus:'pending',razorpayOrderId:gatewayResult.id,createdAt:FieldValue.serverTimestamp(),updatedAt:FieldValue.serverTimestamp()};
    await db.runTransaction(async tx=>{const existing=await tx.get(idemRef);if(existing.exists)throw new Error('CHECKOUT_RACE');tx.create(orderRef,orderData);tx.create(idemRef,{uid:token.uid,orderId:orderRef.id,razorpayOrderId:gatewayResult.id,amount:Math.round(total*100),createdAt:FieldValue.serverTimestamp()});});
    return NextResponse.json({orderId:orderRef.id,razorpayOrderId:gatewayResult.id,keyId:process.env.RAZORPAY_KEY_ID,amount:Math.round(total*100),currency:'INR'});
  }catch(error){console.error('Checkout order route failed.',error);return fail(error instanceof Error&&error.message==='CHECKOUT_RACE'?'Checkout is already being processed. Retry to retrieve the existing session.':'Unable to prepare checkout.',500);}
}
