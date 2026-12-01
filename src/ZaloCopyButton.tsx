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
 * Sao chép ảnh trên điện thoại. Trang chỉ biết ảnh đã vào clipboard; dán được hay không
 * còn tùy ứng dụng Zalo và bàn phím, nên luôn chỉ thêm cách gửi khác.
 */
export default function ZaloCopyButton({ payload, disabled }: {
  payload: InvitationPayload;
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
        className="btn btn-secondary"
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
        {status === 'copied' && (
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
