"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useHydrated } from './use-browser-state';

const themeEvent = 'hospital-theme-change';
const subscribeTheme = (notify: () => void) => {
  window.addEventListener(themeEvent, notify);
  return () => window.removeEventListener(themeEvent, notify);
};
const readTheme = () => localStorage.getItem('theme') === 'dark' ||
  (!("theme" in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
const serverTheme = () => false;

export function useTheme() {
  const isDark = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  const hydrated = useHydrated();

  useEffect(() => {
    if (!hydrated) return;
    const isDarkMode = isDark;
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [hydrated, isDark]);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
    window.dispatchEvent(new Event(themeEvent));
  };

  return { isDark, toggleTheme };
}
