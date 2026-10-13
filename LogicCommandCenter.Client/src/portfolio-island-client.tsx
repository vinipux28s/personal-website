import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { startTransition, type ComponentType } from 'react';
import { IslandTree, type IslandProps } from './lib/portfolio-island';
import type { RenderState } from './lib/render-state';
import { Toaster } from 'sonner';
import { useThemeMode } from './hooks/useThemeMode';

let toastRoot: Root | undefined;
function ThemeToaster() {
  const { themeMode } = useThemeMode();
  return <Toaster position="bottom-left" theme={themeMode} />;
}

export async function attach(host: HTMLElement, Component: ComponentType<any>, state: RenderState, props: IslandProps, hydrate: boolean) {
  if (!toastRoot) {
    const notifications = document.createElement('div');
    document.body.append(notifications);
    toastRoot = createRoot(notifications);
    toastRoot.render(<ThemeToaster />);
  }
  let root: Root;
  const tree = (values: IslandProps, onReady?: () => void) => <BrowserRouter><IslandTree state={state} Component={Component} props={values} onReady={onReady} /></BrowserRouter>;
  await new Promise<void>(resolve => {
    if (hydrate) root = hydrateRoot(host, tree(props, resolve), {
      identifierPrefix: `${state.identifierPrefix}${host.dataset.portfolioIsland}-`,
      onRecoverableError: error => console.error('Island hydration failed:', error),
    });
    else { root = createRoot(host); root.render(tree(props, resolve)); }
  });
  host.dataset.islandReady = 'true';
  return { update: (values: IslandProps) => startTransition(() => root.render(tree(values))), unmount: () => root.unmount() };
}
