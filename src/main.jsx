import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { registerServiceWorker } from './pwa/registerServiceWorker.js';
import './styles/variables.css';
import './styles/animations.css';
import './styles/globals.css';
import './styles/cosecha.css';
import './styles/navidad.css';
import './styles/tomi.css';

registerServiceWorker();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
