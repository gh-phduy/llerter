import { useEffect, useRef, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { PreparedInvitation } from './ZaloSaveView';
import {
  buildDownloadFilename,
  renderInvitationToBlob,
  shareOrPrepareMobileSave,
  triggerBlobDownload,
  type InvitationPayload,
} from './lib/renderInvitation';
import './zalo-save.css';

const ZALO_APP_URL = 'zalo://';
const ZALO_WEB_URL = 'https://chat.zalo.me/';
const PREPARE_DELAY_MS = 300;
/** Một số trình duyệt không trả kết quả của bảng chia sẻ; sau thời gian này phải bấm lại được. */
const UNLOCK_DELAY_MS = 5000;

type ShareStatus = 'shared' | 'not_shared' | 'copied' | 'downloaded';

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function openZaloApp(): void {
  const link = document.createElement('a');
  link.href = ZALO_APP_URL;
  link.click();
}

/**
 * Android bật "Trang web cho máy tính" (hoặc một số máy tính bảng) tự nhận là Linux.
 * Laptop Linux có màn hình cảm ứng vẫn dùng chuột làm con trỏ chính nên không bị nhận nhầm.
 */
function isAndroidInDesktopMode(): boolean {
  return (
    /Linux/i.test(navigator.userAgent) &&
    navigator.maxTouchPoints > 1 &&
    window.matchMedia('(pointer: coarse)').matches
  );
}

/**
 * Web không thể chọn sẵn Zalo để gửi kèm file ảnh:
 * - Điện thoại, máy tính bảng: mở bảng chia sẻ của hệ thống kèm ảnh, người dùng chọn Zalo.
 *   Không chia sẻ được file thì hiện ảnh để nhấn giữ.
 * - Máy tính: sao chép ảnh rồi gọi mở Zalo, người dùng dán vào cuộc trò chuyện.
 *   Không sao chép được thì tải ảnh về để gửi dạng file.
 */
export default function ZaloShareButton({ payload, isMobile, disabled, onShareUnavailable }: {
  payload: InvitationPayload;
  isMobile: boolean;
  disabled: boolean;
  onShareUnavailable: (invitation: PreparedInvitation) => void;
}) {
  const [useShareSheet] = useState(() => isMobile || isAndroidInDesktopMode());
  const [prepared, setPrepared] = useState<{ payload: InvitationPayload; blob: Blob } | null>(null);
  const [failedPayload, setFailedPayload] = useState<InvitationPayload | null>(null);
  const [prepareAttempt, setPrepareAttempt] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [status, setStatus] = useState<ShareStatus | null>(null);
  // Kết quả về trễ của lần bấm cũ không được ghi đè trạng thái của thiệp hoặc lần bấm mới.
  const shareAttempt = useRef(0);

  // Ảnh phải có sẵn trước khi bấm: chờ dựng ảnh trong lúc bấm có thể làm mất quyền
  // mở bảng chia sẻ hoặc ghi clipboard. Clipboard cần PNG; bảng chia sẻ dùng JPEG cho nhẹ.
  useEffect(() => {
    let cancelled = false;
    shareAttempt.current += 1;
    setSharing(false);
    setStatus(null);
    setFailedPayload(null);
    const timer = window.setTimeout(() => {
      renderInvitationToBlob(payload, useShareSheet ? 'image/jpeg' : 'image/png', 0.95)
        .then((blob) => { if (!cancelled) setPrepared({ payload, blob }); })
        .catch(() => { if (!cancelled) setFailedPayload(payload); });
    }, PREPARE_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [payload, useShareSheet, prepareAttempt]);

  // Không bao giờ gửi ảnh của nội dung cũ khi người dùng vừa sửa tên.
  const blob = prepared?.payload === payload ? prepared.blob : null;
  const failed = failedPayload === payload;

  const shareWithSheet = async (image: Blob, isCurrent: () => boolean) => {
    const filename = buildDownloadFilename(payload, 'jpg');
    const result = await shareOrPrepareMobileSave(image, filename, 'Thư mời Đại hội ACTA 2026');
    if (!isCurrent()) return;
    if (result === 'fallback_modal') {
      const dataUrl = await readAsDataUrl(image);
      if (isCurrent()) onShareUnavailable({ blob: image, dataUrl, filename });
      return;
    }
    setStatus(result === 'shared' ? 'shared' : 'not_shared');
  };

  const copyAndOpenZalo = async (image: Blob, isCurrent: () => boolean) => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
    } catch {
      // Không mở Zalo khi chưa sao chép được, tránh dán nhầm nội dung cũ trong clipboard.
      if (!isCurrent()) return;
      triggerBlobDownload(image, buildDownloadFilename(payload, 'png'));
      setStatus('downloaded');
      return;
    }
    if (!isCurrent()) return;
    setStatus('copied');
    openZaloApp();
  };

  const handleClick = async () => {
    if (failed) {
      setPrepareAttempt((current) => current + 1);
      return;
    }
    if (!blob) return;
    shareAttempt.current += 1;
    const attempt = shareAttempt.current;
    const isCurrent = () => shareAttempt.current === attempt;
    setSharing(true);
    setStatus(null);
    const unlockTimer = window.setTimeout(() => {
      if (!isCurrent()) return;
      setSharing(false);
      if (useShareSheet) setStatus('not_shared');
    }, UNLOCK_DELAY_MS);
    try {
      await (useShareSheet ? shareWithSheet : copyAndOpenZalo)(blob, isCurrent);
    } catch {
      if (isCurrent()) setFailedPayload(payload);
    } finally {
      window.clearTimeout(unlockTimer);
      if (isCurrent()) setSharing(false);
    }
  };

  let label = 'Chia sẻ ảnh qua Zalo';
  if (failed) label = 'Chuẩn bị lại ảnh';
  else if (!blob) label = 'Đang chuẩn bị ảnh...';
  else if (sharing) label = 'Đang mở...';

  const zaloLinks = (
    <p>
      Zalo chưa mở? <a href={ZALO_APP_URL}>Mở ứng dụng Zalo</a> hoặc{' '}
      <a href={ZALO_WEB_URL} target="_blank" rel="noreferrer">dùng Zalo Web</a>
    </p>
  );

  return (
    <>
      <button
        type="button"
        className={`btn ${isMobile ? 'btn-primary' : 'btn-secondary'}`}
        onClick={handleClick}
        disabled={disabled || sharing || (!blob && !failed)}
      >
        <Share2 size={17} />
        {label}
      </button>
      <div role="status" className="zalo-share-status">
        {failed && (
          <p className="zalo-share-result">Chưa chuẩn bị được ảnh. Hãy bấm «Chuẩn bị lại ảnh» để thử lại.</p>
        )}
        {status === 'shared' && (
          <p className="zalo-share-result">
            Đã chuyển ảnh tới ứng dụng bạn chọn. Hãy kiểm tra ảnh đã được gửi trong Zalo.
          </p>
        )}
        {status === 'not_shared' && (
          <p className="zalo-share-result">
            Không thấy Zalo hoặc bảng chia sẻ? Hãy tìm mục Thêm/Khác trong bảng chia sẻ, hoặc bấm
            «Tải Thiệp Mời» để lưu ảnh rồi gửi ảnh đó trong Zalo.
          </p>
        )}
        {status === 'copied' && (
          <div className="zalo-share-result">
            <p><strong>Đã sao chép ảnh.</strong> Trong Zalo, chọn người nhận rồi nhấn Ctrl+V (Mac: ⌘V) và gửi.</p>
            {zaloLinks}
          </div>
        )}
        {status === 'downloaded' && (
          <div className="zalo-share-result">
            <p>
              <strong>Trình duyệt không cho sao chép ảnh nên trang đã chuyển sang tải ảnh.</strong>{' '}
              Trong Zalo, chọn người nhận rồi gửi file ảnh ở mục Tải xuống.
            </p>
            {zaloLinks}
          </div>
        )}
      </div>
    </>
  );
}
