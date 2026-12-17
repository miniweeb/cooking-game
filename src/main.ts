import '@fontsource/baloo-bhai-2/vietnamese-400.css';
import '@fontsource/baloo-bhai-2/vietnamese-700.css';
import '@fontsource/baloo-bhai-2/vietnamese-800.css';
import '@fontsource/baloo-bhai-2/latin-400.css';
import '@fontsource/baloo-bhai-2/latin-700.css';
import '@fontsource/baloo-bhai-2/latin-800.css';
import './style.css';
import { App } from './app';

// Load every Baloo Bhai 2 weight (with Vietnamese glyphs) before building the UI so text never
// flashes in a fallback font with misplaced diacritics.
const sample = 'Tiệm Bánh Mây ằẳẵặ ểễệ ổỗộ ởỡợ ửữự ỷỹỵ đ';
const fontsReady = Promise.race([
  Promise.all([400, 700, 800].map((w) => document.fonts.load(`${w} 16px "Baloo Bhai 2"`, sample))),
  new Promise((r) => setTimeout(r, 2500)),
]).catch(() => undefined);

void fontsReady.then(() => {
  const root = document.getElementById('app')!;
  const app = new App(root);
  (window as unknown as { __app: App }).__app = app;
});
import { FOODS } from './game/data';
(window as unknown as { __foods: string[] }).__foods = Object.keys(FOODS);
