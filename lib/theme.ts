/** Dark or light, kept per device in localStorage. An inline script in the
 *  layout applies it before the first paint, so there is no flash of the
 *  wrong theme — and it needs no database column. */
export const THEME_KEY = "effectivelog.theme";
export type Theme = "dark" | "light";
export const THEMES: Theme[] = ["dark", "light"];
export const THEME_COLOR: Record<Theme, string> = { dark: "#0b0b0c", light: "#f4f2ee" };

export function parseTheme(value: string | null | undefined): Theme {
  return value === "light" ? "light" : "dark";
}

export function readTheme(): Theme {
  try { return parseTheme(localStorage.getItem(THEME_KEY)); } catch { return "dark"; }
}

/** Runs in <head> before anything paints. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}")==="light"?"light":"dark";document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="light"?"${THEME_COLOR.light}":"${THEME_COLOR.dark}");}catch(e){}})();`;
