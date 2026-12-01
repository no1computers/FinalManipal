import { Calendar, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SafeImage } from './BrandElements';
import { CourseItem, DegreeCategory, UniversityId, UNIVERSITIES } from '../data/manipalData';
import { useCarouselScroll } from '../hooks/useCarouselScroll';

export type CourseFilterTab = 'All Programs' | DegreeCategory;

interface CoursesSectionProps {
  courses: CourseItem[];
  activeCategory: CourseFilterTab;
  activeUniversity: UniversityId | 'ALL';
  onCategoryChange: (cat: CourseFilterTab) => void;
  onClearUniversity: () => void;
  onSelectCourse: (course: CourseItem) => void;
  onApplyCourse?: (course: CourseItem) => void;
}

const FILTER_TABS: CourseFilterTab[] = ['All Programs', 'Bachelors', 'Masters', 'Certifications'];

function formatDurationLabel(duration: string): string {
  const lower = duration.toLowerCase();
  if (lower.includes('36')) return '3 Years';
  if (lower.includes('24')) return '2 Years';
  if (lower.includes('12')) return '1 Year';
  if (lower.includes('6')) return '6 Months';
  return duration;
}

function getApprovedSummary(universityId: UniversityId): string {
  if (universityId === 'MAHE') return 'UGC, NIRF, NAAC A++';
  if (universityId === 'MUJ') return 'UGC, NIRF, AICTE';
  return 'UGC, NAAC A+, AICTE';
}

