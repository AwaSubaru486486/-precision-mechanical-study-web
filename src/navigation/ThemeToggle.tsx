import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";

const darkScheme = "(prefers-color-scheme: dark)";

function savedTheme() {
  try {
    const value = localStorage.getItem(document.documentElement.dataset.themeKey!);
    if (value === "light" || value === "dark") return value;
  } catch { /* Storage may be blocked. The switch still works in memory. */ }
}

function reveal(button: HTMLElement, apply: () => void) {
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return () => {};
  }
  if (!document.startViewTransition || !CSS.registerProperty) {
    root.dataset.themeTransition = "fade";
    apply();
    const clear = () => { delete root.dataset.themeTransition; };
    const timer = window.setTimeout(clear, 260);
    return () => { clearTimeout(timer); clear(); };
  }

  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty("--theme-origin", x + "px " + y + "px");
  root.style.setProperty("--theme-radius", Math.ceil(radius) + "px");
  root.dataset.themeTransition = "reveal";
  const turn = document.startViewTransition(apply);
  // A second click or a route change can supersede this snapshot.
  let active = true;
  function clear() {
    if (!active) return;
    active = false;
    delete root.dataset.themeTransition;
    root.style.removeProperty("--theme-origin");
    root.style.removeProperty("--theme-radius");
  }
  turn.ready.catch(() => {});
  turn.finished.then(clear, clear);
  return () => {
    if (active) turn.skipTransition();
    clear();
  };
}

export function ThemeToggle() {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === "dark");
  const preference = useRef<"dark" | "light" | undefined>(undefined);
  const cancel = useRef<() => void>(() => {});

  function applyTheme() {
    const theme = preference.current ?? (matchMedia(darkScheme).matches ? "dark" : "light");
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101621" : "#113fdd");
    setDark(theme === "dark");
  }

  useEffect(() => {
    const scheme = matchMedia(darkScheme);
    function followSystem() {
      if (!preference.current) applyTheme();
    }
    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== document.documentElement.dataset.themeKey) return;
      cancel.current();
      preference.current = savedTheme();
      applyTheme();
    }
    sync();
    scheme.addEventListener("change", followSystem);
    window.addEventListener("storage", sync);
    const stop = () => cancel.current();
    window.addEventListener("hashchange", stop);
    return () => {
      stop();
      scheme.removeEventListener("change", followSystem);
      window.removeEventListener("storage", sync);
      window.removeEventListener("hashchange", stop);
    };
  }, []);

  function toggle(button: HTMLButtonElement) {
    cancel.current();
    preference.current = (preference.current ?? root.dataset.theme) === "dark" ? "light" : "dark";
    try { localStorage.setItem(root.dataset.themeKey!, preference.current); } catch { /* Memory only. */ }
    cancel.current = reveal(button, applyTheme);
  }

  return <button type="button" className="theme-toggle" aria-label="深色模式" aria-pressed={dark}
    title={dark ? "切换到浅色模式" : "切换到深色模式"} onClick={event => toggle(event.currentTarget)}>
    <Moon size={20} aria-hidden="true" />
    <Sun size={21} aria-hidden="true" />
  </button>;
}
