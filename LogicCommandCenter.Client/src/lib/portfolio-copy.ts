// Keep references before the native shell attaches sections or moves highlights. Only copy
// text and localized attributes; runtime layout and React-owned DOM stay intact.
export function capturePortfolioCopy(root: Node): Array<Element | Text> {
  const nodes: Array<Element | Text> = [];
  const visit = (node: Node) => {
    if (node instanceof Text) nodes.push(node);
    if (!(node instanceof Element)) return;
    if (node.matches('[data-portfolio-island], [data-explore-progress], svg, canvas, noscript')) return;
    nodes.push(node);
    const parent = node instanceof HTMLTemplateElement ? node.content : node;
    parent.childNodes.forEach(visit);
  };
  visit(root);
  return nodes;
}
