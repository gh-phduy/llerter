import { useEffect, useRef, useState } from 'react';
import { loadInvitationFonts } from './lib/invitationFonts';
import { renderInvitationToBlob, type InvitationPayload } from './lib/renderInvitation';

const PREPARE_DELAY_MS = 300;
/** Một số trình duyệt không trả kết quả chia sẻ/sao chép; sau thời gian này phải bấm lại được. */
const UNLOCK_DELAY_MS = 5000;

/**
 * Ảnh phải có sẵn trước khi bấm: chờ dựng ảnh trong lúc bấm có thể làm mất quyền
 * mở bảng chia sẻ hoặc ghi clipboard (nhất là trên Safari).
 */
export function usePreparedImageAction<Status extends string>({ payload, mimeType, timeoutStatus, action }: {
  payload: InvitationPayload;
  mimeType: 'image/png' | 'image/jpeg';
  /** Trạng thái hiện khi trình duyệt không trả kết quả; null nếu chỉ cần mở khóa nút. */
  timeoutStatus: Status | null;
  /** Trả về trạng thái cần hiện. Kiểm tra isCurrent trước khi làm thêm việc sau mỗi lần chờ. */
  action: (image: Blob, isCurrent: () => boolean) => Promise<Status | null>;
}) {
  const [prepared, setPrepared] = useState<{ payload: InvitationPayload; blob: Blob } | null>(null);
  const [failedPayload, setFailedPayload] = useState<InvitationPayload | null>(null);
  const [prepareAttempt, setPrepareAttempt] = useState(0);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  // Kết quả về trễ của lần bấm cũ không được ghi đè trạng thái của thiệp hoặc lần bấm mới.
  const actionAttempt = useRef(0);

  useEffect(() => {
    let cancelled = false;
    actionAttempt.current += 1;
    setRunning(false);
    setStatus(null);
    setFailedPayload(null);
    const timer = window.setTimeout(() => {
      loadInvitationFonts(payload)
        .then(() => renderInvitationToBlob(payload, mimeType, 0.95))
        .then((blob) => { if (!cancelled) setPrepared({ payload, blob }); })
        .catch(() => { if (!cancelled) setFailedPayload(payload); });
    }, PREPARE_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [payload, mimeType, prepareAttempt]);

  // Không bao giờ gửi ảnh của nội dung cũ khi người dùng vừa sửa tên.
  const blob = prepared?.payload === payload ? prepared.blob : null;
  const failed = failedPayload === payload;

  const run = async () => {
    if (failed) {
      setPrepareAttempt((current) => current + 1);
      return;
    }
    if (!blob) return;
    actionAttempt.current += 1;
    const attempt = actionAttempt.current;
    const isCurrent = () => actionAttempt.current === attempt;
    setRunning(true);
    setStatus(null);
    const unlockTimer = window.setTimeout(() => {
      if (!isCurrent()) return;
      setRunning(false);
      setStatus(timeoutStatus);
    }, UNLOCK_DELAY_MS);
    try {
      const result = await action(blob, isCurrent);
      if (isCurrent()) setStatus(result);
    } catch {
      if (isCurrent()) setFailedPayload(payload);
    } finally {
      window.clearTimeout(unlockTimer);
      if (isCurrent()) setRunning(false);
    }
  };

  return { ready: blob !== null, failed, running, status, run };
}
