import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Mail, MessageCircle, Phone } from 'lucide-react';
import {
  COURSES,
  CourseItem,
  SpecializationItem,
  UNIVERSITIES,
} from '../data/manipalData';
import type { LeadSourceType } from '../types/cms';
import { submitAdmissionLead } from '../services/leadService';
import {
  COUNSELLOR_PHONE_RAW,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppUrl,
} from '../utils/enquiryNotify';

const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', label: 'India (+91)' },
  { code: '+971', flag: '🇦🇪', label: 'UAE (+971)' },
  { code: '+1', flag: '🇺🇸', label: 'USA (+1)' },
  { code: '+44', flag: '🇬🇧', label: 'UK (+44)' },
  { code: '+65', flag: '🇸🇬', label: 'Singapore (+65)' },
];

function getCourseGroupKey(course: CourseItem): string {
  return `${course.shortTag}::${course.title}`;
}

export interface GlobalAdmissionFormProps {
  variant: 'modal' | 'counsellor' | 'inline-blog' | 'cms-apply-card' | 'course-hero';
  sourceType: LeadSourceType;
  formName: string;
  sourcePage?: string;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  preselectedCourse?: CourseItem | null;
  preselectedSpecialization?: SpecializationItem | null;
  cardHeading?: string;
  cardSubtitle?: string;
  submitLabel?: string;
  onSuccessDone?: () => void;
}

