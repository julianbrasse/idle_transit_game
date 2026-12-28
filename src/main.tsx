import 'pixi.js/unsafe-eval';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { registerCustomCityDefs } from './sim/cities';
import { loadCustomCityDefs, validateCustomCityDef } from './sim/customMaps';
import './styles/fonts.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import './styles/tokens.css';
import './styles/kit.css';
import './styles/app.css';

const bundledModules = import.meta.glob('../community-maps/*.json', { eager: true, import: 'default' });
const bundledMaps = Object.values(bundledModules)
  .map((raw) => validateCustomCityDef(raw))
  .filter((res) => res.ok && res.cityDef)
  .map((res) => res.cityDef!);

registerCustomCityDefs([...bundledMaps, ...loadCustomCityDefs()]);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
