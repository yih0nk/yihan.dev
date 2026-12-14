"use client";

import { useEffect } from "react";

/**
 * Whether this tab has already shown a page of the site. The homepage loader
 * is for a cold arrival only: someone who came in on /blog and then clicked
 * through to the homepage gets the cross-fade, not a three-second splash.
 */
let shown = false;
export const siteShown = () => shown;

/** Mounted once in the root layout; marks the first page as shown. */
export default function FirstPage() {
  useEffect(() => {
    shown = true;
  }, []);
  return null;
}
