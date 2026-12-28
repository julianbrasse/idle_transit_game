import '@fontsource-variable/ibm-plex-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '@fontsource/ibm-plex-mono/600.css';
import '@fontsource/ibm-plex-mono/700.css';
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
