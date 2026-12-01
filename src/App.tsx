import { useEffect, useMemo, useRef, useState } from 'react';
import ZaloSaveView, { type PreparedInvitation } from './ZaloSaveView';
import ZaloCopyButton from './ZaloCopyButton';
import ZaloShareButton from './ZaloShareButton';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import {
  buildDownloadFilename,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  formatInviterLines,
  formatRecipientLine,
  isIOSBrowser,
  isMobileBrowser,
  renderInvitationToBlob,
  renderInvitationToCanvas,
  renderInvitationToDataUrl,
  shareOrPrepareMobileSave,
  triggerBlobDownload,
  type InvitationPayload,
} from './lib/renderInvitation';
import { loadInvitationFonts } from './lib/invitationFonts';

const HONORIFIC_OPTIONS = ['Ông', 'Bà', 'Ông/Bà', 'Anh', 'Chị', 'Quý Đối tác', 'Tự do'] as const;
const INVITER_ROLE_OPTIONS = ['lãnh đạo', 'Ban phụng sự', 'Chủ tịch', 'Giám đốc', 'Không kèm chức danh'] as const;

const STORAGE_INVITER_NAME_KEY = 'acta_thiep_moi_inviter_name';
const STORAGE_INVITER_ROLE_KEY = 'acta_thiep_moi_inviter_role';

type Mode = 'single' | 'batch';

interface StatusNotice {
  kind: 'success' | 'error';
  message: string;
}