export function CoursesSection({
  courses,
  activeCategory,
  activeUniversity,
  onCategoryChange,
  onClearUniversity,
  onSelectCourse,
  onApplyCourse,
}: CoursesSectionProps) {
  const {
    scrollRef: scrollContainerRef,
    canScrollLeft,
    canScrollRight,
    scrollByAmount,
  } = useCarouselScroll(`${activeCategory}-${activeUniversity}-${courses.length}`);

  const filteredCourses = courses.filter((course) => {
    const matchesCategory =
      activeUniversity !== 'ALL' || activeCategory === 'All Programs'
        ? true
        : course.category === activeCategory;
    const matchesUniversity =
      activeUniversity === 'ALL' || course.universityId === activeUniversity;
    return matchesCategory && matchesUniversity;
  });

  const activeUniversityObj =
    activeUniversity !== 'ALL' ? UNIVERSITIES.find((u) => u.id === activeUniversity) : null;

  const scrollByCards = (direction: 'left' | 'right') => {
    scrollByAmount(direction, 410);
  };

  return (
    <section id="courses" className="pt-10 pb-14 sm:pt-12 sm:pb-16 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Segmented Filter Pills + Heading (matching reference screenshot) */}
        <div className="mb-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Course category filter"
              className="inline-flex flex-wrap items-center gap-1 bg-[#F7F7F8] p-1 rounded-xl border border-neutral-200/70"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeCategory === tab && activeUniversity === 'ALL';
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      if (activeUniversity !== 'ALL') onClearUniversity();
                      onCategoryChange(tab);
                    }}
                    className={`px-4 sm:px-5 py-2 text-[13.5px] sm:text-[14px] rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
                      isActive
                        ? 'bg-white text-[#111827] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.08)] border border-neutral-200/70'
                        : 'bg-transparent text-[#262626] hover:text-[#111827] font-medium border border-transparent'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {activeUniversityObj && (
              <button
                type="button"
                onClick={onClearUniversity}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-neutral-800 bg-orange-50 border border-orange-200 rounded-full hover:bg-orange-100 transition-colors"
              >
                <span>Filtered: {activeUniversityObj.name}</span>
                <X className="w-3.5 h-3.5 text-[#D95212]" aria-hidden="true" />
              </button>
            )}
          </div>

          <h2 className="mt-4 font-sans font-bold text-[28px] sm:text-[34px] text-[#111827] tracking-tight leading-tight">
            Top Online UG &amp; PG Programs
          </h2>
        </div>

        {/* 3-Card Carousel Container with Left/Right Circular Overlay Arrows */}
        <div className="relative">
          <button
            type="button"
            disabled={!canScrollLeft}
            onClick={() => scrollByCards('left')}
            aria-label="Scroll courses left"
            className={`hidden sm:flex absolute left-2 lg:-left-3 top-[210px] -translate-y-1/2 z-20 w-10 h-10 rounded-full border items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
              canScrollLeft
                ? 'bg-white/95 border-neutral-300 text-[#111827] hover:bg-white hover:border-neutral-400 shadow-md active:scale-95'
                : 'bg-white/70 border-neutral-200/70 text-neutral-300 shadow-xs cursor-default'
            }`}
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!canScrollRight}
            onClick={() => scrollByCards('right')}
            aria-label="Scroll courses right"
            className={`hidden sm:flex absolute right-2 lg:-right-3 top-[210px] -translate-y-1/2 z-20 w-10 h-10 rounded-full border items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
              canScrollRight
                ? 'bg-white/95 border-neutral-300 text-[#111827] hover:bg-white hover:border-neutral-400 shadow-md active:scale-95'
                : 'bg-white/70 border-neutral-200/70 text-neutral-300 shadow-xs cursor-default'
            }`}
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>

          <div
            ref={scrollContainerRef}
            className="flex gap-6 overflow-x-auto no-scrollbar pb-4 pt-1 snap-x snap-mandatory"
          >
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                onClick={() => onSelectCourse(course)}
                className="group relative snap-start shrink-0 w-[290px] sm:w-[340px] lg:w-[calc((100%-48px)/3)] bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-[16px] overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-150 shadow-[0_4px_20px_rgba(15,23,42,0.06)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
              >
                {/* Existing Official Program Image (kept untouched per user instruction) */}
                <div className="h-[208px] sm:h-[220px] w-full overflow-hidden bg-neutral-100">
                  <SafeImage
                    src={course.image}
                    alt={course.title}
                    fallbackTitle={course.title}
                    className={`w-full h-full object-cover ${
                      course.id === 'mca-mahe' ? 'object-[50%_8%]' : 'object-center'
                    } group-hover:scale-[1.03] transition-transform duration-200`}
                  />
                </div>

                {/* Clean Card Body matching Reference Screenshot */}
                <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <h3
                      title={`${course.title} (${course.universityName})`}
                      className="font-sans font-bold text-[19px] sm:text-[20px] text-[#111827] group-hover:text-[#FF661A] transition-colors leading-snug truncate"
                    >
                      {course.title} ({course.universityId})
                    </h3>

                    <div className="mt-4 space-y-2.5 text-[14px]">
                      <div className="flex items-center gap-2 text-[#4B5563]">
                        <Calendar className="w-4 h-4 text-[#1F2937] shrink-0" aria-hidden="true" />
                        <span>
                          <strong className="font-semibold text-[#111827]">Duration:</strong>{' '}
                          {formatDurationLabel(course.duration)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[#4B5563] tabular-nums">
                        <span
                          className="w-4 text-center font-semibold text-[#1F2937] shrink-0"
                          aria-hidden="true"
                        >
                          ₹
                        </span>
                        <span>
                          <strong className="font-semibold text-[#111827]">Fee:</strong>{' '}
                          {course.feeInr}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[#4B5563]">
                        <CheckCircle2
                          className="w-4 h-4 text-[#1F2937] shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold text-[#111827]">Approved:</strong>{' '}
                          {getApprovedSummary(course.universityId)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onApplyCourse) {
                        onApplyCourse(course);
                      } else {
                        onSelectCourse(course);
                      }
                    }}
                    className="mt-6 w-full py-3 px-4 rounded-xl bg-[#FF661A] hover:bg-[#E5530A] text-white font-semibold text-[15px] text-center transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#FF661A]"
                  >
                    Apply Now
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Mobile Arrow Controls */}
          <div className="mt-3 flex sm:hidden items-center justify-center gap-3">
            <button
              type="button"
              disabled={!canScrollLeft}
              onClick={() => scrollByCards('left')}
              aria-label="Scroll courses left"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 ${
                canScrollLeft
                  ? 'border-neutral-400/90 bg-white text-[#111827] shadow-xs active:scale-95'
                  : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
              }`}
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canScrollRight}
              onClick={() => scrollByCards('right')}
              aria-label="Scroll courses right"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 ${
                canScrollRight
                  ? 'border-neutral-400/90 bg-white text-[#111827] shadow-xs active:scale-95'
                  : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
              }`}
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
