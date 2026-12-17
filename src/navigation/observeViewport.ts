// Visibility is an enhancement. Unavailable or failing observers must never
// leave a directory entry hidden or prevent the cover from responding.
export function observeViewport(
  elements: Iterable<Element>, callback: IntersectionObserverCallback, options?: IntersectionObserverInit,
) {
  let observer: IntersectionObserver | undefined;
  try {
    observer = new IntersectionObserver(callback, options);
    for (const element of elements) observer.observe(element);
    return () => observer?.disconnect();
  } catch {
    observer?.disconnect();
  }
}
