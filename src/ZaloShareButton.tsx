import { useState } from 'react';
import { Share2 } from 'lucide-react';
import type { PreparedInvitation } from './ZaloSaveView';
import {
  buildDownloadFilename,
  shareOrPrepareMobileSave,
  triggerBlobDownload,
  type InvitationPayload,
} from './lib/renderInvitation';
import { usePreparedImageAction } from './usePreparedImageAction';
import './zalo-save.css';

const ZALO_APP_URL = 'zalo://';
const ZALO_WEB_URL = 'https://chat.zalo.me/';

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

  const shareWithSheet = async (image: Blob, isCurrent: () => boolean): Promise<ShareStatus | null> => {
    const filename = buildDownloadFilename(payload, 'jpg');
    const result = await shareOrPrepareMobileSave(image, filename, 'Thư mời Đại hội ACTA 2026');
    if (result !== 'fallback_modal') return result === 'shared' ? 'shared' : 'not_shared';
    if (!isCurrent()) return null;
    const dataUrl = await readAsDataUrl(image);
    if (isCurrent()) onShareUnavailable({ blob: image, dataUrl, filename });
    return null;
  };

  const copyAndOpenZalo = async (image: Blob, isCurrent: () => boolean): Promise<ShareStatus | null> => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
    } catch {
      // Không mở Zalo khi chưa sao chép được, tránh dán nhầm nội dung cũ trong clipboard.
      if (!isCurrent()) return null;
      triggerBlobDownload(image, buildDownloadFilename(payload, 'png'));
      return 'downloaded';
    }
    if (isCurrent()) openZaloApp();
    return 'copied';
  };

  // Clipboard cần PNG; bảng chia sẻ dùng JPEG cho nhẹ.
  const { ready, failed, running, status, run } = usePreparedImageAction<ShareStatus>({
    payload,
    mimeType: useShareSheet ? 'image/jpeg' : 'image/png',
    timeoutStatus: useShareSheet ? 'not_shared' : null,
    action: useShareSheet ? shareWithSheet : copyAndOpenZalo,
  });

  let label = 'Chia sẻ ảnh qua Zalo';
  if (failed) label = 'Chuẩn bị lại ảnh';
  else if (!ready) label = 'Đang chuẩn bị ảnh...';
  else if (running) label = 'Đang mở...';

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
        onClick={run}
        disabled={disabled || running || (!ready && !failed)}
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
