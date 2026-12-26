import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import type { Product } from '../../shared/types';
import { products as seededProducts } from '../../shared/catalog';
import { auth, db } from '../services/firebase';

type Profile = { uid: string; role?: string; dealerStatus?: string };
export function useProducts() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<Product[]>(seededProducts);
  useEffect(() => auth ? onAuthStateChanged(auth, setUser) : undefined, []);
  useEffect(() => {
    if (!user || !db) return;
    return onSnapshot(doc(db, 'users', user.uid), snap => setProfile({ uid: user.uid, ...(snap.data() as Omit<Profile, 'uid'> | undefined) }));
  }, [user]);
  const dealer = Boolean(user && profile?.uid === user.uid && profile.role === 'dealer' && profile.dealerStatus === 'approved');
  useEffect(() => {
    if (!db) return;
    const stopProducts = onSnapshot(collection(db, 'products'), snapshot => {
      const next = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Product));
      if (next.length) setItems(current => next.map(product => ({ ...product, dealerPrice: dealer ? current.find(x => x.id === product.id)?.dealerPrice : undefined })));
    });
    if (!dealer) return stopProducts;
    const stopPricing = onSnapshot(collection(db, 'dealerPricing'), snapshot => {
      const prices = new Map(snapshot.docs.map(d => [d.id, Number(d.data().dealerPrice)]));
      setItems(current => current.map(product => ({ ...product, dealerPrice: prices.get(product.id) })));
    });
    return () => { stopProducts(); stopPricing(); };
  }, [dealer]);
  return { products: items, isDealer: dealer };
}
