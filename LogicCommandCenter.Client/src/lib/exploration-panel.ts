import { explorationGroups, explorationSteps, type ExplorationStep } from './exploration-registry';
import { explorationCopy, exploreLocale } from './exploration-copy';
import { explorationCount, explorationProgress, openExploration, resetExploration, setExplorationMuted, setExplorationOpen } from './exploration';
import { attachLiquidGlass, type LiquidGlassHandle } from './liquid-glass';
import { portfolioHref } from './portfolio-routing';
import styles from './exploration.css?inline';

function ensureStyles() {
  if (document.querySelector('[data-exploration-styles]')) return;
  const style = document.createElement('style'); style.dataset.explorationStyles = ''; style.textContent = styles; document.head.append(style);
}

let dialog: HTMLDialogElement | undefined;
let dialogGlass: LiquidGlassHandle | undefined;
let anchor: HTMLElement | undefined;
let selectedGroup: string | undefined;
let resetConfirm = false;
let unfinishedOnly = false;
let notice: HTMLElement | undefined;
let noticeGlass: LiquidGlassHandle | undefined;
let noticeTimer: ReturnType<typeof setTimeout>;
const expanded = new Set<string>();

function dismissNotice() {
  noticeGlass?.dispose();
  noticeGlass = undefined;
  notice?.remove();
  notice = undefined;
}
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
function icon(name: 'check' | 'arrow' | 'chevron' | 'close') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', { check: 'm5 12 4 4L19 6', arrow: 'M5 12h14m-6-6 6 6-6 6', chevron: 'm9 5 7 7-7 7', close: 'm6 6 12 12M6 18 18 6' }[name]);
  svg.append(path); return svg;
}
function close(restore = true) {
  dialog?.close(); setExplorationOpen(false);
  document.querySelectorAll('[data-explore-trigger]').forEach(el => el.setAttribute('aria-expanded', 'false'));
  if (restore && anchor?.isConnected) anchor.focus({ preventScroll: true });
}
function position() {
  if (!dialog) return;
  const rect = anchor?.getBoundingClientRect();
  dialog.style.setProperty('--explore-left', `${Math.max(12, Math.min(rect?.left ?? 16, innerWidth - 444))}px`);
  dialog.style.setProperty('--explore-top', `${Math.min(rect?.bottom ? rect.bottom + 10 : 72, innerHeight - 160)}px`);
  dialogGlass?.refresh();
}
function destination(action: string) {
  close(false);
  if (action.startsWith('route:')) { location.assign(action.slice(6)); return; }
  const portfolio = !!document.querySelector('.portfolio-page');
  if (!portfolio) {
    // A safe UI-only destination also works when browser storage is blocked.
    const section = action === 'controls' || action === 'panel:status' ? 'about' : 'contact';
    const suffix = action.startsWith('section:') ? `#${action.slice(8)}` : `?explore=${encodeURIComponent(action === 'controls' ? action : action.slice(6))}#${section}`;
    location.assign(portfolioHref(exploreLocale()) + suffix);
    return;
  }
  // Native dialog closing restores focus before section navigation takes focus.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.dispatchEvent(new CustomEvent('lcc:exploration-destination', { detail: action }));
  }));
}
function render() {
  if (!dialog?.open) return;
  const focused = (document.activeElement as HTMLElement)?.dataset.key;
  const scroll = dialog.querySelector('.explore-groups')?.scrollTop ?? 0;
  const locale = exploreLocale(); const { ui, guide, groups, descriptions, label } = explorationCopy(locale);
  const progress = explorationProgress(); const { done, total } = explorationCount();
  const progressText = guide.progress.replace('{done}', String(done)).replace('{total}', String(total));
  dialog.lang = locale;
  const header = node('header', undefined, 'explore-header');
  const headingRow = node('div', undefined, 'explore-heading');
  const heading = node('h2', ui[0]); heading.id = 'exploration-title';
  const dismiss = button('', () => close(), 'close'); dismiss.append(icon('close')); dismiss.setAttribute('aria-label', ui[5]); dismiss.className = 'explore-close';
  headingRow.append(heading, dismiss);
  const intro = node('p', ui[1], 'explore-muted');
  intro.id = 'exploration-description';
  const status = node('div', undefined, 'explore-status');
  status.append(node('span', done === total ? ui[11] : progressText), node('span', `${Math.round(done / total * 100)}%`, 'explore-percent'));
  const meter = node('progress'); meter.max = total; meter.value = done; meter.setAttribute('aria-label', progressText);
  header.append(headingRow, intro, status, meter);
  const next = explorationSteps.find(step => step[1] && !progress.completed.includes(step[0]));
  const resume = node('div', undefined, 'explore-resume');
  if (next) {
    const action = button('', () => destination(next[2]), 'next'); action.className = 'explore-next';
    const text = node('span'); text.append(node('small', guide.next), node('span', label(next[0])));
    action.append(text, icon('arrow')); resume.append(action);
  } else {
    resume.classList.add('explore-finished'); resume.append(icon('check'), node('p', guide.finished));
  }
  const toolbar = node('div', undefined, 'explore-toolbar');
  const filterLabel = node('label', undefined, 'explore-filter');
  const filter = node('input'); filter.type = 'checkbox'; filter.checked = unfinishedOnly; filter.dataset.key = 'unfinished';
  filter.onchange = () => { unfinishedOnly = filter.checked; render(); };
  filterLabel.append(filter, document.createTextNode(guide.unfinished)); toolbar.append(filterLabel);
  const list = node('div', undefined, 'explore-groups');
  explorationGroups.forEach((group, index) => {
    const steps = explorationSteps.filter(step => step[0].split('.')[0] === group);
    const required = steps.filter(step => step[1]);
    const complete = required.filter(step => progress.completed.includes(step[0])).length;
    const detail = node('details'); detail.open = expanded.has(group);
    detail.dataset.group = group;
    detail.hidden = unfinishedOnly && steps.every(step => progress.completed.includes(step[0]));
    detail.dataset.complete = String(required.length > 0 && complete === required.length);
    const summary = node('summary');
    const groupCheck = node('span', undefined, 'explore-group-check'); groupCheck.setAttribute('aria-hidden', 'true');
    if (required.length && complete === required.length) groupCheck.append(icon('check'));
    const count = node('span', required.length ? `${complete}/${required.length}` : ui[3], 'explore-group-count');
    if (required.length) count.setAttribute('aria-label', guide.progress.replace('{done}', String(complete)).replace('{total}', String(required.length)));
    const chevron = icon('chevron'); chevron.classList.add('explore-chevron');
    summary.append(groupCheck, node('span', groups[index], 'explore-group-label'), count, chevron);
    summary.dataset.key = group;
    detail.ontoggle = () => { if (detail.open) expanded.add(group); else expanded.delete(group); };
    const items = node('ul');
    const extras = node('ul');
    steps.forEach(([id, mandatory, action]) => {
      const finished = progress.completed.includes(id);
      const li = node('li'); li.dataset.step = id;
      li.hidden = unfinishedOnly && finished; li.dataset.complete = String(finished);
      const check = node('span', undefined, 'explore-check'); check.setAttribute('aria-hidden', 'true');
      if (finished) check.append(icon('check'));
      const go = button('', () => destination(action), id); go.className = 'explore-step-action';
      go.append(check, node('span', label(id), 'explore-step-label'), icon('arrow'));
      go.setAttribute('aria-label', `${finished ? ui[15] + '. ' + guide.revisit : ui[4]}: ${label(id)}`);
      li.append(go); (mandatory ? items : extras).append(li);
    });
    const body = node('div', undefined, 'explore-group-body');
    body.append(node('p', descriptions[index], 'explore-muted'), items);
    if (steps.some(step => !step[1] && (!unfinishedOnly || !progress.completed.includes(step[0])))) {
      body.append(node('p', guide.extras, 'explore-extras-title'), node('p', guide.hint, 'explore-extras-hint'), extras);
    }
    detail.append(summary, body); list.append(detail);
  });
  const footer = node('footer', undefined, 'explore-footer');
  const toggleLabel = node('label', undefined, 'explore-notifications');
  const toggle = node('input'); toggle.type = 'checkbox'; toggle.checked = !progress.muted; toggle.dataset.key = 'mute';
  toggle.onchange = () => setExplorationMuted(!toggle.checked);
  toggleLabel.append(toggle, document.createTextNode(ui[6])); footer.append(toggleLabel);
  if (resetConfirm) {
    const confirmation = node('div', undefined, 'explore-reset');
    const cancel = button(ui[10], () => { resetConfirm = false; render(); }, 'cancel-reset');
    const reset = button(ui[9], () => { resetConfirm = false; resetExploration(); }, 'reset'); reset.className = 'explore-reset-confirm';
    confirmation.append(node('p', guide.reset), cancel, reset);
    footer.append(confirmation);
  } else footer.append(button(ui[7], () => { resetConfirm = true; render(); dialog?.querySelector<HTMLButtonElement>('[data-key="cancel-reset"]')?.focus(); }, 'reset-start'));
  const announcement = dialog.querySelector<HTMLElement>('.explore-announcement') ?? node('span', undefined, 'explore-announcement');
  announcement.setAttribute('role', 'status'); announcement.setAttribute('aria-atomic', 'true');
  // Keep the mounted live region and liquid glass layers intact across repaints.
  dialog.querySelectorAll(':scope > :not(.explore-announcement):not([data-lg-layer])').forEach(el => el.remove());
  if (!announcement.isConnected) dialog.append(announcement);
  dialog.insertBefore(header, announcement);
  dialog.insertBefore(resume, announcement);
  dialog.insertBefore(toolbar, announcement);
  dialog.insertBefore(list, announcement);
  dialog.insertBefore(footer, announcement);
  if (announcement.textContent !== progressText) requestAnimationFrame(() => { announcement.textContent = progressText; });
  list.scrollTop = scroll;
  if (focused) {
    const next = dialog.querySelector<HTMLElement>(`[data-key="${focused}"]`) ?? dialog.querySelector<HTMLElement>('[data-key="reset-start"]') ?? dialog.querySelector<HTMLElement>('[data-key="close"]');
    next?.focus({ preventScroll: true });
  }
  position();
}
export function showExploration(trigger?: HTMLElement, group?: string) {
  ensureStyles();
  anchor = trigger ?? document.querySelector<HTMLElement>('[data-explore-trigger]') ?? undefined;
  dismissNotice();
  if (!dialog) {
    dialog = node('dialog', undefined, 'exploration-panel'); dialog.id = 'website-exploration';
    dialog.setAttribute('aria-labelledby', 'exploration-title');
    dialog.setAttribute('aria-describedby', 'exploration-description');
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog!.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close(); } });
    document.body.append(dialog);
    dialogGlass = attachLiquidGlass(dialog, {
      material: 'regular',
      refraction: 18,
      dispersion: 0.08,
      blur: 1,
      interactive: false,
    });
    window.addEventListener('lcc:exploration-change', render);
    window.addEventListener('lcc:locale-change', render);
    window.addEventListener('resize', position);
  }
  if (group) unfinishedOnly = false;
  selectedGroup = group ?? explorationSteps.find(step => step[1] && !explorationProgress().completed.includes(step[0]))?.[0].split('.')[0] ?? explorationSteps.find(step => !explorationProgress().completed.includes(step[0]))?.[0].split('.')[0] ?? 'sections';
  expanded.add(selectedGroup); resetConfirm = false;
  if (!dialog.open) dialog.showModal();
  setExplorationOpen(true); render();
  dialogGlass?.refresh();
  document.querySelectorAll('[data-explore-trigger]').forEach(el => { el.setAttribute('aria-expanded', 'true'); el.setAttribute('aria-controls', 'website-exploration'); });
  dialog.querySelector<HTMLElement>('[data-key="close"]')?.focus();
  if (group) dialog.querySelector(`[data-group="${group}"]`)?.scrollIntoView({ block: 'nearest' });
}
export function notifyExploration(id: ExplorationStep, complete: boolean, count: number) {
  ensureStyles();
  dismissNotice(); clearTimeout(noticeTimer);
  const { ui, label } = explorationCopy(exploreLocale());
  notice = node('div', undefined, 'exploration-notice'); notice.setAttribute('role', 'status');
  if (complete) notice.dataset.complete = 'true';
  const badge = node('span', undefined, 'explore-notice-badge');
  badge.setAttribute('aria-hidden', 'true');
  badge.append(icon('check'));
  const message = node('span', `${complete ? ui[11] : count > 1 ? `${count} · ${ui[13]}` : `${ui[15]} · ${label(id)}`} · ${ui[12]}`, 'explore-notice-copy');
  const content = button('', () => void openExploration(undefined, id.split('.')[0]));
  content.className = 'explore-notice-action';
  content.append(badge, message);
  const dismiss = button('', () => {
    const restore = notice?.contains(document.activeElement);
    dismissNotice();
    if (restore) document.querySelector<HTMLElement>('[data-explore-trigger]')?.focus({ preventScroll: true });
  }); dismiss.className = 'explore-notice-dismiss'; dismiss.append(icon('close')); dismiss.setAttribute('aria-label', ui[5]);
  notice.append(content, dismiss); document.body.append(notice);
  noticeGlass = attachLiquidGlass(notice, {
    material: 'regular',
    refraction: 15,
    dispersion: 0.12,
    blur: 0.8,
    interactive: true,
    elastic: false,
  });
  noticeTimer = setTimeout(() => dismissNotice(), 6000);
  notice.addEventListener('focusin', () => clearTimeout(noticeTimer));
  const resumeTimer = () => { if (!notice?.matches(':hover, :focus-within')) { clearTimeout(noticeTimer); noticeTimer = setTimeout(() => dismissNotice(), 6000); } };
  notice.addEventListener('focusout', resumeTimer);
  notice.addEventListener('pointerenter', () => clearTimeout(noticeTimer));
  notice.addEventListener('pointerleave', resumeTimer);
}
