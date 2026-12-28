import '../styles/fonts.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-mono/latin-600.css';
import '@fontsource/ibm-plex-mono/latin-700.css';
import '../styles/tokens.css';
import '../styles/kit.css';
import '../styles/app.css';
import '../styles/map-studio.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MapStudioApp } from './MapStudioApp';

document.documentElement.dataset.theme = 'dark';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MapStudioApp />
  </StrictMode>
);
