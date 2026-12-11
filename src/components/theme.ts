export const THEME_KEY = "hes-theme";

/** Runs in <head> before first paint: stored choice wins, otherwise the OS preference. */
export const themeGuard = `try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;
