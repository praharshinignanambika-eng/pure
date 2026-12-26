export type CheckoutIdentity = { role?: unknown; dealerStatus?: unknown };
export type OrderState = { status?: unknown; paymentStatus?: unknown };

export function resolveOrderRole(user: CheckoutIdentity): 'customer' | 'dealer' {
  return user.role === 'dealer' && user.dealerStatus === 'approved' ? 'dealer' : 'customer';
}

export function canCustomerCancelOrder(order: OrderState): boolean {
  return order.status === 'pending_payment' && order.paymentStatus === 'pending';
}
