import * as parser from 'parse5';

export function staticPortfolioPanes(html) {
  const tree = parser.parseFragment(html);
  const visit = node => {
    const id = node.attrs?.find(attr => attr.name === 'data-section-id')?.value;
    if (id && id !== 'about') {
      const content = node.childNodes.map(child => parser.serializeOuter(child)).join('');
      // Templates are parsed and ready, but do not participate in startup style
      // calculation. noscript preserves the complete readable portfolio.
      const replacement = parser.parseFragment(`<template data-portfolio-pane="${id}">${content}</template><noscript>${content}</noscript>`);
      node.childNodes = replacement.childNodes;
      node.childNodes.forEach(child => { child.parentNode = node; });
      return;
    }
    node.childNodes?.forEach(visit);
  };
  visit(tree);
  return parser.serialize(tree);
}
