export const serviceTypes = [
  'Routine maintenance',
  'Filter replacement',
  'Purifier repair',
  'Installation',
] as const;

export type ServiceType = (typeof serviceTypes)[number];

export type ServiceBookingInput = {
  productName: string;
  serviceType: ServiceType;
  problem: string;
  preferredDate: string;
  address: string;
  idempotencyKey: string;
};

export function validateServiceBooking(value: unknown): ServiceBookingInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const productName = typeof body.productName === 'string' ? body.productName.trim() : '';
  const serviceType = body.serviceType;
  const problem = typeof body.problem === 'string' ? body.problem.trim() : '';
  const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';

  if (productName.length < 2 || productName.length > 120) return null;
  if (typeof serviceType !== 'string' || !serviceTypes.includes(serviceType as ServiceType)) return null;
  if (problem.length < 5 || problem.length > 1000) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) return null;
  const parsedDate = new Date(`${preferredDate}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== preferredDate) return null;
  if (address.length < 8 || address.length > 500) return null;
  if (!/^[A-Za-z0-9_-]{12,80}$/.test(idempotencyKey)) return null;

  return { productName, serviceType: serviceType as ServiceType, problem, preferredDate, address, idempotencyKey };
}
