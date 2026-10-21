import { parseFragment, serialize } from 'parse5';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const hash = value => createHash('sha256').update(value).digest('hex').slice(0, 12);
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;

// Only the native shell owns these SVGs. Islands retain their exact React markup.
export function staticPortfolioDom(markup) {
  const tree = parseFragment(markup);
  const icons = new Map();
  const visit = (node, inIsland = false) => {
    inIsland ||= attr(node, 'data-portfolio-island') !== undefined;
    if (node.tagName === 'svg' && !inIsland && !node.childNodes.some(child => ['defs', 'title', 'desc'].includes(child.tagName))) {
      const content = serialize(node);
      const attributes = node.attrs.filter(item => !['xmlns', 'class', 'style', 'focusable', 'width', 'height'].includes(item.name) && !item.name.startsWith('aria-'))
        .map(item => `${item.name}="${item.value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}"`).join(' ');
      const graphic = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" ${attributes}>${content}</svg>`;
      const id = `portfolio-icon-${hash(graphic)}`;
      icons.set(id, graphic);
      const size = value => /^\d+(?:\.\d+)?$/.test(value) ? `${value}px` : value;
      const dimensions = `--portfolio-icon-width:${size(attr(node, 'width') || '24')};--portfolio-icon-height:${size(attr(node, 'height') || '24')}`;
      const style = node.attrs.find(item => item.name === 'style');
      if (style) style.value += `;${dimensions}`;
      else node.attrs.push({ name: 'style', value: dimensions });
      const classes = node.attrs.find(item => item.name === 'class');
      if (classes) classes.value += ` portfolio-static-icon ${id}`;
      else node.attrs.push({ name: 'class', value: `portfolio-static-icon ${id}` });
      node.childNodes = [];
      if (attr(node, 'aria-label') === undefined && attr(node, 'aria-hidden') === undefined) node.attrs.push({ name: 'aria-hidden', value: 'true' });
      if (attr(node, 'aria-label') !== undefined && attr(node, 'role') === undefined) node.attrs.push({ name: 'role', value: 'img' });
      node.attrs = node.attrs.filter(item => ['class', 'style', 'id', 'role', 'title', 'tabindex'].includes(item.name) || /^(aria-|data-)/.test(item.name));
      node.tagName = node.nodeName = 'span';
      node.namespaceURI = 'http://www.w3.org/1999/xhtml';
      return;
    }
    for (const child of node.childNodes || []) visit(child, inIsland);
  };
  visit(tree);
  const text = node => node.nodeName === '#text' ? node.value : (node.childNodes || []).map(text).join('');
  const findHeading = node => attr(node, 'data-section-heading') !== undefined ? node : (node.childNodes || []).map(findHeading).find(Boolean);
  const defer = node => {
    const id = attr(node, 'data-section-id');
    if (id && id !== 'about') {
      const wrapper = node.parentNode;
      wrapper.attrs.push({ name: 'id', value: id }, { name: 'data-deferred', value: 'true' });
      // The stable wrapper owns the anchor, including when JavaScript is absent.
      const section = node.childNodes.find(child => attr(child, 'id') === id);
      if (section) section.attrs = section.attrs.filter(item => item.name !== 'id');
      const heading = findHeading(node);
      const label = text(heading).replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]);
      const content = serialize(node);
      const deferred = parseFragment(`<a class="portfolio-section-entry" href="#${id}" data-section-entry="start">${label}</a><h2 class="portfolio-deferred-heading" data-section-heading tabindex="-1">${label}</h2><template data-deferred-section="${id}">${content}</template><noscript>${content}</noscript><a class="portfolio-section-entry" href="#${id}" data-section-entry="end">${label}</a>`);
      node.childNodes = deferred.childNodes;
      node.childNodes.forEach(child => { child.parentNode = node; });
      return;
    }
    for (const child of node.childNodes || []) defer(child);
  };
  defer(tree);
  // Deduplicate each small image across instances without SVG shadow trees.
  const iconCss = [...icons].map(([id, graphic]) => {
    const bitmap = new URL(`../public/portfolio-icons/${id}.png`, import.meta.url);
    const cached = existsSync(bitmap);
    const mime = cached ? 'image/png' : 'image/svg+xml';
    const bytes = cached ? readFileSync(bitmap) : Buffer.from(graphic);
    return `.${id}{--portfolio-icon-image:url("data:${mime};base64,${bytes.toString('base64')}")}`;
  }).join('\n');
  return { html: serialize(tree), iconCss };
}
