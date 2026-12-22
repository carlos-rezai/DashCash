// A deep copy of the element, its own attributes kept, without any id and the
// `url(#…)` references to them: useId makes an id unique to each render, so two
// renders only compare equal without them.
export function cloneWithoutIds(element: Element): Element {
  const copy = element.cloneNode(true) as Element;
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    node.removeAttribute('id');
    for (const attribute of [...node.attributes]) {
      node.setAttribute(
        attribute.name,
        attribute.value.replace(/url\(#[^)]*\)/g, ''),
      );
    }
  }
  return copy;
}
