/**
 * sessionStorage that never throws. It does when the browser blocks storage
 * (cookies off, some private modes), and an exception in an effect takes the
 * whole page down with it.
 */
export function stored(key: string): boolean {
  try {
    return sessionStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}

export function store(key: string): void {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    // nothing to remember it in; it will just be asked again
  }
}
