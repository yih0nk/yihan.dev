/** sessionStorage that never throws: blocked storage would otherwise take the page down */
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
