import { useRef, useState, type MouseEvent } from 'react';
import { ArrowUpRight, ChevronDown, Check, Copy, ExternalLink, MoreHorizontal, MoreVertical } from 'lucide-react';
import App from './App';
import { isIOSBrowser } from './lib/renderInvitation';
import './browser-gate.css';

export default function BrowserGate() {
  const ua = navigator.userAgent;
  const preview = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('gate-preview') : null;
  const inApp = /Zalo|\bwv\b|FBAN|FBAV|Instagram/i.test(ua);
  const android = preview ? preview === 'android' : /Android/i.test(ua);
  const ios = preview ? preview === 'ios' : isIOSBrowser();
  const guideRef = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [showLink, setShowLink] = useState(false);
  if (!inApp && !preview) return <App />;
  const target = new URL('/', window.location.origin);
  const intent = `intent://${target.host}${target.pathname}#Intent;scheme=${target.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(target.href)};end`;
  const chromeUrl = ios ? target.href.replace(/^https:/, 'googlechromes:').replace(/^http:/, 'googlechrome:') : intent;
  // Experimental Safari scheme: support depends on iOS and the host app.
  // Only HTTPS is supported; local HTTP previews keep the guide action.
  const safariUrl = target.protocol === 'https:' ? target.href.replace(/^https:/, 'x-safari-https:') : null;
  const showGuide = (event: MouseEvent<HTMLButtonElement>) => {
    guideRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' });
    if (event.detail === 0) guideRef.current?.focus({ preventScroll: true });
  };
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(target.href);
      setCopied(true);
      setMessage('Đã sao chép link. Mở Chrome hoặc Safari và dán vào thanh địa chỉ.');
    } catch {
      setShowLink(true);
      setMessage('Chọn và sao chép link bên dưới, rồi dán vào Chrome hoặc Safari.');
    }
  };
  return <main className="browser-gate">
    <header className="gate-brand"><span>ACTA</span><span>Đại hội 2026<br />Hành trình 7 năm</span></header>
    <section className="gate-layout" aria-labelledby="gate-title">
      <div className="gate-art" aria-hidden="true">
        <div className="gate-invitation"><img src="/thiep-moi-template.png?v=2" alt="" /></div>
        <span className="gate-art-caption">Một lời mời. Trọn vẹn sự trân trọng.</span>
      </div>
      <div className="gate-content">
        <div className="gate-context"><ExternalLink size={16} aria-hidden="true" /> Tiếp tục trong trình duyệt</div>
        <h1 id="gate-title">Mở trình duyệt,<br />nhận thiệp trọn vẹn.</h1>
        <p className="gate-description">Zalo có thể hạn chế tải ảnh. Mở trang bằng {android ? 'Chrome' : 'Safari hoặc Chrome'} để tạo và lưu thiệp mời về máy.</p>
        {ios && safariUrl && <a className="gate-primary" href={safariUrl} onClick={() => setAttempted(true)}>
          Mở bằng Safari <ArrowUpRight size={22} aria-hidden="true" />
        </a>}
        {ios && !safariUrl && <button type="button" className="gate-primary gate-safari" onClick={showGuide}>
          Xem cách mở Safari <ChevronDown size={22} aria-hidden="true" />
        </button>}
        {ios && <p className="gate-feedback">Nếu Safari không mở, bấm dấu … trên thanh Zalo ở góc trên bên phải → mở bằng trình duyệt.</p>}
        {(android || ios) && <a className={ios ? 'gate-copy' : 'gate-primary'} href={chromeUrl} onClick={() => setAttempted(true)}>
          Mở bằng Chrome <ArrowUpRight size={22} aria-hidden="true" />
        </a>}
        {ios && <p className="gate-feedback">Nút Chrome dùng khi máy đã cài Chrome. Zalo có thể yêu cầu xác nhận mở ứng dụng.</p>}
        {!android && !ios && <button type="button" className="gate-primary gate-safari" onClick={showGuide}>Cách mở trình duyệt <ChevronDown size={22} aria-hidden="true" /></button>}
        {attempted && <p className="gate-feedback" role="status">Nếu bạn vẫn ở đây, hãy mở bằng menu Zalo theo hướng dẫn bên dưới.</p>}
        <div className="gate-guide">
          <h2 ref={guideRef} tabIndex={-1}>{android ? 'Không mở được Chrome?' : 'Mở bằng menu Zalo'}</h2>
          <ol>
            <li><span className="gate-step">1</span><div>Bấm <span className="gate-menu">{android ? <MoreVertical size={20} /> : <MoreHorizontal size={20} />}<span className="gate-sr">menu</span></span> ở góc trên bên phải của Zalo.</div></li>
            <li><span className="gate-step">2</span><div>Chọn <strong>Mở bằng trình duyệt</strong>{!android && ' hoặc Mở bằng Safari'}.</div></li>
          </ol>
          <p>Tên mục có thể khác tùy phiên bản Zalo.</p>
        </div>
        <button type="button" className="gate-copy" onClick={copyLink}>
          {copied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
          {copied ? 'Đã sao chép đường dẫn' : 'Sao chép link để mở thủ công'}
        </button>
        <p className="gate-status" role="status">{message}</p>
        {showLink && <input className="gate-link" aria-label="Đường dẫn tạo thiệp" value={target.href} readOnly onFocus={event => event.currentTarget.select()} />}
      </div>
    </section>
    <footer className="gate-footer">Liên minh ACTA <span>Thư mời Đại hội & Tiệc mừng 7 năm</span></footer>
  </main>;
}
