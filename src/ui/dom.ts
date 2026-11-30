/** Tiny DOM helper. Text content only (never HTML from data). */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: HTMLElement, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
}

let root: HTMLElement | null = null;
export function uiRoot(): HTMLElement {
  if (!root) {
    root = document.getElementById('ui') ?? el('div');
    root.id = 'ui';
    if (!root.parentElement) document.body.appendChild(root);
  }
  return root;
}
