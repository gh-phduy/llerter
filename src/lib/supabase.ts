import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { formatRecipientLine, type InvitationPayload } from './renderInvitation';

export type InvitationActionType = 'download' | 'copy' | 'batch_zip';

export interface InvitationRecord {
  id: string;
  recipient_honorific: string;
  recipient_name: string;
  recipient_full: string;
  inviter_role: string;
  inviter_name: string;
  action_type: InvitationActionType;
  created_at: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

export async function logInvitation(
  payload: InvitationPayload,
  actionType: InvitationActionType,
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };

  const recipientFull = formatRecipientLine(payload.recipientHonorific, payload.recipientName);
  const { error } = await supabase.from('invitations').insert({
    recipient_honorific: payload.recipientHonorific,
    recipient_name: payload.recipientName.trim(),
    recipient_full: recipientFull,
    inviter_role: payload.inviterRole.trim(),
    inviter_name: payload.inviterName.trim(),
    action_type: actionType,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function logBatchInvitations(
  payloads: InvitationPayload[],
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || payloads.length === 0) {
    return { ok: false, error: 'Chưa cấu hình Supabase.' };
  }

  const rows = payloads.map((p) => ({
    recipient_honorific: p.recipientHonorific,
    recipient_name: p.recipientName.trim(),
    recipient_full: formatRecipientLine(p.recipientHonorific, p.recipientName),
    inviter_role: p.inviterRole.trim(),
    inviter_name: p.inviterName.trim(),
    action_type: 'batch_zip' as const,
  }));

  const { error } = await supabase.from('invitations').insert(rows);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function fetchInvitationHistory(
  limit = 100,
): Promise<{ data: InvitationRecord[]; error?: string }> {
  if (!supabase) {
    return { data: [], error: 'Chưa cấu hình Supabase (.env).' };
  }

  const { data, error } = await supabase
    .from('invitations')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return { data: [], error: error.message };
  }
  return { data: (data as InvitationRecord[]) || [] };
}

export async function deleteInvitationRecord(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Chưa cấu hình Supabase.' };

  const { error } = await supabase.from('invitations').delete().eq('id', id);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export function exportHistoryToCsv(records: InvitationRecord[]): void {
  const headers = ['STT', 'Người nhận', 'Chức danh người mời', 'Người mời', 'Thao tác', 'Thời gian'];
  const rows = records.map((r, i) => [
    String(i + 1),
    r.recipient_full,
    r.inviter_role,
    r.inviter_name || 'Ban phụng sự Liên minh ACTA',
    r.action_type,
    new Date(r.created_at).toLocaleString('vi-VN'),
  ]);

  const escapeCell = (cell: string) => `"${cell.replace(/"/g, '""')}"`;
  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = `Danh-Sach-Thiep-Moi-ACTA-2026.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
