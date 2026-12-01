import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ExternalLink, Share2 } from 'lucide-react';
import { getExternalBrowserLinks, isInAppBrowser } from './lib/externalBrowser';
import { CANVAS_HEIGHT, CANVAS_WIDTH, canNativeShareFile, isIOSBrowser } from './lib/renderInvitation';
import './zalo-save.css';

export interface PreparedInvitation {
  blob: Blob;
  dataUrl: string;
  filename: string;
}

function getOpenInBrowser(path: string): { href: string; label: string } | null {
  if (!isInAppBrowser()) return null;
  const ios = isIOSBrowser();
  if (!ios && !/Android/i.test(navigator.userAgent)) return null;
  const { chromeUrl, safariUrl } = getExternalBrowserLinks(new URL(path, window.location.origin), ios);
  return ios && safariUrl
    ? { href: safariUrl, label: 'Mở bằng Safari' }
    : { href: chromeUrl, label: 'Mở bằng Chrome' };
}

export default function ZaloSaveView({ invitation, actionLabel, openInBrowserPath, onClose }: {
  invitation: PreparedInvitation;
  /** Tên nút đã mở màn hình này, để hướng dẫn thử lại đúng nút. */
  actionLabel: string;
  /** Nếu có, trình duyệt trong ứng dụng (Zalo, Facebook...) hiện thêm nút mở trang này ở trình duyệt ngoài. */
  openInBrowserPath?: string;
  onClose: () => void;
}) {
  const backRef = useRef<HTMLButtonElement>(null);
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState('');
  const file = useMemo(() => new File([invitation.blob], invitation.filename, {
    type: 'image/jpeg',
  }), [invitation]);
  const canShare = canNativeShareFile(file);
  const openInBrowser = openInBrowserPath ? getOpenInBrowser(openInBrowserPath) : null;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousScroll = window.scrollY;
    window.scrollTo(0, 0);
    backRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') backRef.current?.click();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
      window.scrollTo(0, previousScroll);
    };
  }, []);

  // The file is prepared before this click so native share keeps user activation.
  const share = async () => {
    setSharing(true);
    setMessage('');
    try {
      await navigator.share({ files: [file], title: 'Thư mời Đại hội ACTA 2026' });
      setMessage('Đã chuyển ảnh tới mục bạn chọn. Hãy kiểm tra nơi lưu ảnh.');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setMessage('Không mở được bảng chia sẻ. Hãy nhấn giữ ảnh bên dưới để lưu.');
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <main className="zalo-save-page" aria-label="Lưu ảnh thiệp mời">
      <div className="zalo-save-controls">
        <button ref={backRef} type="button" className="btn btn-ghost" onClick={onClose}>
          <ChevronLeft size={18} /> Quay lại chỉnh thiệp
        </button>
        <h1>Lưu ảnh thiệp mời</h1>
        <p>Trình duyệt này chưa mở được bảng chia sẻ ảnh.</p>
        <p>Để lưu mà không cần nhấn giữ: bấm menu ⋮ hoặc … ở góc trên → <strong>Mở bằng trình duyệt</strong>, rồi bấm <strong>{actionLabel}</strong> lại. Chọn mục lưu ảnh hoặc lưu tệp nếu có.</p>
        <p>Hoặc nhấn giữ vào <strong>ảnh thiệp bên dưới</strong> để tìm mục lưu ảnh.</p>
        {openInBrowser && (
          <>
            <a className="btn btn-primary zalo-open-browser" href={openInBrowser.href}>
              <ExternalLink size={18} /> {openInBrowser.label}
            </a>
            <p>Sau khi mở trình duyệt ngoài, bạn cần nhập lại tên. Nếu nút không mở được, hãy dùng menu như hướng dẫn ở trên.</p>
          </>
        )}
        {canShare && (
          <button type="button" className="btn btn-secondary" onClick={share} disabled={sharing}>
            <Share2 size={18} /> {sharing ? 'Đang chia sẻ...' : 'Mở bảng chia sẻ ảnh'}
          </button>
        )}
        {message && <p role="status">{message}</p>}
      </div>
      {/* A real JPEG image, not the canvas, page screenshot or a download link. */}
      <img className="zalo-save-image" src={invitation.dataUrl}
        width={CANVAS_WIDTH} height={CANVAS_HEIGHT} alt="Thiệp mời ACTA 2026 đã tạo — nhấn giữ để lưu ảnh" />
    </main>
  );
}
