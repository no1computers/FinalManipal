import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Search,
  Star,
  X,
} from 'lucide-react';
import { SafeImage } from './BrandElements';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';
import type { BlogPost, LeadSourceType } from '../types/cms';
import {
  BLOGS,
  BlogArticle,
  COURSES,
  CourseItem,
  ImmersionMoment,
  LEADING_RECRUITERS,
  PLACEMENT_STATS,
  SPECIALIZATIONS,
  SpecializationItem,
} from '../data/manipalData';

/* 1. Application / Counselling Modal */
interface ApplicationModalProps {
  isOpen: boolean;
  preselectedCourse: CourseItem | null;
  preselectedSpecialization: SpecializationItem | null;
  sourceType?: LeadSourceType;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  formName?: string;
  onClose: () => void;
}

export function ApplicationModal({
  isOpen,
  preselectedCourse,
  preselectedSpecialization,
  sourceType = 'website',
  sourceBlogTitle,
  sourceBlogSlug,
  formName = 'apply_now_modal',
  onClose,
}: ApplicationModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
    >
      <div className="bg-white rounded-[20px] max-w-[920px] w-full px-6 py-7 sm:px-12 sm:py-10 shadow-2xl border border-neutral-200/80 relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close application modal"
          className="absolute top-5 right-5 sm:top-6 sm:right-6 p-1.5 rounded-full text-[#141414] hover:bg-neutral-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <h3
          id="apply-modal-title"
          className="font-[Georgia,Cambria,'Times_New_Roman',Times,serif] font-normal text-[26px] sm:text-[34px] text-[#141414] leading-[1.2] tracking-[-0.01em] pr-8"
        >
          Take the Next Step Toward Achieving Your Academic and Career Goals
        </h3>

        {preselectedSpecialization && (
          <p className="mt-2 text-xs font-medium text-[#D95212]">
            Selected Specialization: {preselectedSpecialization.title}
          </p>
        )}

        {sourceBlogTitle && (
          <p className="mt-2 text-xs font-medium text-neutral-500">
            Enquiry from article: <span className="text-neutral-800">{sourceBlogTitle}</span>
          </p>
        )}

        <div className="mt-7">
          <GlobalAdmissionForm
            variant="modal"
            sourceType={sourceType}
            formName={formName}
            sourceBlogTitle={sourceBlogTitle}
            sourceBlogSlug={sourceBlogSlug}
            preselectedCourse={preselectedCourse}
            preselectedSpecialization={preselectedSpecialization}
            onSuccessDone={onClose}
          />
        </div>
      </div>
    </div>
  );
}

/* 2. Course Detail & Syllabus Modal */
interface CourseDetailModalProps {
  course: CourseItem | null;
  onClose: () => void;
  onApply: (course: CourseItem) => void;
}

