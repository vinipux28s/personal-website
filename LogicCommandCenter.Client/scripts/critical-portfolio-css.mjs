import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
// Reuse Vite's installed CSS parser rather than adding a runtime dependency.
const postcss = require(createRequire(require.resolve('vite')).resolve('postcss'));
const decode = name => name.replace(/\\([\da-f]{1,6})\s?/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16))).replace(/\\(.)/g, '$1');

export function criticalPortfolioCss(css, markup, extraClasses = '') {
  const classes = new Set([...markup.matchAll(/class="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/)));
  for (const value of extraClasses.split(/\s+/)) classes.add(value);
  const ast = postcss.parse(css);
  ast.walkRules(rule => {
    // Keep global/reset rules, palette tokens, native controllers and keyframes.
    if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    const names = [...rule.selector.matchAll(/(?<![\\\w])\.((?:\\.|[\w-])+)/g)].map(match => decode(match[1]));
    if (!names.length || names.some(name => classes.has(name) || /^(portfolio-|section-|map-preview|theme-|control-|liquid-glass-)/.test(name))) return;
    // Nested selectors belong to an already retained parent, not an unused class.
    if (rule.selector.includes('&')) return;
    rule.remove();
  });
  ast.walkAtRules(rule => { if (rule.nodes && rule.nodes.length === 0) rule.remove(); });
  return ast.toString();
}
