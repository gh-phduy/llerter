import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import BrowserGate from './BrowserGate';
import { installRoundRectPolyfill } from './lib/canvasPolyfill';
import './index.css';

// Chỉ bật ở route thử; các route khác giữ nguyên hành vi đã phát hành.
if (window.location.pathname.replace(/\/+$/, '') === '/zalo-share') installRoundRectPolyfill();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {['', '/open-browser'].includes(window.location.pathname.replace(/\/+$/, '')) ? <BrowserGate /> : <App />}
  </StrictMode>,
);
