// Sizes the story window and resolves once window.innerWidth and
// window.innerHeight equal the given size. The Story tests run the stories in
// an iframe that Vitest's browser page sizes; vitest/browser is imported on
// the call. In the Storybook UI, where no Vitest exists, that import throws:
// the window then stays as it is and the stories still render.
export async function setViewport(
  width: number,
  height: number,
): Promise<void> {
  let page: typeof import('vitest/browser').page;
  try {
    ({ page } = await import('vitest/browser'));
  } catch {
    return;
  }
  await page.viewport(width, height);
  await new Promise<void>((resolve) => {
    const check = (): void => {
      if (window.innerWidth === width && window.innerHeight === height) {
        resolve();
        return;
      }
      requestAnimationFrame(check);
    };
    check();
  });
}
