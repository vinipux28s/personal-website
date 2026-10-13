import { createContext, useContext, useSyncExternalStore } from 'react';
import type { SiteLocale } from '../i18n/site-copy';

export type RenderState = { locale: SiteLocale; identifierPrefix: string; year: number };
export const RenderStateContext = createContext<RenderState | null>(null);
export function useRenderState() { return useContext(RenderStateContext); }
const subscribe = () => () => {};
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
export function readRenderState(): RenderState | null {
  const element = document.getElementById('portfolio-state');
  return element ? JSON.parse(element.textContent || 'null') : null;
}
export function pendingPortfolioAction() {
  return typeof window !== 'undefined' ? (window as any).__portfolioBoot?.action : null;
}
