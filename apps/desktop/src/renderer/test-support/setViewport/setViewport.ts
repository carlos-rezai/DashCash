// Sizes the story window and resolves once window.innerWidth and
// window.innerHeight equal the given size. The Story tests run the stories in
// an iframe that Vitest's browser page sizes; vitest/browser is imported on
// the call, so the Storybook UI, where no Vitest exists, still loads the file.
export async function setViewport(
  width: number,
  height: number,
): Promise<void> {
  const { page } = await import('vitest/browser');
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