export function GlobalAdmissionForm({
  variant,
  sourceType,
  formName,
  sourcePage,
  sourceBlogTitle,
  sourceBlogSlug,
  preselectedCourse = null,
  preselectedSpecialization = null,
  cardHeading,
  cardSubtitle,
  submitLabel,
  onSuccessDone,
}: GlobalAdmissionFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [selectedCourseKey, setSelectedCourseKey] = useState('');
  const [selectedInstitution, setSelectedInstitution] = useState('');
  const [counsellorCourseId, setCounsellorCourseId] = useState(COURSES[0].id);
  const [cmsCardCourseId, setCmsCardCourseId] = useState('');
  const [consentChecked, setConsentChecked] = useState(
    variant === 'counsellor' || variant === 'cms-apply-card'
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedCourseLabel, setSubmittedCourseLabel] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');

  const distinctCourseGroups = Array.from(
    new Map(
      COURSES.map((c) => [
        getCourseGroupKey(c),
        { key: getCourseGroupKey(c), shortTag: c.shortTag, title: c.title },
      ])
    ).values()
  );

  useEffect(() => {
    if (preselectedCourse) {
      setSelectedCourseKey(getCourseGroupKey(preselectedCourse));
      setSelectedInstitution(preselectedCourse.universityId);
      setCounsellorCourseId(preselectedCourse.id);
    } else if (preselectedSpecialization) {
      const linked = COURSES.find((c) => c.id === preselectedSpecialization.linkedCourseId);
      if (linked) {
        setSelectedCourseKey(getCourseGroupKey(linked));
        setSelectedInstitution(linked.universityId);
        setCounsellorCourseId(linked.id);
      }
    } else if (variant === 'modal') {
      setSelectedCourseKey('');
      setSelectedInstitution('');
    }
    setSubmittedRef(null);
    setError('');
    if (variant !== 'counsellor' && variant !== 'cms-apply-card') {
      setConsentChecked(variant === 'course-hero');
    }
  }, [preselectedCourse, preselectedSpecialization, variant]);

  const matchingCoursesForKey = selectedCourseKey
    ? COURSES.filter((c) => getCourseGroupKey(c) === selectedCourseKey)
    : [];

  const availableInstitutions = matchingCoursesForKey.map((c) => ({
    id: c.universityId,
    name: c.universityName,
    course: c,
  }));

  const selectedModalCourse =
    matchingCoursesForKey.find((c) => c.universityId === selectedInstitution) ??
    matchingCoursesForKey[0] ??
    COURSES[0];

  const selectedCounsellorCourse =
    COURSES.find((c) => c.id === counsellorCourseId) ?? COURSES[0];

  const handleCourseChange = (key: string) => {
    setSelectedCourseKey(key);
    if (!key) {
      setSelectedInstitution('');
      return;
    }
    const matches = COURSES.filter((c) => getCourseGroupKey(c) === key);
    if (matches.length === 1) {
      setSelectedInstitution(matches[0].universityId);
    } else if (!matches.some((m) => m.universityId === selectedInstitution)) {
      setSelectedInstitution('');
    }
  };

  const digits = phone.replace(/\D/g, '');
  const isModalOrInlineComplete =
    name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    digits.length >= 10 &&
    Boolean(selectedCourseKey) &&
    Boolean(selectedInstitution) &&
    consentChecked;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (digits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    let chosenCourse = selectedCounsellorCourse;
    if (variant === 'cms-apply-card') {
      const picked = COURSES.find((c) => c.id === cmsCardCourseId);
      if (!picked) {
        setError('Please select a course.');
        return;
      }
      chosenCourse = picked;
    } else if (variant !== 'counsellor') {
      if (!selectedCourseKey) {
        setError('Please select a course.');
        return;
      }
      if (!selectedInstitution) {
        setError('Please select an institution.');
        return;
      }
      if (!consentChecked) {
        setError('Please authorize Online Manipal and its associates to contact you.');
        return;
      }
      chosenCourse = selectedModalCourse;
    }

    setError('');
    setSubmitting(true);

    const formattedPhone =
      variant === 'counsellor' || variant === 'cms-apply-card'
        ? phone.trim()
        : `${countryCode} ${phone.trim()}`;
    const courseLabel = `${chosenCourse.shortTag} — ${chosenCourse.title}`;

    const res = await submitAdmissionLead({
      name: name.trim(),
      email: email.trim(),
      phone: formattedPhone,
      course: courseLabel,
      institution: chosenCourse.universityName,
      sourceType,
      sourcePage,
      sourceBlogTitle,
      sourceBlogSlug,
      formName,
      companyWebsite,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Could not submit your enquiry. Please try again.');
      return;
    }

    setSubmittedCourseLabel(`${chosenCourse.shortTag} (${chosenCourse.universityName})`);
    setSubmittedRef(res.refId);
  };

  const enquiryPayload = {
    refId: submittedRef ?? 'OMU-APP',
    program: submittedCourseLabel || `${selectedCounsellorCourse.shortTag} (${selectedCounsellorCourse.universityId})`,
    studentName: name,
    studentPhone: variant === 'counsellor' ? phone : `${countryCode} ${phone}`,
    studentEmail: email,
    message: sourceBlogTitle
      ? `Admission enquiry submitted from Online Manipal article: "${sourceBlogTitle}".`
      : 'Requested an admission callback from Online Manipal website.',
  };

  if (submittedRef) {
    if (variant === 'modal') {
      return (
        <div className="py-6 text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
          </div>
          <h3 id="apply-modal-title" className="font-serif font-semibold text-2xl text-neutral-950">
            Application Started
          </h3>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            We have reserved your counselling slot for{' '}
            <span className="font-semibold text-neutral-900">{submittedCourseLabel}</span>.
          </p>
          <div className="mt-4 inline-block px-4 py-2 bg-neutral-100 rounded-xl text-xs font-mono font-semibold text-neutral-900 tabular-nums">
            Reference ID: {submittedRef}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <a
              href={buildWhatsAppUrl(enquiryPayload)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#11A832] hover:bg-[#0E942B] text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WhatsApp ({COUNSELLOR_PHONE_RAW})</span>
            </a>
            <a
              href={buildMailtoUrl(enquiryPayload)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-900 text-xs font-semibold transition-colors"
            >
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email Details</span>
            </a>
            <a
              href={buildTelUrl()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold transition-colors"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Call</span>
            </a>
          </div>
          {onSuccessDone && (
            <div className="mt-5">
              <button
                type="button"
                onClick={onSuccessDone}
                className="px-6 py-2.5 bg-neutral-950 text-white text-sm font-semibold rounded-full hover:bg-neutral-800 transition-colors"
              >
                Done
              </button>
            </div>
          )}
        </div>
      );
    }

    if (variant === 'cms-apply-card') {
      return (
        <div className="bg-[#0B1B36] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-lg">
          <div
            aria-hidden="true"
            className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#35203B]/60 pointer-events-none"
          />
          <div className="relative z-10 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white">
              Application Submitted Successfully
            </h3>
            <p className="mt-1.5 text-sm text-slate-300">
              Thank you, {name}. Reference{' '}
              <span className="font-mono font-semibold text-white">{submittedRef}</span> saved for{' '}
              {submittedCourseLabel}.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <a
                href={buildWhatsAppUrl(enquiryPayload)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#11A832] hover:bg-[#0E942B] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>WhatsApp ({COUNSELLOR_PHONE_RAW})</span>
              </a>
              <a
                href={buildTelUrl()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Call Admissions</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setName('');
                setEmail('');
                setPhone('');
                setCmsCardCourseId('');
              }}
              className="mt-4 text-xs text-slate-300 hover:text-white underline"
            >
              Submit another enquiry
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white border border-emerald-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1">
            <h3 className="font-semibold text-base text-neutral-950">
              Counselling Request Confirmed
            </h3>
            <p className="mt-1 text-sm text-neutral-600">
              Thank you, {name}. Reference{' '}
              <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                {submittedRef}
              </span>{' '}
              is tagged for Online Manipal ({submittedCourseLabel}).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={buildWhatsAppUrl(enquiryPayload)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#11A832] hover:bg-[#0E942B] text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Notify on WhatsApp ({COUNSELLOR_PHONE_RAW})</span>
              </a>
              <a
                href={buildMailtoUrl(enquiryPayload)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-900 text-xs font-semibold transition-colors"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Send Email</span>
              </a>
              <a
                href={buildTelUrl()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold transition-colors"
              >
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Call Now</span>
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setName('');
                setEmail('');
                setPhone('');
              }}
              className="mt-4 text-xs font-semibold text-[#D95212] hover:underline"
            >
              Submit another enquiry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'cms-apply-card') {
    const resolvedHeading = cardHeading?.trim() || 'Get Free Counseling';
    const resolvedSubtitle =
      cardSubtitle !== undefined
        ? cardSubtitle
        : 'Fill the form and our team will call you back';

    return (
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-[#0B1B36] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-lg"
      >
        <div
          aria-hidden="true"
          className="absolute -top-14 -right-14 w-48 h-48 rounded-full bg-[#35203B]/60 pointer-events-none"
        />
        <input
          type="text"
          name="company_website"
          value={companyWebsite}
          onChange={(e) => setCompanyWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="sr-only"
        />
        <div className="relative z-10 text-center max-w-xl mx-auto mb-6">
          <h3 className="font-sans text-2xl sm:text-[26px] font-bold text-white tracking-tight">
            {resolvedHeading}
          </h3>
          {resolvedSubtitle && (
            <p className="mt-1.5 text-sm text-slate-300">{resolvedSubtitle}</p>
          )}
        </div>

        <div className="relative z-10 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor={`${formName}-cms-name`} className="sr-only">
                Your Name
              </label>
              <input
                id={`${formName}-cms-name`}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name *"
                className="w-full h-12 px-4 text-sm bg-white text-slate-900 placeholder:text-slate-500 rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
              />
            </div>
            <div>
              <label htmlFor={`${formName}-cms-phone`} className="sr-only">
                Phone Number
              </label>
              <input
                id={`${formName}-cms-phone`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                className="w-full h-12 px-4 text-sm bg-white text-slate-900 placeholder:text-slate-500 rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
              />
            </div>
            <div>
              <label htmlFor={`${formName}-cms-email`} className="sr-only">
                Email Address
              </label>
              <input
                id={`${formName}-cms-email`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                className="w-full h-12 px-4 text-sm bg-white text-slate-900 placeholder:text-slate-500 rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
              />
            </div>
            <div>
              <label htmlFor={`${formName}-cms-course`} className="sr-only">
                Select Course
              </label>
              <select
                id={`${formName}-cms-course`}
                value={cmsCardCourseId}
                onChange={(e) => setCmsCardCourseId(e.target.value)}
                className={`w-full h-12 px-4 text-sm bg-white rounded-lg border border-transparent focus:outline-none focus:ring-2 focus:ring-[#DC2626] ${
                  cmsCardCourseId ? 'text-slate-900' : 'text-slate-600'
                }`}
              >
                <option value="">Select Course *</option>
                {UNIVERSITIES.map((uni) => {
                  const uniCourses = COURSES.filter((c) => c.universityId === uni.id);
                  return (
                    <optgroup key={uni.id} label={`${uni.name} (${uni.id})`}>
                      {uniCourses.map((c) => (
                        <option key={c.id} value={c.id} className="text-slate-900">
                          {c.shortTag} — {c.title} ({uni.id})
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B36] focus-visible:ring-[#DC2626]"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitLabel || 'Apply Now'}</span>
          </button>
        </div>
      </form>
    );
  }

  if (variant === 'counsellor') {
    return (
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 bg-white/95 border border-neutral-200/90 rounded-2xl p-5 sm:p-6 max-w-xl shadow-sm space-y-3"
      >
        <input
          type="text"
          name="company_website"
          value={companyWebsite}
          onChange={(e) => setCompanyWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="sr-only"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="counsellor-name" className="sr-only">
              Full Name
            </label>
            <input
              id="counsellor-name"
              type="text"
              placeholder="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            />
          </div>
          <div>
            <label htmlFor="counsellor-phone" className="sr-only">
              Mobile Number
            </label>
            <input
              id="counsellor-phone"
              type="tel"
              placeholder="10-Digit Mobile Number *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="counsellor-email" className="sr-only">
              Email Address
            </label>
            <input
              id="counsellor-email"
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            />
          </div>
          <div>
            <label htmlFor="counsellor-program" className="sr-only">
              Select Program
            </label>
            <select
              id="counsellor-program"
              value={counsellorCourseId}
              onChange={(e) => setCounsellorCourseId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            >
              {UNIVERSITIES.map((uni) => {
                const uniCourses = COURSES.filter((c) => c.universityId === uni.id);
                return (
                  <optgroup key={uni.id} label={`${uni.name} (${uni.id})`}>
                    {uniCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortTag} — {c.title}
                      </option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#F26522] hover:bg-[#D95212] disabled:opacity-60 rounded-full transition-colors whitespace-nowrap shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F26522]"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{submitLabel || 'Request Callback'}</span>
          </button>
          <span className="text-[11px] text-neutral-500">
            Zero spam · Dedicated university advisor
          </span>
        </div>
      </form>
    );
  }

  if (variant === 'course-hero') {
    const resolvedHeading =
      cardHeading?.trim() ||
      `Apply for ${preselectedCourse ? preselectedCourse.shortTag : 'Online Manipal'}`;
    const resolvedSubtitle =
      cardSubtitle !== undefined
        ? cardSubtitle
        : preselectedCourse
          ? `${preselectedCourse.universityName} (${preselectedCourse.universityId})`
          : 'Get fee breakdown, scholarship check & syllabus brochure';

    return (
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-neutral-200/90 rounded-[22px] p-6 sm:p-7 shadow-[0_12px_36px_rgba(15,23,42,0.08)] space-y-4"
      >
        <input
          type="text"
          name="company_website"
          value={companyWebsite}
          onChange={(e) => setCompanyWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="sr-only"
        />
        <div>
          <h2 className="font-serif font-semibold text-xl sm:text-2xl text-[#141414] leading-snug">
            {resolvedHeading}
          </h2>
          {resolvedSubtitle && (
            <p className="mt-1 text-xs sm:text-[13px] text-neutral-600">{resolvedSubtitle}</p>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor={`${formName}-hero-name`} className="block text-xs font-semibold text-neutral-700 mb-1">
              Full name <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id={`${formName}-hero-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-200 rounded-[10px] text-[#141414] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522]"
            />
          </div>

          <div>
            <label htmlFor={`${formName}-hero-email`} className="block text-xs font-semibold text-neutral-700 mb-1">
              Email address <span className="text-[#E11D48]">*</span>
            </label>
            <input
              id={`${formName}-hero-email`}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-200 rounded-[10px] text-[#141414] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522]"
            />
          </div>

          <div>
            <label htmlFor={`${formName}-hero-phone`} className="block text-xs font-semibold text-neutral-700 mb-1">
              Mobile number <span className="text-[#E11D48]">*</span>
            </label>
            <div className="flex items-stretch border border-neutral-200 rounded-[10px] overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#F26522] focus-within:border-[#F26522]">
              <select
                aria-label="Country dialing code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="bg-[#F6F6F7] border-r border-neutral-200 px-2.5 py-2.5 text-xs font-medium text-[#141414] focus:outline-none cursor-pointer shrink-0"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.code}
                  </option>
                ))}
              </select>
              <input
                id={`${formName}-hero-phone`}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 text-sm bg-white text-[#141414] placeholder:text-neutral-400 focus:outline-none min-w-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${formName}-hero-course`} className="block text-xs font-semibold text-neutral-700 mb-1">
                Course <span className="text-[#E11D48]">*</span>
              </label>
              <select
                id={`${formName}-hero-course`}
                value={selectedCourseKey}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="w-full px-3 py-2.5 text-xs sm:text-sm bg-white border border-neutral-200 rounded-[10px] text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522]"
              >
                <option value="">Select course*</option>
                {distinctCourseGroups.map((group) => (
                  <option key={group.key} value={group.key}>
                    {group.shortTag} — {group.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${formName}-hero-inst`} className="block text-xs font-semibold text-neutral-700 mb-1">
                Institution <span className="text-[#E11D48]">*</span>
              </label>
              <select
                id={`${formName}-hero-inst`}
                value={selectedInstitution}
                disabled={!selectedCourseKey}
                onChange={(e) => setSelectedInstitution(e.target.value)}
                className="w-full px-3 py-2.5 text-xs sm:text-sm bg-white border border-neutral-200 rounded-[10px] text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522] disabled:bg-neutral-100"
              >
                <option value="">Select university*</option>
                {availableInstitutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.id} — {inst.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <label className="flex items-start gap-2 cursor-pointer select-none pt-0.5">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded-[4px] border-2 border-[#0A58CA] text-[#0A58CA] focus:ring-[#0A58CA] shrink-0 cursor-pointer accent-[#0A58CA]"
          />
          <span className="text-[11.5px] text-neutral-600 leading-snug">
            I authorize Online Manipal advisors to contact me with fee, scholarship, and admission updates via email, SMS, WhatsApp, or call.
          </span>
        </label>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 px-5 rounded-xl bg-[#F26522] hover:bg-[#D95212] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F26522]"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>{submitLabel || 'Apply Now'}</span>
        </button>
      </form>
    );
  }

  // Shared Modal & Inline-Blog Form Layout (matches official Online Manipal Application Form)
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <input
        type="text"
        name="company_website"
        value={companyWebsite}
        onChange={(e) => setCompanyWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="sr-only"
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <label htmlFor={`${formName}-name`} className="block text-[14px] font-medium text-[#222222] mb-1.5">
            Full name <span className="text-[#E11D48]">*</span>
          </label>
          <input
            id={`${formName}-name`}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your full name"
            className="w-full px-3.5 py-2.5 text-[14.5px] bg-white border border-neutral-200 rounded-[10px] text-[#141414] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522]"
          />
        </div>

        <div>
          <label htmlFor={`${formName}-email`} className="block text-[14px] font-medium text-[#222222] mb-1.5">
            Email address <span className="text-[#E11D48]">*</span>
          </label>
          <input
            id={`${formName}-email`}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            className="w-full px-3.5 py-2.5 text-[14.5px] bg-white border border-neutral-200 rounded-[10px] text-[#141414] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522]"
          />
        </div>

        <div>
          <label htmlFor={`${formName}-phone`} className="block text-[14px] font-medium text-[#222222] mb-1.5">
            Mobile number <span className="text-[#E11D48]">*</span>
          </label>
          <div className="flex items-stretch border border-neutral-200 rounded-[10px] overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#F26522] focus-within:border-[#F26522]">
            <select
              aria-label="Country dialing code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="bg-[#F6F6F7] border-r border-neutral-200 px-2.5 py-2.5 text-[13.5px] font-medium text-[#141414] focus:outline-none cursor-pointer shrink-0"
            >
              {COUNTRY_CODES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.code}
                </option>
              ))}
            </select>
            <input
              id={`${formName}-phone`}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter your mobile number"
              className="w-full px-3.5 py-2.5 text-[14.5px] bg-white text-[#141414] placeholder:text-neutral-400 focus:outline-none min-w-0"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor={`${formName}-course`} className="block text-[14px] font-medium text-[#222222] mb-1.5">
            Course <span className="text-[#E11D48]">*</span>
          </label>
          <select
            id={`${formName}-course`}
            value={selectedCourseKey}
            onChange={(e) => handleCourseChange(e.target.value)}
            className={`w-full px-3.5 py-2.5 text-[14.5px] bg-white border border-neutral-200 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522] ${
              selectedCourseKey ? 'text-[#141414]' : 'text-neutral-400'
            }`}
          >
            <option value="">Select course*</option>
            {distinctCourseGroups.map((group) => (
              <option key={group.key} value={group.key} className="text-[#141414]">
                {group.shortTag} — {group.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${formName}-institution`} className="block text-[14px] font-medium text-[#222222] mb-1.5">
            Institution <span className="text-[#E11D48]">*</span>
          </label>
          <select
            id={`${formName}-institution`}
            value={selectedInstitution}
            disabled={!selectedCourseKey}
            onChange={(e) => setSelectedInstitution(e.target.value)}
            className={`w-full px-3.5 py-2.5 text-[14.5px] border border-neutral-200 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#F26522] focus:border-[#F26522] transition-colors ${
              !selectedCourseKey
                ? 'bg-[#EBEBED] text-neutral-500 cursor-not-allowed'
                : selectedInstitution
                  ? 'bg-white text-[#141414]'
                  : 'bg-white text-neutral-400'
            }`}
          >
            <option value="">Select institution*</option>
            {availableInstitutions.map((inst) => (
              <option key={inst.id} value={inst.id} className="text-[#141414]">
                {inst.name} ({inst.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="pt-1">
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded-[4px] border-2 border-[#0A58CA] text-[#0A58CA] focus:ring-[#0A58CA] shrink-0 cursor-pointer accent-[#0A58CA]"
          />
          <span className="text-[12.5px] sm:text-[13px] text-[#222222] leading-[1.45]">
            I authorize Online Manipal and its associates to contact me with updates notifications via email, SMS, WhatsApp, and voice call. This consent will override any registration for DNC / NDNC.{' '}
            <span className="text-[#E11D48]">*</span>
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="pt-1">
        <button
          type="submit"
          disabled={submitting}
          className={`inline-flex items-center gap-2 px-9 py-2.5 rounded-full text-[14.5px] font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F26522] ${
            isModalOrInlineComplete
              ? 'bg-[#F26522] hover:bg-[#D95212] shadow-sm cursor-pointer'
              : 'bg-[#F7AA84] hover:bg-[#F29466] cursor-pointer'
          }`}
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>{submitLabel || 'Submit'}</span>
        </button>
      </div>
    </form>
  );
}
