export interface InvitationPayload {
  /** Danh xưng phía trước tên người nhận (vd: "Ông", "Bà", "Anh", "Chị", "" để tự do) */
  recipientHonorific: string;
  /** Tên người nhận (nếu để trống và không có danh xưng -> mặc định "Ông/Bà") */
  recipientName: string;
  /** Chức danh người mời (mặc định "lãnh đạo") */
  inviterRole: string;
  /** Tên người mời thay vào chỗ "Trần Anh Thư" (nếu bỏ trống -> dùng câu Ban phụng sự) */
  inviterName: string;
}

const TEMPLATE_HEIGHT = 2048;
/** Hàng nền trống giữa khung địa điểm và hình thoi phía trên chữ ký; phôi được nới ra tại đây. */
const HIGHLIGHTS_CUT_Y = 1552;
const HIGHLIGHTS_PANEL = { x: 87, y: 1559, width: 1195, height: 200, radius: 26 } as const;
/** Chiều cao dải + 14px, bằng khoảng cách giữa các khung có sẵn trên phôi. */
const HIGHLIGHTS_EXTRA_HEIGHT = HIGHLIGHTS_PANEL.height + 14;

export const CANVAS_WIDTH = 1368;
export const CANVAS_HEIGHT = TEMPLATE_HEIGHT + HIGHLIGHTS_EXTRA_HEIGHT;
export const TEMPLATE_SRC = '/thiep-moi-template.png?v=2';

interface EventHighlight {
  value: string;
  label: readonly [string, string];
  /** Nét icon Lucide (khung 24×24), cùng kiểu với icon lịch và đồng hồ trên phôi. */
  iconPaths: readonly string[];
}

const EVENT_HIGHLIGHTS: readonly EventHighlight[] = [
  {
    value: '1000+',
    label: ['Lượt giao lưu', 'khách mời'],
    iconPaths: [
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
      'M13 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0Z',
      'M22 21v-2a4 4 0 0 0-3-3.87',
      'M16 3.13a4 4 0 0 1 0 7.75',
    ],
  },
  {
    value: '300',
    label: ['Lãnh đạo cộng đồng', 'được vinh danh'],
    iconPaths: [
      'M6 9H4.5a2.5 2.5 0 0 1 0-5H6',
      'M18 9h1.5a2.5 2.5 0 0 0 0-5H18',
      'M4 22h16',
      'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22',
      'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22',
      'M18 2H6v7a6 6 0 0 0 12 0V2Z',
    ],
  },
  {
    value: '40',
    label: ['Gian hàng', 'giao thương – kết nối'],
    iconPaths: [
      'm2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7',
      'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8',
      'M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4',
      'M2 7h20',
      'M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7',
    ],
  },
];

const SUPPORT_LINE = 'Hỗ trợ qua Zalo: 0912.880.330';

let cachedTemplatePromise: Promise<HTMLImageElement> | null = null;

export function loadTemplateImage(): Promise<HTMLImageElement> {
  if (!cachedTemplatePromise) {
    cachedTemplatePromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => {
        cachedTemplatePromise = null;
        reject(new Error('Không thể tải ảnh phôi thiệp mời chuẩn.'));
      };
      img.src = TEMPLATE_SRC;
    });
  }
  return cachedTemplatePromise;
}

const KNOWN_HONORIFIC_PREFIXES = [
  'Quý Đối tác',
  'Ông/Bà',
  'Ông',
  'Bà',
  'Anh',
  'Chị',
  'Cô',
  'Chú',
] as const;

