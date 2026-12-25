// Where an element's text stands, apart from the element's own box.
export function readTextBox(element: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}
