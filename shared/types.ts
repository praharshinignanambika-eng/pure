export type ProductCategory =
  | 'Water Purifiers' | 'RO Systems' | 'UV Purifiers' | 'Water Dispensers'
  | 'Water Pumps' | 'RO Membranes' | 'Sediment Filters' | 'Carbon Filters'
  | 'Accessories' | 'Spare Parts' | 'UF Purifiers' | 'Commercial Purifiers';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  dealerPrice?: number;
  minimumOrderQuantity?: number;
  stock: number;
  warranty: string;
  specifications: Record<string, string>;
  imageUrl?: string;
  rating: number;
  badge?: string;
  status?: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

export type UserRole = 'customer' | 'dealer' | 'admin';
