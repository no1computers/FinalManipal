import { useMemo, useState } from 'react';
import { Mail, MessageSquare, Phone, Send, X } from 'lucide-react';
import { COURSES } from '../data/manipalData';
import { submitAdmissionLead } from '../services/leadService';
import {
  COUNSELLOR_PHONE_DISPLAY,
  COUNSELLOR_PHONE_RAW,
  SOURCE_UNIVERSITY_LABEL,
  buildCallAlertWhatsAppUrl,
  buildMailtoUrl,
  buildSmsUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  generateManipalRefId,
} from '../utils/enquiryNotify';

function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 3C8.82 3 3 8.82 3 16c0 2.46.69 4.86 1.99 6.94L3.4 28.6l5.82-1.53A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M12.2 10.7c-.28-.6-.57-.61-.84-.62h-.72c-.25 0-.65.09-.99.46-.34.37-1.3 1.27-1.3 3.1 0 1.83 1.33 3.6 1.52 3.85.19.25 2.57 4.1 6.34 5.58 3.14 1.23 3.78.99 4.46.93.68-.06 2.2-.9 2.51-1.76.31-.87.31-1.61.22-1.77-.09-.15-.34-.24-.72-.43-.37-.19-2.2-1.08-2.54-1.21-.34-.12-.59-.18-.84.19-.25.37-.96 1.21-1.18 1.46-.22.25-.43.28-.8.09-.37-.19-1.57-.58-3-1.85-1.11-.99-1.86-2.21-2.08-2.58-.22-.37-.02-.57.16-.75.17-.17.37-.43.56-.65.19-.22.25-.37.37-.62.12-.25.06-.46-.03-.65-.09-.19-.82-2.02-1.15-2.76Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function FloatingChatWidgets() {
  const [chatOpen, setChatOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState('General Enquiry');
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [messageText, setMessageText] = useState(
    'Hello, I want admission & fee details for Manipal Online University.'
  );
  const [callAlertActive, setCallAlertActive] = useState(false);
  const [leadNotice, setLeadNotice] = useState<string | null>(null);

  const refId = useMemo(() => generateManipalRefId('OMU'), []);

  const payload = {
    refId,
    program: selectedProgram,
    studentName,
    studentPhone,
    message: messageText,
  };

  const maybeLogQuickLead = async () => {
    const trimmedName = studentName.trim();
    const trimmedEmail = studentEmail.trim();
    const digits = studentPhone.replace(/\D/g, '');
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (trimmedName.length < 2 || digits.length < 10 || !emailValid) {
      return;
    }

    const res = await submitAdmissionLead({
      name: trimmedName,
      email: trimmedEmail,
      phone: studentPhone.trim(),
      course: selectedProgram,
      sourceType: window.location.pathname.startsWith('/blogs') ? 'blog' : 'website',
      formName: 'floating_quick_chat',
    });

    if (res.persistedToSupabase) {
      setLeadNotice(`Enquiry saved (Ref ${res.refId}).`);
    } else if (res.error) {
      setLeadNotice(res.error);
    }
  };

  const quickTabWhatsappHref = buildWhatsAppUrl({
    refId,
    program: 'General Enquiry',
    message: 'Hello, I am reaching out from Manipal Online University website for course details.',
  });

  const whatsappHref = buildWhatsAppUrl(payload);
  const smsHref = buildSmsUrl(payload);
  const emailHref = buildMailtoUrl(payload);
  const telHref = buildTelUrl();
  const callAlertWhatsappHref = buildCallAlertWhatsAppUrl(payload);

  return (
    <>
      {/* Right-Edge Circular Call Button + Vertical Green WhatsApp Chat Tab */}
      <a
        href={telHref}
        onClick={() => {
          setCallAlertActive(true);
          setChatOpen(true);
        }}
        aria-label={`Call ${COUNSELLOR_PHONE_DISPLAY}`}
        className="fixed right-1.5 top-[calc(38%-68px)] -translate-y-1/2 z-40 w-9 h-9 rounded-full bg-[#9CA3AF] hover:bg-[#6B7280] text-white shadow-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#11A832]"
      >
        <Phone className="w-4 h-4 fill-white text-white" aria-hidden="true" />
      </a>

      <a
        href={quickTabWhatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat on WhatsApp (${COUNSELLOR_PHONE_DISPLAY})`}
        className="fixed right-0 top-[38%] -translate-y-1/2 z-40 flex flex-col items-center justify-center gap-2 bg-[#11A832] hover:bg-[#0E942B] text-white px-2 py-3 rounded-l-[6px] shadow-[0_4px_14px_rgba(17,168,50,0.32)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#11A832]"
      >
        <span className="[writing-mode:vertical-rl] rotate-180 text-[13px] font-medium tracking-wide leading-none select-none">
          Chat
        </span>
        <WhatsAppIcon className="w-[18px] h-[18px] shrink-0" />
      </a>

      {/* Bottom-Right Quick Connect Popover (WhatsApp / SMS / Email / Call with University Tag) */}
      {chatOpen && (
        <div
          role="dialog"
          aria-label="Connect with Manipal Online University Support"
          className="fixed right-4 bottom-18 z-50 w-[312px] sm:w-[336px] bg-white rounded-2xl border border-neutral-200 shadow-[0_16px_40px_rgba(15,23,42,0.18)] overflow-hidden"
        >
          <div className="bg-[#181818] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold leading-tight">{SOURCE_UNIVERSITY_LABEL}</div>
              <div className="text-[11px] text-neutral-300 mt-0.5 tabular-nums">
                Support: {COUNSELLOR_PHONE_DISPLAY} · Ref: {refId}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Close chat panel"
              className="p-1 rounded-full text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5">
            <div>
              <label htmlFor="quick-chat-program" className="block text-[11px] font-medium text-neutral-600 mb-1">
                Program Interested In
              </label>
              <select
                id="quick-chat-program"
                value={selectedProgram}
                onChange={(e) => setSelectedProgram(e.target.value)}
                className="w-full px-2.5 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              >
                <option value="General Enquiry">General Enquiry (All Programs)</option>
                {COURSES.map((c) => (
                  <option key={c.id} value={`${c.shortTag} — ${c.title} (${c.universityId})`}>
                    {c.shortTag} — {c.title} ({c.universityId})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Your Name"
                placeholder="Your Name"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              />
              <input
                type="tel"
                aria-label="Your Mobile Number"
                placeholder="Your Mobile (10 digits)"
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              />
            </div>

            <input
              type="email"
              aria-label="Your Email Address"
              placeholder="Your Email (optional for callback)"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            />

            <div>
              <label htmlFor="quick-chat-message" className="block text-[11px] font-medium text-neutral-600 mb-1">
                Your Message
              </label>
              <textarea
                id="quick-chat-message"
                rows={2}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Type your course enquiry..."
                className="w-full px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#F26522]"
              />
            </div>

            {leadNotice && (
              <div className="rounded-xl bg-neutral-100 border border-neutral-200 px-2.5 py-1.5 text-[11px] text-neutral-800">
                {leadNotice}
              </div>
            )}

            <div className="rounded-xl bg-orange-50/90 border border-orange-200/80 px-2.5 py-1.5 text-[11px] text-[#B8430D]">
              Auto-tagged as <span className="font-semibold">[{SOURCE_UNIVERSITY_LABEL}]</span> across WhatsApp, SMS &amp; Email.
            </div>

            {callAlertActive && (
              <div className="rounded-xl bg-neutral-900 text-white p-2.5 space-y-2 text-[11px]">
                <div className="leading-snug">
                  Calling <span className="font-semibold tabular-nums">{COUNSELLOR_PHONE_DISPLAY}</span> · Mention Ref{' '}
                  <span className="font-mono font-semibold text-orange-300">{refId}</span> for{' '}
                  {SOURCE_UNIVERSITY_LABEL}.
                </div>
                <a
                  href={callAlertWhatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 w-full py-1.5 px-2.5 rounded-lg bg-[#11A832] hover:bg-[#0E942B] text-white font-semibold transition-colors"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Send Call Alert on WhatsApp</span>
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2 pt-0.5">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={maybeLogQuickLead}
                className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#11A832] hover:bg-[#0E942B] text-white text-xs font-semibold transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>WhatsApp Chat ({COUNSELLOR_PHONE_RAW})</span>
              </a>

              <div className="grid grid-cols-3 gap-1.5">
                <a
                  href={smsHref}
                  onClick={maybeLogQuickLead}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#181818] hover:bg-black text-white text-[11.5px] font-semibold transition-colors"
                >
                  <Send className="w-3 h-3 shrink-0" />
                  <span>SMS</span>
                </a>
                <a
                  href={emailHref}
                  onClick={maybeLogQuickLead}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-900 text-[11.5px] font-semibold transition-colors"
                >
                  <Mail className="w-3 h-3 shrink-0" />
                  <span>Email</span>
                </a>
                <a
                  href={telHref}
                  onClick={() => {
                    maybeLogQuickLead();
                    setCallAlertActive(true);
                  }}
                  className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-[#F26522] hover:bg-[#D95212] text-white text-[11.5px] font-semibold transition-colors"
                >
                  <Phone className="w-3 h-3 shrink-0" />
                  <span>Call</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Circular Black Message/Chat Launcher Icon (matching screenshot) */}
      <button
        type="button"
        onClick={() => setChatOpen((prev) => !prev)}
        aria-label={`Message, Email or Call ${COUNSELLOR_PHONE_DISPLAY}`}
        aria-expanded={chatOpen}
        className="fixed right-4 bottom-4 z-40 w-11 h-11 rounded-full bg-[#1C1C1C] hover:bg-black text-white shadow-[0_6px_18px_rgba(0,0,0,0.28)] flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-900"
      >
        {chatOpen ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <MessageSquare className="w-[19px] h-[19px] fill-white text-white" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
