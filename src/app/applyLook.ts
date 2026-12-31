import { settingsStore } from '../data/settingsStore';

/** Keeps the page in the chosen theme and text size. tokens.css says what each one looks like. */
export function applyLook() {
  const apply = () => {
    const { theme, textSize } = settingsStore.get();
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.text = textSize;
    // The bar around the page on phones that color it.
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  };
  apply();
  settingsStore.subscribe(apply);
}