export function splitRecipientParts(
  honorific: string,
  name: string,
): { honorificLine: string; mainName: string } {
  const cleanName = name.trim();
  const cleanHon = honorific.trim();

  if (!cleanName) {
    return {
      honorificLine: cleanHon && cleanHon !== 'Tự do' ? cleanHon : '',
      mainName: 'Tên Người Nhận',
    };
  }

  // Nếu chọn danh xưng rõ ràng (Ông, Bà, Anh, Chị, Ông/Bà, Quý Đối tác)
  if (cleanHon && cleanHon !== 'Tự do') {
    const lowerName = cleanName.toLowerCase();
    const lowerHon = cleanHon.toLowerCase();
    // Tránh lặp nếu người dùng gõ kèm danh xưng trong ô tên
    const strippedName = lowerName.startsWith(`${lowerHon} `)
      ? cleanName.slice(cleanHon.length).trim()
      : cleanName;
    return {
      honorificLine: cleanHon,
      mainName: strippedName || cleanName,
    };
  }

  // Chế độ "Tự do" hoặc Batch: tự nhận diện danh xưng ở đầu dòng để tách lên hàng nhỏ
  for (const prefix of KNOWN_HONORIFIC_PREFIXES) {
    if (cleanName.toLowerCase().startsWith(`${prefix.toLowerCase()} `)) {
      const rest = cleanName.slice(prefix.length).trim();
      if (rest) {
        return { honorificLine: prefix, mainName: rest };
      }
    }
  }

  return { honorificLine: '', mainName: cleanName };
}

export function formatRecipientLine(honorific: string, name: string): string {
  const { honorificLine, mainName } = splitRecipientParts(honorific, name);
  return honorificLine ? `${honorificLine} ${mainName}` : mainName;
}

export function formatInviterLines(inviterRole: string, inviterName: string): [string, string] {
  const cleanName = inviterName.trim() || 'Tên người mời';
  const cleanRole = inviterRole.trim();

  const prefix = cleanRole ? `${cleanRole} ` : '';
  return [
    `Khách mời đặc biệt của ${prefix}${cleanName}`,
    'và Ban phụng sự Liên minh ACTA đến tham dự chương trình',
  ];
}

function fitTextSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number | string,
  fontFamily: string,
  maxSize: number,
  minSize: number,
  maxWidth: number,
): number {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) {
      break;
    }
    size -= 1;
  }
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  return size;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  letterSpacing: number,
): number {
  const chars = Array.from(text);
  let totalW = 0;
  for (let i = 0; i < chars.length; i++) {
    totalW += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) totalW += letterSpacing;
  }
  let curX = cx - totalW / 2;
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], curX, y);
    curX += ctx.measureText(chars[i]).width + letterSpacing;
  }
  ctx.restore();
  return totalW;
}

/** Nới phôi để có chỗ cho dải điểm nhấn mà không thu nhỏ hay che nội dung có sẵn. */
function drawExtendedTemplate(ctx: CanvasRenderingContext2D, template: HTMLImageElement): void {
  const cut = HIGHLIGHTS_CUT_Y;
  const extra = HIGHLIGHTS_EXTRA_HEIGHT;
  const rest = TEMPLATE_HEIGHT - cut;
  ctx.drawImage(template, 0, 0, CANVAS_WIDTH, cut, 0, 0, CANVAS_WIDTH, cut);
  ctx.drawImage(template, 0, cut, CANVAS_WIDTH, 1, 0, cut, CANVAS_WIDTH, extra);
  ctx.drawImage(template, 0, cut, CANVAS_WIDTH, rest, 0, cut + extra, CANVAS_WIDTH, rest);
}

