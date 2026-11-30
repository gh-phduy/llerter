import { useState } from 'react';
import App from './App';
import './zalo-save.css';

export default function BrowserGate() {
  const ua = navigator.userAgent;
  const inApp = /Zalo|\bwv\b|FBAN|FBAV|Instagram/i.test(ua);
  const [message, setMessage] = useState('');
  if (!inApp) return <App />;
  const target = new URL('/open-browser/', window.location.origin);
  const intent = `intent://${target.host}${target.pathname}#Intent;scheme=${target.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(target.href)};end`;
  return <main className="zalo-save-page">
    <div className="zalo-save-controls">
      <h1>Mở trình duyệt để tạo và tải thiệp</h1>
      <p>Bạn đang mở trang trong ứng dụng. Hãy mở bằng Chrome hoặc Safari để tải thiệp.</p>
      {/Android/i.test(ua) && <a className="btn btn-primary" href={intent}>Mở bằng Chrome</a>}
      <p>Nếu nút không mở được: bấm menu ⋮ hoặc … của Zalo → Mở bằng trình duyệt. Trên iPhone, chọn Safari nếu có.</p>
      <button type="button" className="btn btn-secondary" onClick={async () => {
        try { await navigator.clipboard.writeText(target.href); setMessage('Đã copy. Mở Chrome/Safari và dán link vào thanh địa chỉ.'); }
        catch { setMessage('Hãy chọn và sao chép link bên dưới, rồi dán vào Chrome/Safari.'); }
      }}>Copy link để mở trình duyệt</button>
      <input aria-label="Link mở trình duyệt" value={target.href} readOnly onFocus={event => event.currentTarget.select()} />
      <p role="status">{message}</p>
    </div>
  </main>;
}
