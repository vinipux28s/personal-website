import { createContext, useContext, useEffect, type ComponentType } from 'react';
import { RenderStateContext, type RenderState } from './render-state';
import { SiteLocaleProvider } from '../i18n/locale-context';
import { AuthProvider } from '../context/AuthContext';
import { AdminProvider } from '../context/AdminContext';

export type IslandName = 'background' | 'projects' | 'achievements' | 'contact' | 'activity' | 'map' | 'precision';
export type IslandProps = Record<string, unknown>;
type Renderer = (name: IslandName, Component: ComponentType<any>, props: IslandProps) => string;
export const PrerenderIslandContext = createContext<Renderer | null>(null);

// Only the static portfolio uses independent roots. SPA routes keep their tree.
export function PortfolioIsland({ name, Component, props = {} }: { name: IslandName; Component: ComponentType<any>; props?: IslandProps }) {
  const render = useContext(PrerenderIslandContext);
  const Tag = name === 'precision' ? 'span' : 'div';
  return render ? <Tag data-portfolio-island={name} style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: render(name, Component, props) }} /> : <Component {...props} />;
}

function Ready({ onReady }: { onReady?: () => void }) {
  useEffect(() => { onReady?.(); }, [onReady]);
  return null;
}

// The same provider shape and initial props are used by each server/client root.
// Authentication remains client-only and is never included in static metadata.
export function IslandTree({ state, Component, props, onReady }: { state: RenderState; Component: ComponentType<any>; props: IslandProps; onReady?: () => void }) {
  return <RenderStateContext.Provider value={state}><SiteLocaleProvider initialLocale={state.locale}>
    <AuthProvider><AdminProvider><Component {...props} /><Ready onReady={onReady} /></AdminProvider></AuthProvider>
  </SiteLocaleProvider></RenderStateContext.Provider>;
}
