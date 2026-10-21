import { explorationGroups, explorationSteps, type ExplorationStep } from './exploration-registry';
import { explorationCopy, exploreLocale } from './exploration-copy';
import { explorationCount, explorationProgress, openExploration, resetExploration, setExplorationMuted, setExplorationOpen } from './exploration';
import { portfolioHref } from './portfolio-routing';
import styles from './exploration.css?inline';

function ensureStyles() {
  if (document.querySelector('[data-exploration-styles]')) return;
  const style = document.createElement('style'); style.dataset.explorationStyles = ''; style.textContent = styles; document.head.append(style);
}

let dialog: HTMLDialogElement | undefined;
let anchor: HTMLElement | undefined;
let selectedGroup: string | undefined;
let resetConfirm = false;
let notice: HTMLElement | undefined;
let noticeTimer: ReturnType<typeof setTimeout>;
const expanded = new Set<string>();
function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function button(text: string, action: () => void, key?: string) {
  const el = node('button', text); el.type = 'button'; el.onclick = action;
  if (key) el.dataset.key = key;
  return el;
}
function close(restore = true) {
  dialog?.close(); setExplorationOpen(false);
  document.querySelectorAll('[data-explore-trigger]').forEach(el => el.setAttribute('aria-expanded', 'false'));
  if (restore && anchor?.isConnected) anchor.focus({ preventScroll: true });
}
function position() {
  if (!dialog) return;
  const rect = anchor?.getBoundingClientRect();
  dialog.style.setProperty('--explore-left', `${Math.max(12, Math.min(rect?.left ?? 16, innerWidth - 432))}px`);
  dialog.style.setProperty('--explore-top', `${Math.min(rect?.bottom ? rect.bottom + 10 : 72, innerHeight - 160)}px`);
}
function destination(action: string) {
  close(false);
  if (action.startsWith('route:')) { location.assign(action.slice(6)); return; }
  const portfolio = !!document.querySelector('.portfolio-page');
  if (!portfolio) {
    // A safe UI-only destination also works when browser storage is blocked.
    const suffix = action.startsWith('section:') ? `#${action.slice(8)}` : `?explore=${encodeURIComponent(action === 'controls' ? action : action.slice(6))}`;
    location.assign(portfolioHref(exploreLocale()) + suffix);
    return;
  }
  window.dispatchEvent(new CustomEvent('lcc:exploration-destination', { detail: action }));
}
function render() {
  if (!dialog?.open) return;
  const focused = (document.activeElement as HTMLElement)?.dataset.key;
  const scroll = dialog.querySelector('.explore-groups')?.scrollTop ?? 0;
  const locale = exploreLocale(); const { ui, groups, descriptions, label } = explorationCopy(locale);
  const progress = explorationProgress(); const { done, total } = explorationCount();
  dialog.lang = locale;
  const header = node('header');
  const heading = node('h2', ui[0]); heading.id = 'exploration-title';
  const dismiss = button('×', () => close(), 'close'); dismiss.setAttribute('aria-label', ui[5]); dismiss.className = 'explore-close';
  header.append(heading, dismiss);
  const intro = node('p', ui[1], 'explore-muted');
  const status = node('p', `${done}/${total} · ${done === total ? ui[11] : ui[2]}`, 'explore-status'); status.setAttribute('role', 'status');
  const meter = node('progress'); meter.max = total; meter.value = done; meter.setAttribute('aria-label', ui[2]);
  const list = node('div', undefined, 'explore-groups');
  explorationGroups.forEach((group, index) => {
    const steps = explorationSteps.filter(step => step[0].split('.')[0] === group);
    const required = steps.filter(step => step[1]);
    const complete = required.filter(step => progress.completed.includes(step[0])).length;
    const detail = node('details'); detail.open = expanded.has(group);
    detail.dataset.group = group;
    const summary = node('summary');
    summary.append(node('span', groups[index]), node('span', required.length ? `${complete}/${required.length}` : ui[3], 'explore-muted'));
    summary.dataset.key = group;
    detail.ontoggle = () => { if (detail.open) expanded.add(group); else expanded.delete(group); };
    const items = node('ul');
    steps.forEach(([id, mandatory, action]) => {
      const finished = progress.completed.includes(id);
      const li = node('li'); li.dataset.step = id;
      const check = node('span', finished ? '✓' : '○', 'explore-check'); check.setAttribute('aria-label', finished ? ui[15] : ui[16]);
      const title = node('span', label(id), 'explore-step-label');
      if (!mandatory) title.append(node('small', ui[3], 'explore-muted'));
      const go = button('↗', () => destination(action), id);
      go.setAttribute('aria-label', `${ui[4]}: ${label(id)}`); go.title = ui[4];
      li.append(check, title, go); items.append(li);
    });
    detail.append(summary, node('p', descriptions[index], 'explore-muted'), items); list.append(detail);
  });
  const footer = node('footer');
  footer.append(node('p', ui[14], 'explore-muted'));
  const toggleLabel = node('label', undefined, 'explore-notifications');
  const toggle = node('input'); toggle.type = 'checkbox'; toggle.checked = !progress.muted; toggle.dataset.key = 'mute';
  toggle.onchange = () => setExplorationMuted(!toggle.checked);
  toggleLabel.append(toggle, document.createTextNode(ui[6])); footer.append(toggleLabel);
  if (resetConfirm) {
    const confirmation = node('div', ui[8], 'explore-reset');
    confirmation.append(button(ui[9], () => { resetConfirm = false; resetExploration(); }, 'reset'), button(ui[10], () => { resetConfirm = false; render(); }, 'cancel-reset'));
    footer.append(confirmation);
  } else footer.append(button(ui[7], () => { resetConfirm = true; render(); dialog?.querySelector<HTMLButtonElement>('[data-key="reset"]')?.focus(); }, 'reset-start'));
  dialog.replaceChildren(header, intro, status, meter, list, footer);
  list.scrollTop = scroll;
  if (focused) {
    const next = dialog.querySelector<HTMLElement>(`[data-key="${focused}"]`) ?? dialog.querySelector<HTMLElement>('[data-key="reset-start"], [data-key="close"]');
    next?.focus({ preventScroll: true });
  }
  position();
}
export function showExploration(trigger?: HTMLElement, group?: string) {
  ensureStyles();
  anchor = trigger ?? document.querySelector<HTMLElement>('[data-explore-trigger]') ?? undefined;
  notice?.remove();
  if (!dialog) {
    dialog = node('dialog', undefined, 'exploration-panel'); dialog.id = 'website-exploration';
    dialog.setAttribute('aria-labelledby', 'exploration-title');
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog!.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close(); } });
    document.body.append(dialog);
    window.addEventListener('lcc:exploration-change', render);
    window.addEventListener('lcc:locale-change', render);
    window.addEventListener('resize', position);
  }
  selectedGroup = group ?? explorationSteps.find(step => step[1] && !explorationProgress().completed.includes(step[0]))?.[0].split('.')[0] ?? 'sections';
  expanded.add(selectedGroup); resetConfirm = false;
  if (!dialog.open) dialog.showModal();
  setExplorationOpen(true); render();
  document.querySelectorAll('[data-explore-trigger]').forEach(el => { el.setAttribute('aria-expanded', 'true'); el.setAttribute('aria-controls', 'website-exploration'); });
  dialog.querySelector<HTMLElement>('[data-key="close"]')?.focus();
  if (group) dialog.querySelector(`[data-group="${group}"]`)?.scrollIntoView({ block: 'nearest' });
}
export function notifyExploration(id: ExplorationStep, complete: boolean, count: number) {
  ensureStyles();
  notice?.remove(); clearTimeout(noticeTimer);
  const { ui, label } = explorationCopy(exploreLocale());
  notice = node('div', undefined, 'exploration-notice'); notice.setAttribute('role', 'status');
  const content = button(`${complete ? ui[11] : count > 1 ? `${count} · ${ui[13]}` : `${ui[15]} · ${label(id)}`} · ${ui[12]}`, () => void openExploration(undefined, id.split('.')[0]));
  const dismiss = button('×', () => {
    const restore = notice?.contains(document.activeElement);
    notice?.remove();
    if (restore) document.querySelector<HTMLElement>('[data-explore-trigger]')?.focus({ preventScroll: true });
  }); dismiss.setAttribute('aria-label', ui[5]);
  notice.append(content, dismiss); document.body.append(notice);
  noticeTimer = setTimeout(() => notice?.remove(), 6000);
  notice.addEventListener('focusin', () => clearTimeout(noticeTimer));
  notice.addEventListener('focusout', () => { noticeTimer = setTimeout(() => notice?.remove(), 6000); });
}
