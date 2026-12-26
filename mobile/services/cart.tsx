import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Product } from '../../shared/types';

type Line = { product: Product; quantity: number; unitPrice: number };
type CartContextValue = { lines: Line[]; add: (product: Product, unitPrice?:number) => void; remove: (id: string) => void; setQuantity: (id: string, quantity: number) => void; clear: () => void };
const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'pureflow-cart-v1';
export function CartProvider({children}:{children:ReactNode}) {
  const [lines,setLines] = useState<Line[]>([]);
  const [hydrated,setHydrated]=useState(false);
  useEffect(()=>{AsyncStorage.getItem(STORAGE_KEY).then(raw=>{if(raw){const parsed=JSON.parse(raw) as Line[];if(Array.isArray(parsed))setLines(parsed);}}).catch(()=>{}).finally(()=>setHydrated(true));},[]);
  useEffect(()=>{if(hydrated)void AsyncStorage.setItem(STORAGE_KEY,JSON.stringify(lines));},[lines,hydrated]);
  const value = useMemo<CartContextValue>(()=>({lines,add:(product,unitPrice=product.price)=>setLines(current=>{const found=current.find(x=>x.product.id===product.id);return found?current.map(x=>x.product.id===product.id?{...x,quantity:x.quantity+1,unitPrice}:x):[...current,{product,quantity:1,unitPrice}]}),remove:(id)=>setLines(current=>current.filter(x=>x.product.id!==id)),setQuantity:(id,quantity)=>setLines(current=>quantity<1?current.filter(x=>x.product.id!==id):current.map(x=>x.product.id===id?{...x,quantity}:x)),clear:()=>setLines([])}),[lines]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart(){const value=useContext(CartContext);if(!value)throw new Error('useCart must be used inside CartProvider');return value;}