export function CourseDetailModal({ course, onClose, onApply }: CourseDetailModalProps) {
  const [activeTermIdx, setActiveTermIdx] = useState(0);

  useEffect(() => {
    setActiveTermIdx(0);
  }, [course]);

  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, onClose]);

  if (!course) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
    >
      <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-neutral-200 max-h-[90vh] flex flex-col">
        <div className="p-6 sm:p-8 border-b border-neutral-200 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#D95212]">
              {course.universityName} · {course.accreditation}
            </div>
            <h3 id="course-detail-title" className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 mt-1">
              {course.title}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-neutral-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                {course.duration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                <strong className="text-neutral-950">{course.feeInr}</strong> (EMI from {course.emiFrom})
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                {course.rating}
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close syllabus modal"
            className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">{course.overview}</p>

          <div className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-4 text-sm">
            <div className="font-semibold text-neutral-900">Eligibility Criteria</div>
            <div className="text-neutral-600 mt-1">{course.eligibility}</div>
          </div>

          {/* Interactive Semester Syllabus */}
          <div>
            <div className="font-serif font-semibold text-lg text-neutral-950 mb-3">
              Curriculum &amp; Semester Breakdown
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {course.semesters.map((sem, idx) => (
                <button
                  key={sem.term}
                  type="button"
                  onClick={() => setActiveTermIdx(idx)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    idx === activeTermIdx
                      ? 'bg-neutral-950 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {sem.term}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {course.semesters[activeTermIdx]?.subjects.map((subject) => (
                <div
                  key={subject}
                  className="px-4 py-3 bg-neutral-50 border border-neutral-200/70 rounded-xl text-sm text-neutral-800 flex items-center gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F26522] shrink-0" aria-hidden="true" />
                  <span>{subject}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Specializations & Outcomes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-neutral-100">
            <div>
              <div className="text-xs font-semibold text-neutral-500 mb-2">
                Available Tracks
              </div>
              <div className="text-sm text-neutral-800 leading-relaxed">
                {course.specializations.join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-neutral-500 mb-2">
                Target Career Roles
              </div>
              <div className="text-sm text-neutral-800 leading-relaxed">
                {course.careerOutcomes.join(' · ')}
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 sm:px-8 border-t border-neutral-200 bg-neutral-50 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-neutral-500">
            Scholarships up to 30% &amp; zero-cost EMI available
          </div>
          <button
            type="button"
            onClick={() => onApply(course)}
            className="px-6 py-2.5 bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold rounded-full transition-colors"
          >
            Apply for this Program
          </button>
        </div>
      </div>
    </div>
  );
}

/* 3. Guided 3-Step Course Finder Quiz Modal */
interface CourseFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCourse: (course: CourseItem) => void;
  onApplyCourse: (course: CourseItem) => void;
}

export function CourseFinderModal({
  isOpen,
  onClose,
  onSelectCourse,
  onApplyCourse,
}: CourseFinderModalProps) {
  const [step, setStep] = useState(1);
  const [qualification, setQualification] = useState<'10+2' | 'Graduate' | 'Working'>('Working');
  const [interest, setInterest] = useState<'Business' | 'Tech' | 'Commerce' | 'Arts'>('Business');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getRecommendations = (): CourseItem[] => {
    if (qualification === '10+2') {
      if (interest === 'Tech') return COURSES.filter((c) => c.id === 'bca-muj' || c.id === 'bca-smu');
      if (interest === 'Commerce') return COURSES.filter((c) => c.id === 'bcom-muj' || c.id === 'bcom-smu' || c.id === 'bcom-pro-mahe');
      if (interest === 'Arts') return COURSES.filter((c) => c.id === 'ba-smu');
      return COURSES.filter((c) => c.id === 'bba-muj' || c.id === 'bba-smu' || c.id === 'bba-mahe');
    }
    if (interest === 'Tech') {
      return COURSES.filter(
        (c) =>
          c.id === 'mca-muj' ||
          c.id === 'mca-smu' ||
          c.id === 'msc-ds-mahe' ||
          c.id === 'msc-mahe' ||
          c.id === 'cert-ai-muj'
      );
    }
    if (interest === 'Commerce') {
      return COURSES.filter((c) => c.id === 'mcom-muj' || c.id === 'mcom-smu' || c.id === 'mba-muj');
    }
    if (interest === 'Arts') {
      return COURSES.filter((c) => c.id === 'ma-jmc-muj' || c.id === 'ma-econ-muj' || c.id === 'ma-smu');
    }
    if (qualification === 'Working') {
      return COURSES.filter((c) => c.id === 'mba-mahe' || c.id === 'pgcp-ba-mahe' || c.id === 'mba-muj' || c.id === 'mba-smu');
    }
    return COURSES.filter((c) => c.id === 'mba-muj' || c.id === 'mba-smu' || c.id === 'mba-mahe');
  };

  const recommended = getRecommendations();

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-neutral-200 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close course finder"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="text-xs font-semibold text-[#D95212] tabular-nums">
          Step {step} of 3
        </div>
        <h3 id="quiz-modal-title" className="font-serif font-semibold text-2xl text-neutral-950 mt-1">
          {step === 1 && 'What is your current educational stage?'}
          {step === 2 && 'Which domain matches your career goal?'}
          {step === 3 && 'Recommended Manipal Programs for You'}
        </h3>

        {step === 1 && (
          <div className="mt-5 space-y-3">
            {[
              { id: '10+2', label: 'Completed 10+2 / High School', sub: 'Looking for a UGC-entitled Bachelor’s degree' },
              { id: 'Graduate', label: 'Recent Graduate', sub: 'Seeking a specialized Master’s degree to launch my career' },
              { id: 'Working', label: 'Working Professional', sub: 'Advancing into leadership, analytics, or technology roles' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setQualification(opt.id as '10+2' | 'Graduate' | 'Working');
                  setStep(2);
                }}
                className={`w-full text-left p-4 rounded-2xl border transition-colors ${
                  qualification === opt.id
                    ? 'border-[#F26522] bg-orange-50/60'
                    : 'border-neutral-200 hover:border-neutral-400'
                }`}
              >
                <div className="font-semibold text-sm text-neutral-950">{opt.label}</div>
                <div className="text-xs text-neutral-500 mt-0.5">{opt.sub}</div>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 space-y-3">
            {[
              { id: 'Business', label: 'Management, Strategy & Leadership', sub: 'MBA, BBA, Supply Chain & Healthcare' },
              { id: 'Tech', label: 'Software Engineering, AI & Data Science', sub: 'MCA, MSc Analytics, BCA & GenAI' },
              { id: 'Commerce', label: 'Finance, Accounting & Taxation', sub: 'MCom, BCom & Corporate Finance' },
              { id: 'Arts', label: 'Humanities, Policy & Media', sub: 'BA in Political Science, Sociology & English' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setInterest(opt.id as 'Business' | 'Tech' | 'Commerce' | 'Arts');
                  setStep(3);
                }}
                className="w-full text-left p-4 rounded-2xl border border-neutral-200 hover:border-[#F26522] hover:bg-orange-50/40 transition-colors"
              >
                <div className="font-semibold text-sm text-neutral-950">{opt.label}</div>
                <div className="text-xs text-neutral-500 mt-0.5">{opt.sub}</div>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setStep(1)}
              className="mt-2 text-xs font-semibold text-neutral-600 hover:text-neutral-950"
            >
              ← Back to previous step
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="mt-5 space-y-4">
            {recommended.map((course) => (
              <div
                key={course.id}
                className="border border-neutral-200 rounded-2xl p-4 bg-neutral-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-semibold text-[#D95212]">
                    {course.universityName} · {course.duration}
                  </div>
                  <div className="font-serif font-semibold text-lg text-neutral-950 mt-0.5">
                    {course.title}
                  </div>
                  <div className="text-xs text-neutral-600 mt-1 tabular-nums">
                    {course.feeInr} · EMI from {course.emiFrom}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectCourse(course);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold bg-white border border-neutral-300 rounded-lg hover:bg-neutral-100 whitespace-nowrap"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onApplyCourse(course);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#F26522] hover:bg-[#D95212] rounded-lg"
                  >
                    Apply
                  </button>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-neutral-600 hover:text-neutral-950"
            >
              Restart Course Finder
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* 4. Instant Search Modal */
interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCourse: (course: CourseItem) => void;
  onSelectSpecialization: (spec: SpecializationItem) => void;
  onSelectBlog: (slug: string) => void;
  liveBlogs?: BlogPost[];
  blogsLoaded?: boolean;
}

export function SearchModal({
  isOpen,
  onClose,
  onSelectCourse,
  onSelectSpecialization,
  onSelectBlog,
  liveBlogs,
  blogsLoaded,
}: SearchModalProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const matchedCourses = COURSES.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.shortTag.toLowerCase().includes(q) ||
      c.universityName.toLowerCase().includes(q)
  ).slice(0, 4);

  const matchedSpecs = SPECIALIZATIONS.filter(
    (s) => !q || s.title.toLowerCase().includes(q) || s.summary.toLowerCase().includes(q)
  ).slice(0, 4);

  const searchableBlogs = blogsLoaded
    ? (liveBlogs || []).map((b) => ({ id: b.id, slug: b.slug, title: b.title, category: b.categoryName }))
    : liveBlogs && liveBlogs.length > 0
      ? liveBlogs.map((b) => ({ id: b.id, slug: b.slug, title: b.title, category: b.categoryName }))
      : BLOGS.map((b) => ({ id: b.id, slug: b.id, title: b.title, category: b.category }));

  const matchedBlogs = searchableBlogs
    .filter((b) => !q || b.title.toLowerCase().includes(q) || b.category.toLowerCase().includes(q))
    .slice(0, 3);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Search Online Manipal programs"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-neutral-200 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-neutral-200 flex items-center gap-3">
          <Search className="w-5 h-5 text-neutral-400 shrink-0" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search MBA, MCA, Data Science, MAHE, Jaipur, or articles..."
            className="w-full text-sm sm:text-base text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-6">
          {matchedCourses.length === 0 && matchedSpecs.length === 0 && matchedBlogs.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500">
              No matching programs or articles found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <>
              {matchedCourses.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-neutral-500 mb-2">
                    Degrees &amp; Certifications
                  </div>
                  <div className="space-y-1.5">
                    {matchedCourses.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectCourse(c);
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl hover:bg-orange-50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div>
                          <div className="text-sm font-semibold text-neutral-950">
                            {c.shortTag} — {c.title}
                          </div>
                          <div className="text-xs text-neutral-500">
                            {c.universityName} · {c.feeInr}
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedSpecs.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-neutral-500 mb-2">
                    Specializations
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matchedSpecs.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectSpecialization(s);
                        }}
                        className="text-left px-3.5 py-2.5 rounded-xl border border-neutral-200 hover:border-[#F26522] text-sm font-medium text-neutral-900 transition-colors"
                      >
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedBlogs.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-neutral-500 mb-2">Articles</div>
                  <div className="space-y-1.5">
                    {matchedBlogs.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectBlog(b.slug);
                        }}
                        className="w-full text-left px-3.5 py-2 rounded-xl hover:bg-neutral-50 text-sm text-neutral-800"
                      >
                        {b.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* 5. Blog Article Reader Modal */
export function BlogReaderModal({
  blog,
  onClose,
}: {
  blog: BlogArticle | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!blog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [blog, onClose]);

  if (!blog) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blog-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 max-h-[90vh] flex flex-col">
        <div className="relative h-52 sm:h-60 bg-neutral-100 shrink-0">
          <SafeImage
            src={blog.image}
            alt={blog.title}
            fallbackTitle={blog.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-neutral-900 flex items-center justify-center shadow"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-4">
          <div className="text-xs font-medium text-neutral-500 flex items-center gap-2 flex-wrap">
            <span className="text-[#D95212] font-semibold">{blog.category}</span>
            <span aria-hidden="true">·</span>
            <span>{blog.date}</span>
            <span aria-hidden="true">·</span>
            <span>{blog.readTime}</span>
            <span aria-hidden="true">·</span>
            <span>By {blog.author}</span>
          </div>

          <h3 id="blog-modal-title" className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 leading-snug">
            {blog.title}
          </h3>

          <div className="space-y-4 text-sm sm:text-base text-neutral-700 leading-relaxed pt-2">
            {blog.paragraphs.map((p, idx) => (
              <p key={`${idx}-${p.slice(0, 24)}`}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 6. Immersion Moment Lightbox Modal */
export function ImmersionModal({
  moment,
  onClose,
}: {
  moment: ImmersionMoment | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!moment) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moment, onClose]);

  if (!moment) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="immersion-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-neutral-200">
        <div className="relative aspect-[16/10] bg-neutral-100">
          <SafeImage
            src={moment.image}
            alt={moment.title}
            fallbackTitle={moment.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close immersion preview"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-neutral-900 flex items-center justify-center shadow"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D95212]">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{moment.city}</span>
            <span aria-hidden="true">·</span>
            <span>{moment.date}</span>
          </div>
          <h3 id="immersion-modal-title" className="font-serif font-semibold text-2xl text-neutral-950 mt-1">
            {moment.title}
          </h3>
          <p className="mt-2.5 text-sm text-neutral-600 leading-relaxed">{moment.caption}</p>
        </div>
      </div>
    </div>
  );
}

/* 7. Placement Services Modal */
export function PlacementModal({
  isOpen,
  onClose,
  onApplyClick,
}: {
  isOpen: boolean;
  onClose: () => void;
  onApplyClick: () => void;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="placement-modal-title"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-neutral-200 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close placement modal"
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D95212]">
          <Briefcase className="w-4 h-4" aria-hidden="true" />
          <span>Online Manipal Career Services</span>
        </div>
        <h3 id="placement-modal-title" className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 mt-1">
          100% Placement Assistance Framework
        </h3>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-neutral-50 border border-neutral-200/80 rounded-2xl p-4">
          {PLACEMENT_STATS.map((s) => (
            <div key={s.label}>
              <div className="font-serif font-semibold text-xl text-neutral-950 tabular-nums">
                {s.value}
              </div>
              <div className="text-xs text-neutral-600 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          {[
            'ATS-Optimized Resume & LinkedIn Profile Clinics',
            'Domain-Specific Mock Interviews with Industry Mentors',
            'Quarterly Virtual Job Fairs & Direct Recruiter Referrals',
            'Aptitude, Case-Study & Technical Assessment Bootcamps',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 text-sm text-neutral-800">
              <Award className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-neutral-200">
          <div className="text-xs font-semibold text-neutral-500 mb-2">
            Hiring Partner Network
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-semibold text-neutral-800">
            {LEADING_RECRUITERS.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              onApplyClick();
            }}
            className="px-6 py-2.5 bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold rounded-full transition-colors"
          >
            Connect with Career Advisor
          </button>
        </div>
      </div>
    </div>
  );
}
