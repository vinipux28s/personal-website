// Static shells attach once; the React route already owns connected content.
export function ensurePortfolioSection(root: HTMLElement, id: string) {
  const content = root.querySelector<HTMLElement>(`[data-section-id="${id}"]`);
  const template = content?.querySelector<HTMLTemplateElement>(':scope > template[data-deferred-section]');
  if (content && template) {
    content.replaceChildren(template.content);
    content.closest<HTMLElement>('.portfolio-section')!.removeAttribute('data-deferred');
    window.dispatchEvent(new CustomEvent('lcc:section-attached', { detail: id }));
  }
  return content;
}
