// A div without attributes holding a deep copy of the element's child nodes,
// nothing stripped: to compare what two elements hold, not the elements
// themselves.
export function copyContents(element: Element): HTMLDivElement {
  const holder = document.createElement('div');
  holder.append(...[...element.childNodes].map((node) => node.cloneNode(true)));
  return holder;
}
