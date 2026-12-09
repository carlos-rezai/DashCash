// Markup without its ids and the `url(#…)` references to them, so two renders
// of a component that names a clip path with useId, such as the Logo, compare
// equal: useId makes the id unique to each render.
export function stripIds(html: string): string {
  return html.replace(/id="[^"]*"/g, '').replace(/url\(#[^)]*\)/g, '');
}
