import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import BrowserGate from './BrowserGate';
import { installRoundRectPolyfill } from './lib/canvasPolyfill';
import './fonts.css';
import './index.css';

installRoundRectPolyfill();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {['', '/open-browser'].includes(window.location.pathname.replace(/\/+$/, '')) ? <BrowserGate /> : <App />}
  </StrictMode>,
);
