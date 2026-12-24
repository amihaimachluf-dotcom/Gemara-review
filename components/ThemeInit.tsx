"use client";

import { useEffect } from "react";

/** Applies saved theme/font-size preferences from localStorage on load. */
export default function ThemeInit() {
  useEffect(() => {
    const theme = localStorage.getItem("gemara-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (theme === "dark" || (!theme && prefersDark)) {
      document.documentElement.classList.add("dark");
    }
    const size = localStorage.getItem("gemara-font-size");
    if (size) {
      document.documentElement.style.setProperty("--gemara-size", `${size}rem`);
    }
  }, []);
  return null;
}
