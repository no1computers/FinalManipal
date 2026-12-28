import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  FileText,
  FileUp,
  GraduationCap,
  ShieldCheck,
  Star,
} from 'lucide-react';
import {
  COURSES,
  CourseItem,
  FAQS,
  LEADING_RECRUITERS,
  UNIVERSITIES,
} from '../data/manipalData';
import { SafeImage } from '../components/BrandElements';
import { GlobalAdmissionForm } from '../components/GlobalAdmissionForm';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

interface CourseDetailPageProps {
  courseId: string;
  onNavigate: (path: string) => void;
  onOpenApply: (course: CourseItem) => void;
}

function parseFeeNumeric(feeInr: string): number | null {
  const digits = feeInr.replace(/[^\d]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function formatInr(amount: number): string {
  return `INR ${amount.toLocaleString('en-IN')}`;
}

function getSemesterCount(course: CourseItem): number {
  const lower = course.duration.toLowerCase();
  if (lower.includes('36')) return 6;
  if (lower.includes('24')) return 4;
  if (lower.includes('12')) return 2;
  return 1;
}

export function CourseDetailPage({
  courseId,
  onNavigate,
  onOpenApply,
}: CourseDetailPageProps) {
  const course = useMemo(
    () => COURSES.find((c) => c.id.toLowerCase() === courseId.trim().toLowerCase()) || null,
    [courseId]
  );

  const university = useMemo(
    () => (course ? UNIVERSITIES.find((u) => u.id === course.universityId) || null : null),
    [course]
  );

  const relatedCourses = useMemo(() => {
    if (!course) return [];
    return COURSES.filter((c) => c.id !== course.id)
      .sort((a, b) => {
        const aSameCat = a.category === course.category ? 1 : 0;
        const bSameCat = b.category === course.category ? 1 : 0;
        return bSameCat - aSameCat;
      })
      .slice(0, 3);
  }, [course]);

  const [activeSemIdx, setActiveSemIdx] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQS[0]?.id || '');

  useEffect(() => {
    setActiveSemIdx(0);
  }, [courseId]);

  const rawOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://manipaladmission.online';
  const origin = rawOrigin.toLowerCase().includes('.onrender.com')
    ? 'https://manipaladmission.online'
    : rawOrigin;

  const seoConfig = useMemo(() => {
    if (!course) {
      return {
        title: 'Course Not Found — Online Manipal',
        description: 'Explore UGC-entitled online degrees and certifications from Manipal universities.',
        robots: 'noindex,nofollow',
        ogType: 'website' as const,
      };
    }
    const courseUrl = `${origin}/courses/${course.id}`;
    const lowerDur = course.duration.toLowerCase();
    const monthsMatch = lowerDur.match(/(\d+)\s*month/);
    const yearsMatch = lowerDur.match(/(\d+)\s*year/);
    const isoDuration = monthsMatch
      ? `P${monthsMatch[1]}M`
      : yearsMatch
        ? `P${yearsMatch[1]}Y`
        : undefined;
    const numericFee = parseFeeNumeric(course.feeInr) ?? undefined;
    return {
      title: `${course.shortTag} — ${course.title} (${course.universityId}) | Online Manipal`,
      description: `${course.overview} Duration: ${course.duration}. Fee: ${course.feeInr}. ${course.accreditation}. Apply online now.`,
      canonical: courseUrl,
      robots: 'index,follow',
      ogImage: course.image,
      ogType: 'website' as const,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: `${course.shortTag} — ${course.title}`,
          description: course.overview,
          url: courseUrl,
          provider: {
            '@type': 'EducationalOrganization',
            name: course.universityName,
            sameAs: `${origin}/`,
          },
          educationalCredentialAwarded: course.title,
          ...(isoDuration ? { timeRequired: isoDuration } : {}),
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: 'Online',
            courseWorkload: course.duration,
          },
          offers: {
            '@type': 'Offer',
            category: course.category,
            url: courseUrl,
            availability: 'https://schema.org/InStock',
            priceCurrency: 'INR',
            ...(numericFee ? { price: numericFee } : {}),
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Courses', item: `${origin}/#courses` },
            {
              '@type': 'ListItem',
              position: 3,
              name: `${course.shortTag} (${course.universityId})`,
              item: courseUrl,
            },
          ],
        },
      ],
    };
  }, [course, origin]);

  useDocumentSeo(seoConfig, true);

  if (!course) {
    return (
      <main className="pt-36 pb-24 px-4 text-center max-w-xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#D95212]">
          Program Not Found
        </p>
        <h1 className="mt-2 font-serif font-semibold text-3xl text-neutral-950">
          Course Details Unavailable
        </h1>
        <p className="mt-3 text-sm sm:text-base text-neutral-600">
          The requested Online Manipal program could not be found. Browse all UGC-entitled programs below.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/#courses')}
            className="px-6 py-2.5 bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold rounded-full transition-colors"
          >
            Browse All Courses
          </button>
        </div>
      </main>
    );
  }

  const numericFee = parseFeeNumeric(course.feeInr);
  const semCount = getSemesterCount(course);
  const perSemFee = numericFee && semCount > 1 ? Math.round(numericFee / semCount) : null;

  const focusHeroApplyForm = () => {
    const el = document.getElementById('course-apply-panel');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const input = el.querySelector('input[type="text"]') as HTMLInputElement | null;
      if (input) {
        window.setTimeout(() => input.focus(), 350);
      }
    } else {
      onOpenApply(course);
    }
  };

  return (
    <div className="bg-white text-[#141414]">
      {/* Section 1: Course Split Hero with Embedded Apply Now Form */}
      <section className="bg-architectural-grid pt-[112px] pb-12 sm:pb-16 border-b border-neutral-200/80">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center justify-between gap-3 mb-7 text-xs sm:text-sm text-neutral-600"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-[#D95212] transition-colors"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => onNavigate('/#courses')}
                className="hover:text-[#D95212] transition-colors"
              >
                Courses
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-neutral-900">
                {course.shortTag} ({course.universityId})
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/#courses')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-800 hover:text-[#D95212] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>All Programs</span>
            </button>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left: Program Title, Accreditation, Overview & 4-KPI Bar */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <div className="text-xs sm:text-[13px] font-semibold text-[#D95212] flex flex-wrap items-center gap-2">
                  <span>{course.universityName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-neutral-700 font-medium">{course.accreditation}</span>
                </div>

                <h1 className="mt-2.5 font-serif font-semibold text-[#141414] tracking-tight leading-[1.12] text-[clamp(2rem,3.6vw,3.1rem)]">
                  {course.shortTag} — {course.title}
                </h1>

                <p className="mt-4 text-[15.5px] sm:text-[16.5px] text-neutral-700 leading-relaxed max-w-2xl">
                  {course.overview}
                </p>
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenApply(course)}
                  className="px-7 py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white font-semibold text-sm sm:text-[15px] shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Apply Now
                </button>
                <a
                  href="#course-curriculum"
                  className="px-6 py-3 rounded-full bg-white hover:bg-neutral-50 border border-neutral-300 text-neutral-900 font-semibold text-sm sm:text-[15px] transition-colors whitespace-nowrap"
                >
                  View Syllabus
                </a>
                <a
                  href="#course-fees"
                  className="px-4 py-2 text-sm font-semibold text-neutral-700 hover:text-[#D95212] transition-colors whitespace-nowrap"
                >
                  Fee &amp; EMI Details →
                </a>
              </div>

              {/* 4-Metric KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-2">
                <div className="bg-white border border-neutral-200/90 rounded-2xl p-4">
                  <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#F26522]" aria-hidden="true" />
                    <span>Duration</span>
                  </div>
                  <div className="mt-1.5 font-serif font-semibold text-lg text-[#141414] tabular-nums">
                    {course.duration}
                  </div>
                </div>

                <div className="bg-white border border-neutral-200/90 rounded-2xl p-4">
                  <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#F26522]" aria-hidden="true" />
                    <span>Program Fee</span>
                  </div>
                  <div className="mt-1.5 font-serif font-semibold text-lg text-[#141414] tabular-nums">
                    {course.feeInr}
                  </div>
                </div>

                <div className="bg-white border border-neutral-200/90 rounded-2xl p-4">
                  <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#F26522]" aria-hidden="true" />
                    <span>No-Cost EMI</span>
                  </div>
                  <div className="mt-1.5 font-serif font-semibold text-lg text-[#141414] tabular-nums">
                    {course.emiFrom}
                  </div>
                </div>

                <div className="bg-white border border-neutral-200/90 rounded-2xl p-4">
                  <div className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" aria-hidden="true" />
                    <span>Learner Rating</span>
                  </div>
                  <div className="mt-1.5 font-serif font-semibold text-lg text-[#141414] tabular-nums">
                    {course.rating} / 5.0
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Integrated Official-Style Apply Now Lead Form (saves directly to Supabase leads table) */}
            <div id="course-apply-panel" className="lg:col-span-5">
              <GlobalAdmissionForm
                variant="course-hero"
                sourceType="website"
                formName="course_detail_apply_form"
                sourcePage={`/courses/${course.id}`}
                preselectedCourse={course}
                submitLabel={`Apply Now for ${course.shortTag}`}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Program Overview, Key Highlights, Eligibility & University Standing */}
      <section className="py-12 sm:py-16 bg-white border-b border-neutral-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col">
            <div className="rounded-2xl overflow-hidden border border-neutral-200/90 bg-neutral-100 aspect-[16/10] lg:flex-1">
              <SafeImage
                src={course.image}
                alt={`${course.shortTag} at ${course.universityName}`}
                fallbackTitle={course.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-[#141414]">
                Program Highlights &amp; Eligibility
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                {course.highlightNote}
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {[
                  '100% Online Live & Recorded Weekend Classes',
                  'UGC-Entitled & NAAC Accredited Degree Status',
                  'Complimentary Access to 10,000+ Coursera Courses',
                  '100% Placement Support & 500+ Hiring Partners',
                  'AI-Proctored Flexible Online Examinations',
                  'Merit, Defence & Alumni Scholarships up to 30%',
                ].map((point) => (
                  <div
                    key={point}
                    className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F7F7F8] border border-neutral-200/70 text-sm text-neutral-800"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-5 rounded-2xl bg-[#F7F7F8] border border-neutral-200/80">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D95212]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Eligibility Criteria</span>
                </div>
                <p className="mt-2 text-sm text-neutral-800 leading-relaxed">
                  {course.eligibility}
                </p>
              </div>

              {university && (
                <div className="p-5 rounded-2xl bg-[#F7F7F8] border border-neutral-200/80">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#D95212]">
                    <GraduationCap className="w-4 h-4" aria-hidden="true" />
                    <span>Awarding University</span>
                  </div>
                  <div className="mt-2 text-sm font-semibold text-neutral-900">
                    {university.name}
                  </div>
                  <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                    {university.location} · {university.credential} · {university.rankNote}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Fee Structure, Payment Schedule & Scholarships */}
      <section id="course-fees" className="py-12 sm:py-16 bg-[#F7F7F8] border-b border-neutral-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-[#141414]">
                Fee Structure &amp; Flexible EMI Plans
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-neutral-600">
                Transparent tuition fees with semester-wise payment and zero-cost monthly EMI options.
              </p>
            </div>
            <button
              type="button"
              onClick={focusHeroApplyForm}
              className="px-6 py-2.5 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              Check Scholarship Eligibility
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-neutral-200/90 rounded-2xl p-6">
              <div className="text-xs font-semibold text-neutral-500">Full Program Fee</div>
              <div className="mt-2 font-serif font-semibold text-2xl sm:text-3xl text-[#141414] tabular-nums">
                {course.feeInr}
              </div>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600">
                Inclusive of all digital learning resources, LMS access, and online proctored examination support.
              </p>
            </div>

            <div className="bg-white border border-neutral-200/90 rounded-2xl p-6">
              <div className="text-xs font-semibold text-neutral-500">
                {perSemFee ? `Semester-Wise (${semCount} Semesters)` : 'Flexible Installment'}
              </div>
              <div className="mt-2 font-serif font-semibold text-2xl sm:text-3xl text-[#141414] tabular-nums">
                {perSemFee ? `${formatInr(perSemFee)} / sem` : course.feeInr}
              </div>
              <p className="mt-2 text-xs sm:text-sm text-neutral-600">
                Pay conveniently before each term begins without upfront full-course lump sum commitment.
              </p>
            </div>

            <div className="bg-[#0B1B36] text-white rounded-2xl p-6">
              <div className="text-xs font-semibold text-orange-300">Zero-Cost EMI &amp; Scholarships</div>
              <div className="mt-2 font-serif font-semibold text-2xl sm:text-3xl text-white tabular-nums">
                From {course.emiFrom}
              </div>
              <p className="mt-2 text-xs sm:text-sm text-slate-300">
                Up to 30% tuition scholarships available for merit holders, defence personnel, alumni &amp; women learners.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Interactive Curriculum & Specializations */}
      <section id="course-curriculum" className="py-12 sm:py-16 bg-white border-b border-neutral-200/70">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D95212]">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Detailed Curriculum</span>
            </div>
            <h2 className="mt-1.5 font-serif font-semibold text-2xl sm:text-3xl text-[#141414]">
              Semester-Wise Syllabus &amp; Course Structure
            </h2>

            <div className="mt-5 flex flex-wrap gap-2">
              {course.semesters.map((sem, idx) => (
                <button
                  key={sem.term}
                  type="button"
                  onClick={() => setActiveSemIdx(idx)}
                  className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                    idx === activeSemIdx
                      ? 'bg-[#141414] text-white'
                      : 'bg-[#F6F6F7] text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {sem.term}
                </button>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {course.semesters[activeSemIdx]?.subjects.map((subject) => (
                <div
                  key={subject}
                  className="px-4 py-3.5 bg-[#F7F7F8] border border-neutral-200/80 rounded-xl text-sm font-medium text-neutral-900 flex items-center gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F26522] shrink-0" aria-hidden="true" />
                  <span>{subject}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Specializations & Career Outcomes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-neutral-200/80">
            <div className="bg-[#F7F7F8] border border-neutral-200/80 rounded-2xl p-6">
              <h3 className="font-serif font-semibold text-xl text-[#141414]">
                Available Specializations &amp; Electives
              </h3>
              <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-neutral-800">
                {course.specializations.map((spec) => (
                  <li key={spec} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F26522] shrink-0" aria-hidden="true" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#F7F7F8] border border-neutral-200/80 rounded-2xl p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#D95212]">
                <Briefcase className="w-4 h-4" aria-hidden="true" />
                <span>Career Readiness</span>
              </div>
              <h3 className="mt-1 font-serif font-semibold text-xl text-[#141414]">
                Target Job Roles After Graduation
              </h3>
              <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-neutral-800">
                {course.careerOutcomes.map((role) => (
                  <li key={role} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#141414] shrink-0" aria-hidden="true" />
                    <span>{role}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 pt-3 border-t border-neutral-200/80 text-xs text-neutral-500">
                Hiring partners include: <span className="font-medium text-neutral-800">{LEADING_RECRUITERS.slice(0, 6).join(', ')} &amp; 500+ more</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Sample Degree Certificate & 3-Step Admission */}
      <section className="py-12 sm:py-16 bg-[#F05A1A] text-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex justify-center lg:justify-start">
            <img
              src="/assets/certificate/sample_certificate.webp"
              alt={`Sample ${course.title} degree certificate from ${course.universityName}`}
              width={400}
              height={282}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              className="w-full max-w-[400px] h-auto block shadow-[0_14px_34px_rgba(0,0,0,0.25)]"
            />
          </div>

          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-white">
              Earn Your Official {course.universityId} Degree
            </h2>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl">
              Your online degree from {course.universityName} carries full UGC entitlement and identical recognition to on-campus programs for employment and higher education worldwide.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {[
                { Icon: FileUp, step: '01. Submit Enquiry', text: 'Complete the quick application form with your contact details.' },
                { Icon: FileText, step: '02. Document Check', text: 'Upload academic transcripts and verify eligibility online.' },
                { Icon: CreditCard, step: '03. Fee & Enrollment', text: 'Pay semester fee or choose zero-cost EMI to begin classes.' },
              ].map(({ Icon, step, text }) => (
                <div key={step} className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4">
                  <Icon className="w-5 h-5 text-white mb-2" aria-hidden="true" />
                  <div className="font-semibold text-sm text-white">{step}</div>
                  <p className="mt-1 text-xs text-white/85 leading-relaxed">{text}</p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenApply(course)}
                className="px-8 py-3 rounded-xl bg-white hover:bg-neutral-100 text-[#F05A1A] font-semibold text-sm sm:text-[15px] shadow-sm transition-colors cursor-pointer"
              >
                Apply Now for {course.shortTag}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: FAQs & Related Manipal Programs */}
      <section className="py-12 sm:py-16 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Course FAQs */}
          <div className="max-w-3xl">
            <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-[#141414]">
              Frequently Asked Questions
            </h2>
            <div className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
              {FAQS.slice(0, 5).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#141414] hover:text-[#D95212] transition-colors"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#F26522]' : 'text-neutral-500'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-4 text-sm text-neutral-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Related Programs */}
          {relatedCourses.length > 0 && (
            <div>
              <div className="flex items-center justify-between gap-4 mb-5">
                <h2 className="font-serif font-semibold text-2xl text-[#141414]">
                  Explore Related Manipal Programs
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/#courses')}
                  className="text-sm font-semibold text-[#D95212] hover:underline whitespace-nowrap"
                >
                  View all courses →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {relatedCourses.map((rel) => (
                  <article
                    key={rel.id}
                    onClick={() => onNavigate(`/courses/${rel.id}`)}
                    className="group bg-white border border-neutral-200/90 hover:border-neutral-300 rounded-2xl overflow-hidden flex flex-col justify-between cursor-pointer transition-all shadow-xs hover:shadow-md"
                  >
                    <div className="h-44 bg-neutral-100 overflow-hidden">
                      <SafeImage
                        src={rel.image}
                        alt={rel.title}
                        fallbackTitle={rel.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs font-semibold text-[#D95212]">
                          {rel.universityId} · {rel.duration}
                        </div>
                        <h3 className="mt-1 font-sans font-bold text-lg text-[#141414] group-hover:text-[#F26522] transition-colors">
                          {rel.shortTag} — {rel.title}
                        </h3>
                        <p className="mt-2 text-xs text-neutral-600 tabular-nums">
                          Fee: <strong className="text-neutral-900">{rel.feeInr}</strong> · EMI from {rel.emiFrom}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate(`/courses/${rel.id}`);
                          }}
                          className="flex-1 py-2 px-3 rounded-xl border border-neutral-300 text-xs font-semibold text-neutral-900 hover:bg-neutral-50 inline-flex items-center justify-center gap-1"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenApply(rel);
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#FF661A] hover:bg-[#E5530A] text-white text-xs font-semibold"
                        >
                          Apply Now
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
