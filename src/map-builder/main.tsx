import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/martian-mono/standard.css';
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
