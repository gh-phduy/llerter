import { formatInviterLines, splitRecipientParts, type InvitationPayload } from './renderInvitation';

/**
 * Google Fonts tách font theo bộ ký tự. Không truyền chữ thật thì trình duyệt chỉ tải bộ Latin,
 * nên ảnh có thể được vẽ khi các chữ như "ễ", "ươ" còn dùng font thay thế.
 * Nếu không tải được font, vẫn tiếp tục vẽ bằng font thay thế như trước.
 */
export async function loadInvitationFonts(payload: InvitationPayload): Promise<void> {
  if (!document.fonts) return;
  const { honorificLine, mainName } = splitRecipientParts(payload.recipientHonorific, payload.recipientName);
  const headingText = `TRÂN TRỌNG KÍNH MỜI ${honorificLine.toUpperCase()}`;
  const bodyText = [
    ...formatInviterLines(payload.inviterRole, payload.inviterName),
    'Hỗ trợ qua Zalo: 0912.880.330',
  ].join(' ');
  await Promise.allSettled([
    document.fonts.load('700 26px "Be Vietnam Pro"', headingText),
    document.fonts.load('600 32px "Be Vietnam Pro"', bodyText),
    document.fonts.load('400 96px "Great Vibes"', mainName),
  ]);
}
