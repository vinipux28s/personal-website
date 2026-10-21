import { capturePortfolioCopy } from './portfolio-copy';
import { portfolioHref } from './portfolio-routing';
import type { SiteLocale } from '../i18n/site-copy';
import type { RenderState } from './render-state';
import type { IslandName } from './portfolio-island';

const documents = new Map<SiteLocale, Promise<Document>>();
const attributes = ['aria-label', 'title', 'href', 'data-description', 'data-open-label', 'data-collapse-label', 'data-label-system', 'data-label-light', 'data-label-dark'];

export function loadPortfolioLocale(locale: SiteLocale) {
  let document = documents.get(locale);
  if (!document) {
    document = fetch(portfolioHref(locale)).then(async response => {
      if (!response.ok) throw new Error('Language document unavailable');
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      if (JSON.parse(next.getElementById('portfolio-state')?.textContent || 'null')?.locale !== locale) throw new Error('Invalid language document');
      return next;
    }).catch(error => { documents.delete(locale); throw error; });
    documents.set(locale, document);
  }
  return document;
}

export function applyPortfolioLocale(nodes: Array<Element | Text>, hosts: Map<IslandName, HTMLElement>, state: RenderState, next: Document) {
  if (next.querySelector('script[type=module][src]')?.getAttribute('src') !== document.querySelector('script[type=module][src]')?.getAttribute('src')) throw new Error('Language document build mismatch');
  const translated = capturePortfolioCopy(next.getElementById('root')!);
  // A stale deployment must leave the current page usable rather than apply
  // translations to a different shell structure.
  if (nodes.length !== translated.length || nodes.some((node, index) => node.nodeName !== translated[index].nodeName)) throw new Error('Language document version mismatch');
  const nextState: RenderState = JSON.parse(next.getElementById('portfolio-state')!.textContent!);
  const sources = new Map<IslandName, HTMLElement>();
  const collect = (root: ParentNode) => {
    root.querySelectorAll<HTMLElement>('[data-portfolio-island]').forEach(host => sources.set(host.dataset.portfolioIsland as IslandName, host));
    root.querySelectorAll<HTMLTemplateElement>('template[data-deferred-section]').forEach(template => collect(template.content));
  };
  collect(next);
  for (const name of hosts.keys()) if (!sources.has(name)) throw new Error('Missing translated widget');

  nodes.forEach((node, index) => {
    const source = translated[index];
    if (node instanceof Text) {
      if (node.data !== source.textContent) node.data = source.textContent!;
    } else {
      for (const name of attributes) {
        const value = (source as Element).getAttribute(name);
        if (value !== null && node.getAttribute(name) !== value) node.setAttribute(name, value);
      }
    }
  });
  for (const [name, host] of hosts) {
    const source = sources.get(name)!;
    if (name === 'activity') {
      const section = host.querySelector<HTMLElement>('section')!;
      const copy = source.querySelector<HTMLElement>('section')!;
      for (const attr of ['aria-label', 'data-empty-label', 'data-error-label', 'data-intl-locale']) section.setAttribute(attr, copy.getAttribute(attr)!);
      section.querySelector('h2')!.innerHTML = copy.querySelector('h2')!.innerHTML;
      const status = section.querySelector<HTMLElement>('[role=status]');
      if (status) {
        if (section.getAttribute('aria-busy') === 'true') status.innerHTML = copy.querySelector('[role=status]')!.innerHTML;
        else status.textContent = section.dataset.activityState === 'error' ? section.dataset.errorLabel! : section.dataset.emptyLabel!;
      }
      section.querySelectorAll('time').forEach(time => { time.textContent = new Date(time.dateTime).toLocaleDateString(section.dataset.intlLocale, { month: 'short', day: 'numeric' }); });
    } else if (host.dataset.islandReady !== 'true') {
      // Cold widgets still hydrate on intent in the new language. Keep their
      // original identifier namespace so useId agrees with their existing root.
      host.innerHTML = source.innerHTML.replaceAll(nextState.identifierPrefix, state.identifierPrefix);
    }
  }
  state.locale = nextState.locale;
  document.getElementById('portfolio-state')!.textContent = JSON.stringify(state);
  document.documentElement.lang = state.locale;
  document.querySelector<HTMLLinkElement>('link[data-portfolio-seo][rel=canonical]')!.href = `https://oleksandr-vinichenko.xyz${portfolioHref(state.locale)}`;
  try { localStorage.setItem('lcc-locale', state.locale); } catch {}
  window.dispatchEvent(new CustomEvent('lcc:locale-change', { detail: { locale: state.locale } }));
}
