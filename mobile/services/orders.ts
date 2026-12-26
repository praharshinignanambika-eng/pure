import { auth } from './firebase';
const apiBase = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '');
export async function cancelCustomerOrder(orderId: string) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Sign in to cancel this order.');
  if (!apiBase) throw new Error('The secure order API is not configured.');
  const token = await user.getIdToken();
  const response = await fetch(`${apiBase}/api/orders/cancel`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId }) });
  const result = await response.json() as { error?: string; cancelled?: boolean };
  if (!response.ok) throw new Error(result.error || 'Order cancellation failed.');
  return result;
}
