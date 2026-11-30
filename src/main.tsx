import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import BrowserGate from './BrowserGate';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {['', '/open-browser'].includes(window.location.pathname.replace(/\/+$/, '')) ? <BrowserGate /> : <App />}
  </StrictMode>,
);
