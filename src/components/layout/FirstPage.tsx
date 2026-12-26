"use client";

import { useEffect } from "react";

/** whether this tab has already shown a page: the homepage loader is for a cold arrival only */
let shown = false;
export const siteShown = () => shown;

export default function FirstPage() {
  useEffect(() => {
    shown = true;
  }, []);
  return null;
}
