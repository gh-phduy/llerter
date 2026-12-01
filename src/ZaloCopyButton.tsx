import { Copy } from 'lucide-react';
import type { InvitationPayload } from './lib/renderInvitation';
import { usePreparedImageAction } from './usePreparedImageAction';
import './zalo-save.css';

type CopyStatus = 'copied' | 'copy_failed';

async function copyImage(image: Blob): Promise<CopyStatus> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
    return 'copied';
  } catch {
    return 'copy_failed';
  }
}

/**
 * Nút chính: sao chép ảnh để dán vào Zalo. Trang chỉ biết ảnh đã vào clipboard; dán được hay không
 * còn tùy ứng dụng Zalo (và bàn phím trên điện thoại), nên luôn có sẵn cách gửi khác.
 */
export default function ZaloCopyButton({ payload, isMobile, disabled }: {
  payload: InvitationPayload;
  isMobile: boolean;
  disabled: boolean;
}) {
  const { ready, failed, running, status, run } = usePreparedImageAction<CopyStatus>({
    payload,
    mimeType: 'image/png',
    timeoutStatus: 'copy_failed',
    action: copyImage,
  });

  let label = 'Sao chép ảnh để gửi Zalo';
  if (failed) label = 'Chuẩn bị lại ảnh để sao chép';
  else if (!ready) label = 'Đang chuẩn bị ảnh để sao chép...';
  else if (running) label = 'Đang sao chép...';

  return (
    <>
      <button
        type="button"
        className="btn btn-primary"
        onClick={run}
        disabled={disabled || running || (!ready && !failed)}
      >
        <Copy size={16} />
        {label}
      </button>
      <div role="status" className="zalo-share-status">
        {failed && (
          <p className="zalo-share-result">
            Chưa chuẩn bị được ảnh. Hãy bấm «Chuẩn bị lại ảnh để sao chép» để thử lại.
          </p>
        )}
        {status === 'copied' && !isMobile && (
          <div className="zalo-share-result">
            <p><strong>Đã sao chép ảnh.</strong> Trong Zalo, chọn người nhận rồi nhấn Ctrl+V (Mac: ⌘V) và gửi.</p>
          </div>
        )}
        {status === 'copied' && isMobile && (
          <div className="zalo-share-result">
            <p>
              <strong>Đã sao chép ảnh.</strong> Mở Zalo, chọn người nhận, nhấn giữ ô nhập tin nhắn,
              chọn Dán rồi gửi.
            </p>
            <p>Không thấy mục Dán hoặc ảnh không hiện? Hãy quay lại dùng «Chia sẻ ảnh qua Zalo».</p>
          </div>
        )}
        {status === 'copy_failed' && (
          <p className="zalo-share-result">
            Chưa sao chép được ảnh trên trình duyệt này. Hãy dùng «Chia sẻ ảnh qua Zalo», hoặc bấm
            «Tải Thiệp Mời» rồi gửi ảnh trong Zalo.
          </p>
        )}
      </div>
    </>
  );
}