export default function App() {
  const isZaloTest = window.location.pathname.replace(/\/+$/, '') === '/zalo-test';
  const isHttpDownload = window.location.pathname.replace(/\/+$/, '') === '/zalo-download';
  const isZaloShare = window.location.pathname.replace(/\/+$/, '') === '/zalo-share';
  const [zaloInvitation, setZaloInvitation] = useState<PreparedInvitation | null>(null);
  const [preparedZalo, setPreparedZalo] = useState<{
    payload: InvitationPayload;
    invitation: PreparedInvitation;
  } | null>(null);
  // Batch mode is temporarily unavailable; keep the editor in single mode.
  const [mode] = useState<Mode>('single');

  // Single mode state
  const [recipientHonorific, setRecipientHonorific] = useState<string>('Ông/Bà');
  const [recipientName, setRecipientName] = useState<string>('');

  // Inviter state (persisted locally so leaders don't retype their own name)
  const [inviterRole, setInviterRole] = useState<string>(() => {
    if (typeof window === 'undefined') return 'lãnh đạo';
    return window.localStorage.getItem(STORAGE_INVITER_ROLE_KEY) ?? 'lãnh đạo';
  });
  const [inviterName, setInviterName] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const saved = window.localStorage.getItem(STORAGE_INVITER_NAME_KEY);
    // Không tự mặc định tên cũ khi người dùng chưa nhập
    if (!saved || saved === 'Trần Anh Thư') return '';
    return saved;
  });

  // Batch mode state
  const [batchRaw, setBatchRaw] = useState<string>(
    'Ông Nguyễn Văn Minh\nBà Lê Thị Hồng Nhung\nÔng Phạm Quốc Bảo',
  );
  const [batchPreviewIdx, setBatchPreviewIdx] = useState<number>(0);

  // Canvas & action state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [templateReady, setTemplateReady] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<string>('');
  const [notice, setNotice] = useState<StatusNotice | null>(null);
  const [mobileSaveModal, setMobileSaveModal] = useState<{
    dataUrl: string;
    filename: string;
    blob: Blob;
  } | null>(null);

  const isMobile = useMemo(() => isMobileBrowser(), []);
  const isIOS = useMemo(() => isIOSBrowser(), []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_INVITER_NAME_KEY, inviterName);
  }, [inviterName]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_INVITER_ROLE_KEY, inviterRole);
  }, [inviterRole]);

  const batchNames = useMemo(
    () =>
      batchRaw
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    [batchRaw],
  );

  const safeBatchIdx = batchNames.length > 0 ? Math.min(batchPreviewIdx, batchNames.length - 1) : 0;
  const resolvedInviterRole = inviterRole === 'Không kèm chức danh' ? '' : inviterRole;

  const activePayload: InvitationPayload = useMemo(() => {
    if (mode === 'batch') {
      const currentLine = batchNames[safeBatchIdx] ?? '';
      return {
        recipientHonorific: 'Tự do',
        recipientName: currentLine,
        inviterRole: resolvedInviterRole,
        inviterName,
      };
    }
    return {
      recipientHonorific,
      recipientName,
      inviterRole: resolvedInviterRole,
      inviterName,
    };
  }, [mode, batchNames, safeBatchIdx, recipientHonorific, recipientName, resolvedInviterRole, inviterName]);

  const zaloReady = preparedZalo?.payload === activePayload;

  // Prepare before the click: awaiting canvas rendering in the click handler can
  // expire the user activation required by the native share sheet.
  useEffect(() => {
    if ((!isZaloTest && !isHttpDownload) || mode !== 'single') return;
    let cancelled = false;
    const prepare = async () => {
      try {
        const blob = await renderInvitationToBlob(activePayload, 'image/jpeg', 0.95);
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        if (!cancelled) setPreparedZalo({ payload: activePayload, invitation: {
          blob, dataUrl, filename: buildDownloadFilename(activePayload, 'jpg'),
        } });
      } catch {
        if (!cancelled) setNotice({ kind: 'error', message: 'Không thể chuẩn bị ảnh thiệp. Hãy thử thay đổi tên hoặc tải lại trang.' });
      }
    };
    void prepare();
    return () => { cancelled = true; };
  }, [activePayload, isZaloTest, isHttpDownload, mode]);

  // Live 1:1 canvas rendering whenever inputs change
  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => renderInvitationToCanvas(canvas, activePayload);
    // Route thử chờ đủ chữ tiếng Việt; các route khác giữ nguyên cách vẽ đã phát hành.
    const drawing = isZaloShare
      ? loadInvitationFonts(activePayload).then(() => (cancelled ? undefined : draw()))
      : draw();
    drawing
      .then(() => {
        if (!cancelled) setTemplateReady(true);
      })
      .catch((err) => {
        if (!cancelled) {
          setNotice({
            kind: 'error',
            message: err instanceof Error ? err.message : 'Lỗi khi dựng ảnh thiệp.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activePayload, isZaloShare]);

  const showTempNotice = (kind: StatusNotice['kind'], message: string) => {
    setNotice({ kind, message });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const handleDownloadSingle = async () => {
    setBusy(true);
    try {
      if (isHttpDownload) {
        if (!zaloReady || !preparedZalo) return;
        // Native navigation lets the WebView handle the HTTP attachment response.
        // Do not fetch the response back into a blob URL.
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = '/api/invitation-download';
        form.hidden = true;
        for (const [name, value] of Object.entries({ image: preparedZalo.invitation.dataUrl, filename: preparedZalo.invitation.filename })) {
          const field = document.createElement('input');
          field.type = 'hidden'; field.name = name; field.value = value;
          form.appendChild(field);
        }
        document.body.appendChild(form);
        form.submit();
        form.remove();
        return;
      }
      // Isolated trial: never hand a blob download to the Zalo WebView.
      if (isZaloTest) {
        if (!zaloReady || !preparedZalo) return;
        const { invitation } = preparedZalo;
        const result = await shareOrPrepareMobileSave(
          invitation.blob, invitation.filename, 'Thư mời Đại hội ACTA 2026',
        );
        if (result === 'fallback_modal') setZaloInvitation(invitation);
        if (result === 'shared') showTempNotice('success', 'Đã chuyển ảnh tới mục bạn chọn. Hãy kiểm tra nơi lưu ảnh.');
        return;
      }
      // iPhone/iPad: mở thẳng bảng hệ thống iOS để bấm 1 chạm "Lưu hình ảnh" vào Thư viện ảnh
      if (isIOS) {
        const jpgName = buildDownloadFilename(activePayload, 'jpg');
        const jpgBlob = await renderInvitationToBlob(activePayload, 'image/jpeg', 0.95);
        const result = await shareOrPrepareMobileSave(
          jpgBlob,
          jpgName,
          'Thư mời Đại hội ACTA 2026',
        );
        if (result === 'shared') {
          showTempNotice('success', 'Đã mở menu — chọn "Lưu hình ảnh" để lưu vào Thư viện ảnh!');
          return;
        }
        if (result === 'cancelled') return;

        const dataUrl = await renderInvitationToDataUrl(activePayload, 'image/jpeg', 0.95);
        setMobileSaveModal({ dataUrl, filename: jpgName, blob: jpgBlob });
        return;
      }

      // Android: tải trực tiếp file .jpg về máy -> Android tự động hiển thị ngay trong Thư viện ảnh (Gallery)
      if (isMobile) {
        const jpgName = buildDownloadFilename(activePayload, 'jpg');
        const jpgBlob = await renderInvitationToBlob(activePayload, 'image/jpeg', 0.95);
        triggerBlobDownload(jpgBlob, jpgName);
        showTempNotice('success', 'Đã tải thiệp mời — mở Thư viện ảnh (mục Tải về) để xem!');
        return;
      }

      // Máy tính (PC/Mac): tải ảnh PNG HD gốc
      const filename = buildDownloadFilename(activePayload, 'png');
      const blob = await renderInvitationToBlob(activePayload, 'image/png');
      triggerBlobDownload(blob, filename);
      showTempNotice('success', `Đã tải ảnh: ${filename}`);

    } catch {
      showTempNotice('error', 'Không thể xuất ảnh, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyImage = async () => {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showTempNotice('error', 'Trình duyệt không hỗ trợ copy ảnh trực tiếp — hãy bấm Tải ảnh PNG.');
      return;
    }
    setBusy(true);
    try {
      const blob = await renderInvitationToBlob(activePayload);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showTempNotice('success', 'Đã copy ảnh vào Clipboard — bấm Ctrl+V dán thẳng vào Zalo!');

    } catch {
      showTempNotice('error', 'Không thể copy ảnh (trình duyệt chặn quyền Clipboard) — hãy bấm Tải ảnh PNG.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadBatchImages = async () => {
    if (busy) return;
    if (batchNames.length === 0) {
      showTempNotice('error', 'Vui lòng nhập ít nhất 1 tên người nhận.');
      return;
    }
    setBusy(true);
    setBatchProgress(`0 / ${batchNames.length}`);
    let requested = 0;
    try {
      for (let i = 0; i < batchNames.length; i++) {
        const entryPayload: InvitationPayload = {
          recipientHonorific: 'Tự do',
          recipientName: batchNames[i],
          inviterRole: resolvedInviterRole,
          inviterName,
        };
        const ext = isMobile ? 'jpg' : 'png';
        const blob = await renderInvitationToBlob(entryPayload, isMobile ? 'image/jpeg' : 'image/png');
        const indexPrefix = String(i + 1).padStart(2, '0');
        const baseName = buildDownloadFilename(entryPayload, ext);
        triggerBlobDownload(blob, `${indexPrefix}-${baseName}`);
        requested++;
        setBatchProgress(`${i + 1} / ${batchNames.length}`);
        // Space file requests so the browser download manager can process them.
        if (i < batchNames.length - 1) await new Promise<void>((resolve) => window.setTimeout(resolve, 500));
      }
      showTempNotice('success', `Đã gửi yêu cầu tải ${requested} ảnh thiệp. Kiểm tra mục Tải xuống của trình duyệt.`);

    } catch {
      showTempNotice('error', `Đã gửi yêu cầu tải ${requested}/${batchNames.length} ảnh trước khi gặp lỗi. Kiểm tra mục Tải xuống rồi thử lại.`);
    } finally {
      setBusy(false);
      setBatchProgress('');
    }
  };

  const handleReset = () => {
    setRecipientHonorific('Ông/Bà');
    setRecipientName('');
    setInviterRole('lãnh đạo');
    setInviterName('');
    showTempNotice('success', 'Đã khôi phục về nội dung mặc định.');
  };

  const previewRecipientText = formatRecipientLine(
    activePayload.recipientHonorific,
    activePayload.recipientName,
  );
  const [previewLine1, previewLine2] = formatInviterLines(
    activePayload.inviterRole,
    activePayload.inviterName,
  );

  const downloadButton = (
    <button
      type="button"
      className={`btn ${isZaloShare ? 'btn-secondary' : 'btn-primary'}`}
      onClick={handleDownloadSingle}
      disabled={busy || !templateReady || ((isZaloTest || isHttpDownload) && !zaloReady)}
    >
      <Download size={17} />
      {busy ? (isZaloTest ? 'Đang mở...' : 'Đang xuất ảnh...') : (isZaloTest || isHttpDownload) && !zaloReady ? 'Đang chuẩn bị ảnh...' : 'Tải Thiệp Mời'}
    </button>
  );
  const copyButton = !isMobile && (
    <button
      type="button"
      className={`btn ${isZaloShare ? 'btn-primary' : 'btn-secondary'}`}
      onClick={handleCopyImage}
      disabled={busy || !templateReady}
    >
      <Copy size={16} />
      Sao chép ảnh để gửi Zalo
    </button>
  );

  return (
    <>
    {zaloInvitation && (
      <ZaloSaveView
        invitation={zaloInvitation}
        actionLabel={isZaloShare ? 'Chia sẻ ảnh qua Zalo' : 'Tải Thiệp Mời'}
        openInBrowserPath={isZaloShare ? '/zalo-share/' : undefined}
        onClose={() => setZaloInvitation(null)}
      />
    )}
    <div hidden={Boolean(zaloInvitation)}>
    <div className="app-shell">
      <header className="app-header">
        <h1 className="brand-title">Bộ tạo thiệp mời <span>ACTA</span></h1>


      </header>

      {isZaloTest && (
        <p className="zalo-test-banner" role="status">
          Bản thử lưu ảnh trong Zalo · Bấm Tải Thiệp Mời để mở bảng chia sẻ ảnh nếu trình duyệt hỗ trợ.
        </p>
      )}
      {isHttpDownload && <p className="zalo-test-banner">
        Thử tải trong Zalo · Bấm Tải Thiệp Mời để yêu cầu tải file JPG từ server.
        Ảnh được gửi tới server để trả về file, không lưu trữ lâu dài. Kiểm tra mục Tải xuống sau khi tải.
      </p>}

      {isZaloShare && <p className="zalo-test-banner">
        Bản thử chia sẻ ảnh qua Zalo · {isMobile
          ? 'Bấm Chia sẻ ảnh qua Zalo, chọn Zalo trong bảng chia sẻ rồi chọn người nhận. Hoặc bấm Sao chép ảnh rồi thử dán vào Zalo.'
          : 'Bấm Chia sẻ ảnh qua Zalo để sao chép ảnh và mở Zalo, rồi dán ảnh cho người nhận.'}
      </p>}

      <main className="workspace-grid">
        {/* LEFT: CONTROL STUDIO */}
        <section className="panel-card">
              {mode === 'single' ? (
                <>
                  <div className="section-heading">
                    <h2 className="section-title">
                      <span className="form-step" aria-hidden="true">1</span>
                      Người nhận thiệp
                    </h2>
                  </div>

                  <div className="field-group">
                    <div className="field-label">
                      <span>Danh xưng</span>
                      <span className="field-hint">Chọn nhanh hoặc gõ tự do</span>
                    </div>
                    <div className="pill-row">
                      {HONORIFIC_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`pill-btn ${recipientHonorific === opt ? 'active' : ''}`}
                          aria-pressed={recipientHonorific === opt}
                          onClick={() => setRecipientHonorific(opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <label className="field-label" htmlFor="recipient-name-input">
                      <span>Tên người nhận</span>
                    </label>
                    <input
                      id="recipient-name-input"
                      type="text"
                      className="text-input"
                      placeholder="Ví dụ: Nguyễn Văn An"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="section-heading">
                    <h2 className="section-title">
                      <Users size={16} />
                      Danh sách người nhận
                    </h2>
                    <span className="resolution-tag">{batchNames.length} khách</span>
                  </div>

                  <div className="field-group">
                    <label className="field-label" htmlFor="batch-names-input">
                      <span>Nhập danh sách tên (kèm danh xưng)</span>
                      <span className="field-hint">Mỗi dòng một ảnh thiệp</span>
                    </label>
                    <textarea
                      id="batch-names-input"
                      className="text-area"
                      value={batchRaw}
                      onChange={(e) => {
                        setBatchRaw(e.target.value);
                        setBatchPreviewIdx(0);
                      }}
                      placeholder={'Ông Nguyễn Văn A\nBà Trần Thị B\nAnh Lê Quốc C'}
                    />
                    {batchNames.length > 0 && (
                      <div className="batch-preview-list">
                        {batchNames.map((name, idx) => (
                          <button
                            key={`${name}-${idx}`}
                            type="button"
                            className={`batch-chip ${idx === safeBatchIdx ? 'active' : ''}`}
                            onClick={() => setBatchPreviewIdx(idx)}
                          >
                            {idx + 1}. {name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="divider" />

              <div className="section-heading">
                <h2 className="section-title">
                  <span className="form-step" aria-hidden="true">2</span>
                  Người gửi lời mời
                </h2>
              </div>

              <div className="field-group">
                <div className="field-label">
                  <span>Chức danh người mời</span>
                  <span className="field-hint">Tự lưu cho lần sau</span>
                </div>
                <div className="pill-row">
                  {INVITER_ROLE_OPTIONS.map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`pill-btn ${inviterRole === role ? 'active' : ''}`}
                      aria-pressed={inviterRole === role}
                      onClick={() => setInviterRole(role)}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                <label className="field-label" htmlFor="inviter-name-input">
                  <span>Tên người mời</span>
                </label>
                <input
                  id="inviter-name-input"
                  type="text"
                  className="text-input"
                  placeholder="Nhập tên người mời"
                  value={inviterName}
                  onChange={(e) => setInviterName(e.target.value)}
                  autoComplete="off"
                />
              </div>

              {/* Live text summary */}
              <div className="live-summary">
                <div className="live-summary-label">Lời mời của bạn</div>
                <div className="live-summary-recipient">{previewRecipientText}</div>
                <div className="live-summary-inviter">
                  {previewLine1}
                  <br />
                  {previewLine2}
                </div>
              </div>

              {/* Actions */}
              <div className="actions-stack">
                {mode === 'single' ? (
                  <>
                    {isZaloShare ? (
                      <>
                        {copyButton}
                        <ZaloShareButton
                          payload={activePayload}
                          isMobile={isMobile}
                          disabled={busy || !templateReady}
                          onShareUnavailable={setZaloInvitation}
                        />
                        {isMobile && (
                          <ZaloCopyButton payload={activePayload} disabled={busy || !templateReady} />
                        )}
                        {downloadButton}
                      </>
                    ) : (
                      <>
                        {downloadButton}
                        {copyButton}
                      </>
                    )}
                    <button type="button" className="btn btn-ghost" onClick={handleReset} disabled={busy}>
                      <RotateCcw size={14} />
                      Đặt lại thông tin
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleDownloadBatchImages}
                      disabled={busy || !templateReady || batchNames.length === 0}
                    >
                      <Download size={17} />
                      {busy
                        ? `Đang tải ảnh (${batchProgress})...`
                        : `Tải ${batchNames.length} ảnh thiệp về máy`}
                    </button>
                    <p className="field-hint">Nếu trình duyệt hỏi tải nhiều tệp, chọn Cho phép để nhận đủ ảnh.</p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleDownloadSingle}
                      disabled={busy || !templateReady || batchNames.length === 0}
                    >
                      <Download size={16} />
                      Tải riêng thiệp đang xem
                    </button>
                  </>
                )}
              </div>

          {notice && (
            <div className={`status-banner ${notice.kind}`} role="status">
              <Check size={15} />
              <span>{notice.message}</span>
            </div>
          )}
        </section>

        {/* RIGHT: LIVE WYSIWYG CANVAS PREVIEW */}
        <section className="preview-stage">
          <div className="preview-meta-bar">
            <span className="preview-heading">Thiệp của bạn</span>
            <span className="preview-live"><span aria-hidden="true" />Cập nhật trực tiếp</span>
          </div>

          <div className="canvas-frame">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="invitation-canvas"
            />
            {!templateReady && <div className="canvas-loading">Đang tải phôi thiệp ACTA...</div>}
          </div>

          {mode === 'batch' && batchNames.length > 1 && (
            <div className="batch-nav">
              <button
                type="button"
                className="batch-nav-btn"
                disabled={safeBatchIdx === 0}
                onClick={() => setBatchPreviewIdx((prev) => Math.max(0, prev - 1))}
              >
                <ChevronLeft size={15} />
                Khách trước
              </button>
              <span className="field-hint">
                Đang xem {safeBatchIdx + 1} / {batchNames.length}
              </span>
              <button
                type="button"
                className="batch-nav-btn"
                disabled={safeBatchIdx >= batchNames.length - 1}
                onClick={() => setBatchPreviewIdx((prev) => Math.min(batchNames.length - 1, prev + 1))}
              >
                Khách tiếp
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </section>
      </main>

      {/* MOBILE SAVE-TO-PHOTOS FALLBACK MODAL */}
      {mobileSaveModal && (
        <div
          className="mobile-save-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Lưu thiệp mời vào thư viện ảnh"
          onClick={() => setMobileSaveModal(null)}
        >
          <div className="mobile-save-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-save-header">
              <span className="mobile-save-tip">
                Nhấn giữ vào ảnh bên dưới → chọn <strong>&ldquo;Lưu vào Ảnh&rdquo;</strong>
              </span>
              <button
                type="button"
                className="icon-btn"
                aria-label="Đóng"
                onClick={() => setMobileSaveModal(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mobile-save-img-wrap">
              <img
                src={mobileSaveModal.dataUrl}
                alt="Thư mời Đại hội ACTA 2026"
                className="mobile-save-img"
              />
            </div>
            <div className="mobile-save-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => triggerBlobDownload(mobileSaveModal.blob, mobileSaveModal.filename)}
              >
                <Download size={15} />
                Hoặc tải file ảnh về máy
              </button>
              <p className="mobile-save-subtip">
                Đang mở trong Zalo? Bấm <strong>⋮</strong> góc trên → <strong>Mở bằng trình duyệt</strong> (Chrome/Safari) để tải 1 chạm.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
    </>
  );
}
