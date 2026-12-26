import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

const KEY = 'pureflow-dark-mode';
type ThemeValue = { dark: boolean; toggle: () => void; ready: boolean };
const Context = createContext<ThemeValue>({ dark: false, toggle: () => {}, ready: false });

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [override, setOverride] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { AsyncStorage.getItem(KEY).then(value => { if (value !== null) setOverride(value === 'true'); }).finally(() => setReady(true)); }, []);
  const value = useMemo(() => ({ dark: override ?? system === 'dark', ready, toggle: () => { const next = !(override ?? system === 'dark'); setOverride(next); void AsyncStorage.setItem(KEY, String(next)); } }), [override, system, ready]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useThemeMode() { return useContext(Context); }
export const palette = (dark: boolean) => ({ bg: dark ? '#0B1722' : '#F7FAFC', surface: dark ? '#142432' : '#FFFFFF', text: dark ? '#F1F6F8' : '#172B3A', navy: dark ? '#D5F5F6' : '#102B46', muted: dark ? '#9AACB8' : '#748494', border: dark ? '#263B4B' : '#EAF0F3', aqua: '#16B8C4', lightAqua: dark ? '#18383F' : '#E8F8F8' });
