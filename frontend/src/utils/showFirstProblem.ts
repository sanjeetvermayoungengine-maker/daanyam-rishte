/**
 * The Next button is always on screen, so what stopped it may not be. Call it
 * from the submit handler; it waits for the error messages to be drawn.
 */
export function showFirstProblem(form: HTMLElement) {
  window.requestAnimationFrame(() => {
    const problem = form.querySelector<HTMLElement>('[aria-invalid="true"], .field-error');
    problem?.focus({ preventScroll: true });
    problem?.scrollIntoView?.({ block: "center" });
  });
}
