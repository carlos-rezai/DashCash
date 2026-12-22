// Every text the element shows, in document order.
export function readTexts(element: Element): string[] {
  const texts: string[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.textContent !== null && node.textContent !== '') {
      texts.push(node.textContent);
    }
  }
  return texts;
}
