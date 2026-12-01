export const COUNSELLOR_PHONE_RAW = '6388603391';
export const COUNSELLOR_PHONE_INTL = `91${COUNSELLOR_PHONE_RAW}`;
export const COUNSELLOR_PHONE_DISPLAY = '+91 63886 03391';
export const COUNSELLOR_EMAIL = 'khushbooshingh50@gmail.com';
export const SOURCE_UNIVERSITY_LABEL = 'Manipal Online University';

export interface EnquiryPayload {
  refId: string;
  program?: string;
  studentName?: string;
  studentPhone?: string;
  studentEmail?: string;
  message?: string;
}

export function generateManipalRefId(prefix = 'OMU'): string {
  return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
}

function formatDetailsLines(payload: EnquiryPayload): string[] {
  const lines: string[] = [
    `[Source: ${SOURCE_UNIVERSITY_LABEL}]`,
    `Ref ID: ${payload.refId}`,
    `Program: ${payload.program?.trim() || 'General Enquiry'}`,
  ];

  if (payload.studentName?.trim()) {
    lines.push(`Student Name: ${payload.studentName.trim()}`);
  }
  if (payload.studentPhone?.trim()) {
    lines.push(`Student Mobile: ${payload.studentPhone.trim()}`);
  }
  if (payload.studentEmail?.trim()) {
    lines.push(`Student Email: ${payload.studentEmail.trim()}`);
  }

  return lines;
}

export function buildWhatsAppUrl(payload: EnquiryPayload): string {
  const msg =
    payload.message?.trim() ||
    'Hello, I would like information about admissions, fees, and eligibility.';
  const body = [...formatDetailsLines(payload), '---', msg].join('\n');
  return `https://wa.me/${COUNSELLOR_PHONE_INTL}?text=${encodeURIComponent(body)}`;
}

export function buildCallAlertWhatsAppUrl(payload: EnquiryPayload): string {
  const lines = [
    `[INCOMING CALL ALERT - ${SOURCE_UNIVERSITY_LABEL}]`,
    `Ref ID: ${payload.refId}`,
    `Program: ${payload.program?.trim() || 'General Enquiry'}`,
  ];
  if (payload.studentName?.trim()) {
    lines.push(`Caller Name: ${payload.studentName.trim()}`);
  }
  if (payload.studentPhone?.trim()) {
    lines.push(`Caller Number: ${payload.studentPhone.trim()}`);
  }
  lines.push('---', `Student is calling ${COUNSELLOR_PHONE_RAW} from ${SOURCE_UNIVERSITY_LABEL} website.`);
  return `https://wa.me/${COUNSELLOR_PHONE_INTL}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildSmsUrl(payload: EnquiryPayload): string {
  const parts = [
    `[${SOURCE_UNIVERSITY_LABEL}]`,
    `Ref: ${payload.refId}`,
    `Program: ${payload.program?.trim() || 'General Enquiry'}`,
  ];
  if (payload.studentName?.trim()) {
    parts.push(`Name: ${payload.studentName.trim()}`);
  }
  if (payload.studentPhone?.trim()) {
    parts.push(`Mobile: ${payload.studentPhone.trim()}`);
  }
  const msg = payload.message?.trim() || 'Please share course and admission details.';
  parts.push(`Msg: ${msg}`);
  return `sms:+${COUNSELLOR_PHONE_INTL}?body=${encodeURIComponent(parts.join(' | '))}`;
}

export function buildMailtoUrl(payload: EnquiryPayload): string {
  const programLabel = payload.program?.trim() || 'Online Degree Enquiry';
  const subject = `[${SOURCE_UNIVERSITY_LABEL}] ${programLabel} (${payload.refId})`;
  const msg =
    payload.message?.trim() ||
    'Hello, please share fee structure, eligibility, and admission details.';
  const body = [...formatDetailsLines(payload), '---', msg].join('\n');
  return `mailto:${COUNSELLOR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildTelUrl(): string {
  return `tel:+${COUNSELLOR_PHONE_INTL}`;
}