function drawEventHighlights(ctx: CanvasRenderingContext2D): void {
  const serifFont = `'Lora', Georgia, 'Times New Roman', serif`;
  const { x, y, width, height, radius } = HIGHLIGHTS_PANEL;
  const columnWidth = width / EVENT_HIGHLIGHTS.length;
  const iconSize = 66;
  const iconGap = 18;
  const valueY = y + 60;

  ctx.save();

  // Màu nền, viền và vạch chia lấy theo ba khung ngày, giờ, địa điểm trên phôi.
  const fill = ctx.createLinearGradient(x, y, x + width, y);
  fill.addColorStop(0, '#FDF2DB');
  fill.addColorStop(0.18, '#FEFAF2');
  fill.addColorStop(0.6, '#FEFAF2');
  fill.addColorStop(1, '#FDF0D5');
  const border = ctx.createLinearGradient(x, y, x + width, y);
  border.addColorStop(0, '#DDA646');
  border.addColorStop(0.5, '#E9C673');
  border.addColorStop(1, '#DDA646');

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 231, 155, 0.6)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = border;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Ba cột dùng chung một cỡ nhãn, theo nhãn dài nhất.
  const labelSize = Math.min(
    ...EVENT_HIGHLIGHTS.flatMap(({ label }) => label).map((line) =>
      fitTextSize(ctx, line, 600, serifFont, 33, 24, columnWidth - 64),
    ),
  );

  EVENT_HIGHLIGHTS.forEach(({ value, label, iconPaths }, index) => {
    const columnX = x + columnWidth * index;
    const columnCenter = columnX + columnWidth / 2;

    if (index > 0) {
      const divider = ctx.createLinearGradient(0, y + 34, 0, y + height - 34);
      divider.addColorStop(0, '#E8AD2F');
      divider.addColorStop(0.45, '#FBDB68');
      divider.addColorStop(1, '#CB851C');
      ctx.fillStyle = divider;
      ctx.beginPath();
      ctx.roundRect(columnX - 2, y + 34, 4, height - 68, 2);
      ctx.fill();
    }

    // Icon và con số được căn giữa như một cụm.
    ctx.font = `700 84px ${serifFont}`;
    const valueWidth = ctx.measureText(value).width;
    const groupX = columnCenter - (iconSize + iconGap + valueWidth) / 2;

    ctx.save();
    ctx.translate(groupX, valueY - iconSize / 2);
    ctx.scale(iconSize / 24, iconSize / 24);
    ctx.strokeStyle = '#000E2F';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    iconPaths.forEach((path) => ctx.stroke(new Path2D(path)));
    ctx.restore();

    ctx.fillStyle = '#000E2F';
    ctx.textAlign = 'left';
    // Căn theo chiều cao thật của chữ số để số thẳng hàng với tâm icon.
    ctx.textBaseline = 'alphabetic';
    const digits = ctx.measureText('0');
    const baseline =
      valueY + (digits.actualBoundingBoxAscent - digits.actualBoundingBoxDescent) / 2;
    ctx.fillText(value, groupX + iconSize + iconGap, baseline);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${labelSize}px ${serifFont}`;
    ctx.fillText(label[0], columnCenter, y + 127);
    ctx.fillText(label[1], columnCenter, y + 167);
  });

  ctx.restore();
}

/**
 * Google Fonts tách font theo bộ ký tự. Không truyền chữ thật thì trình duyệt chỉ tải bộ Latin,
 * nên ảnh có thể được vẽ khi các chữ như "ễ", "ươ" còn dùng font thay thế.
 */
async function loadInvitationFonts(payload: InvitationPayload): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const { honorificLine, mainName } = splitRecipientParts(
    payload.recipientHonorific,
    payload.recipientName,
  );
  const bodyText = [...formatInviterLines(payload.inviterRole, payload.inviterName), SUPPORT_LINE];
  await Promise.allSettled([
    document.fonts.load('700 26px "Be Vietnam Pro"', `TRÂN TRỌNG KÍNH MỜI ${honorificLine.toUpperCase()}`),
    document.fonts.load('600 32px "Be Vietnam Pro"', bodyText.join(' ')),
    document.fonts.load('400 96px "Great Vibes"', mainName),
    document.fonts.load('700 84px "Lora"', EVENT_HIGHLIGHTS.map(({ value }) => value).join(' ')),
    document.fonts.load('600 33px "Lora"', EVENT_HIGHLIGHTS.flatMap(({ label }) => label).join(' ')),
  ]);
  await document.fonts.ready;
}

export async function renderInvitationToCanvas(
  canvas: HTMLCanvasElement,
  payload: InvitationPayload,
): Promise<void> {
  await loadInvitationFonts(payload);

  const templateImg = await loadTemplateImage();
  if (canvas.width !== CANVAS_WIDTH) canvas.width = CANVAS_WIDTH;
  if (canvas.height !== CANVAS_HEIGHT) canvas.height = CANVAS_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawExtendedTemplate(ctx, templateImg);

  const cx = CANVAS_WIDTH / 2;
  const sansFont = `'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif`;
  const scriptFont = `'Great Vibes', cursive`;

  // 1. "——— TRÂN TRỌNG KÍNH MỜI ———" (font chữ không chân chuẩn in hoa gọn gàng như mẫu)
  const { honorificLine, mainName } = splitRecipientParts(
    payload.recipientHonorific,
    payload.recipientName,
  );
  const hasHonorific = Boolean(honorificLine);

  const salY = hasHonorific ? 892 : 904;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0B1A3D';
  ctx.font = `700 26px ${sansFont}`;
  const salWidth = drawTrackedText(ctx, 'TRÂN TRỌNG KÍNH MỜI', cx, salY, 4.0);
  ctx.restore();

  const salLineGap = 28;
  const salLineLen = 148;
  const salLeftEnd = cx - salWidth / 2 - salLineGap;
  const salLeftStart = salLeftEnd - salLineLen;
  const salRightStart = cx + salWidth / 2 + salLineGap;
  const salRightEnd = salRightStart + salLineLen;

  const salGradL = ctx.createLinearGradient(salLeftStart, salY, salLeftEnd, salY);
  salGradL.addColorStop(0, 'rgba(217, 155, 38, 0.15)');
  salGradL.addColorStop(1, 'rgba(200, 139, 30, 0.92)');
  ctx.fillStyle = salGradL;
  ctx.fillRect(salLeftStart, salY - 1.3, salLineLen, 2.6);

  const salGradR = ctx.createLinearGradient(salRightStart, salY, salRightEnd, salY);
  salGradR.addColorStop(0, 'rgba(200, 139, 30, 0.92)');
  salGradR.addColorStop(1, 'rgba(217, 155, 38, 0.15)');
  ctx.fillStyle = salGradR;
  ctx.fillRect(salRightStart, salY - 1.3, salLineLen, 2.6);

  // 1b. Danh xưng ngay dưới "TRÂN TRỌNG KÍNH MỜI", đồng nhất cỡ chữ 26px & độ giãn
  if (hasHonorific) {
    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0B1A3D';
    ctx.font = `700 26px ${sansFont}`;
    drawTrackedText(ctx, honorificLine.toUpperCase(), cx, 936, 4.0);
    ctx.restore();
  }

  // 2. Tên người nhận viết tay cách điệu (Great Vibes)
  const recipientSize = fitTextSize(
    ctx,
    mainName,
    400,
    scriptFont,
    hasHonorific ? 90 : 100,
    54,
    1140,
  );

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0B1A3D';
  ctx.font = `400 ${recipientSize}px ${scriptFont}`;
  ctx.fillText(mainName, cx, hasHonorific ? 1006 : 984);
  ctx.restore();

  // 3. Đường kẻ mảnh vàng kèm hình thoi ở giữa (———————— ◆ ————————)
  const diaY = hasHonorific ? 1064 : 1048;
  const diaHalfSpan = 380;
  const diaGap = 22;

  const diaGradL = ctx.createLinearGradient(cx - diaHalfSpan, diaY, cx - diaGap, diaY);
  diaGradL.addColorStop(0, 'rgba(217, 155, 38, 0.08)');
  diaGradL.addColorStop(0.35, 'rgba(217, 155, 38, 0.65)');
  diaGradL.addColorStop(1, 'rgba(217, 155, 38, 0.85)');
  ctx.fillStyle = diaGradL;
  ctx.fillRect(cx - diaHalfSpan, diaY - 1.1, diaHalfSpan - diaGap, 2.2);

  const diaGradR = ctx.createLinearGradient(cx + diaGap, diaY, cx + diaHalfSpan, diaY);
  diaGradR.addColorStop(0, 'rgba(217, 155, 38, 0.85)');
  diaGradR.addColorStop(0.65, 'rgba(217, 155, 38, 0.65)');
  diaGradR.addColorStop(1, 'rgba(217, 155, 38, 0.08)');
  ctx.fillStyle = diaGradR;
  ctx.fillRect(cx + diaGap, diaY - 1.1, diaHalfSpan - diaGap, 2.2);

  ctx.save();
  ctx.fillStyle = '#D99B26';
  ctx.beginPath();
  ctx.moveTo(cx, diaY - 10);
  ctx.lineTo(cx + 10, diaY);
  ctx.lineTo(cx, diaY + 10);
  ctx.lineTo(cx - 10, diaY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Dòng giới thiệu người mời (thay thế tên "Trần Anh Thư")
  const [line1, line2] = formatInviterLines(payload.inviterRole, payload.inviterName);
  const maxSubtitleWidth = 1140;

  const size1 = fitTextSize(ctx, line1, 600, sansFont, 32, 22, maxSubtitleWidth);
  const size2 = fitTextSize(ctx, line2, 600, sansFont, 32, 22, maxSubtitleWidth);
  const unifiedSize = Math.min(size1, size2);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#182848';
  ctx.font = `600 ${unifiedSize}px ${sansFont}`;
  ctx.fillText(line1, cx, hasHonorific ? 1102 : 1090);
  ctx.fillText(line2, cx, hasHonorific ? 1142 : 1134);
  ctx.restore();

  // 5. Ba điểm nhấn của chương trình, ngay dưới khung địa điểm
  drawEventHighlights(ctx);

  // Contact line belongs to the artwork, so preview, individual exports and ZIP match.
  // It sits in the clear band between the stamp and the gold wave, so it covers neither.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 28px ${sansFont}`;
  ctx.fillStyle = '#0B1A3D';
  ctx.fillText(SUPPORT_LINE, cx, CANVAS_HEIGHT - 106);
  ctx.restore();
}

export async function renderInvitationToBlob(
  payload: InvitationPayload,
  mimeType: 'image/png' | 'image/jpeg' = 'image/png',
  quality = 0.95,
): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  await renderInvitationToCanvas(offscreen, payload);
  return new Promise<Blob>((resolve, reject) => {
    offscreen.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Không thể xuất file ảnh.'));
        }
      },
      mimeType,
      quality,
    );
  });
}

export async function renderInvitationToDataUrl(
  payload: InvitationPayload,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.95,
): Promise<string> {
  const offscreen = document.createElement('canvas');
  await renderInvitationToCanvas(offscreen, payload);
  return offscreen.toDataURL(mimeType, quality);
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function buildDownloadFilename(
  payload: InvitationPayload,
  ext: 'png' | 'jpg' = 'png',
): string {
  const recipient = formatRecipientLine(payload.recipientHonorific, payload.recipientName);
  const slug = slugifyVietnamese(recipient) || 'Khach-Moi';
  return `Thiep-Moi-ACTA-2026-${slug}.${ext}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revoking so Chrome/Safari download manager finishes reading large HD PNG/ZIP blobs
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function isIOSBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || isIOSBrowser();
}

export function canNativeShareFile(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare === 'function') {
    try {
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  }
  return false;
}

export type MobileSaveResult = 'shared' | 'cancelled' | 'fallback_modal';

/**
 * Trên điện thoại: ưu tiên mở bảng Chia sẻ gốc của iOS/Android (có nút "Lưu hình ảnh"
 * chạy thẳng vào Thư viện ảnh & gửi thẳng Zalo). Nếu trình duyệt (vd: Zalo/FB in-app)
 * không hỗ trợ Web Share File thì trả về 'fallback_modal' để mở ảnh cho user nhấn giữ lưu.
 */
export async function shareOrPrepareMobileSave(
  blob: Blob,
  filename: string,
  title: string,
): Promise<MobileSaveResult> {
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
  if (canNativeShareFile(file)) {
    try {
      await navigator.share({
        files: [file],
        title,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      return 'fallback_modal';
    }
  }
  return 'fallback_modal';
}
