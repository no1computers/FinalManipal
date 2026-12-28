import { ChevronLeft, ChevronRight, Clock, CreditCard, Star, X } from 'lucide-react';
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

const FILTER_TABS: CourseFilterTab[] = ['All Programs', 'Masters', 'Bachelors', 'Certifications'];

const UNIVERSITY_BAR_STYLES: Record<UniversityId, string> = {
  MAHE: 'bg-[#BCE0FF] text-[#141414]',
  MUJ: 'bg-[#D9C8FF] text-[#141414]',
  SMU: 'bg-[#C1F3F3] text-[#141414]',
};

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
    scrollByAmount(direction, 360);
  };

  return (
    <section id="courses" className="pt-10 pb-14 sm:pt-12 sm:pb-16 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading + Official Rounded Filter Pills */}
        <div className="mb-7">
          <h2 className="font-serif font-semibold text-[30px] sm:text-[38px] text-[#141414] tracking-tight leading-tight">
            Top Online Courses
          </h2>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Course category filter"
              className="flex flex-wrap items-center gap-2.5"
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
                    className={`px-5 sm:px-6 py-2 text-[13.5px] sm:text-[14px] rounded-full transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
                      isActive
                        ? 'bg-[#141414] text-white font-semibold border border-[#141414] shadow-xs'
                        : 'bg-white text-[#141414] hover:border-neutral-400 font-medium border border-neutral-200/90'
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
        </div>

        {/* Official Horizontal Cards Carousel */}
        <div className="relative">
          <button
            type="button"
            disabled={!canScrollLeft}
            onClick={() => scrollByCards('left')}
            aria-label="Scroll courses left"
            className={`hidden sm:flex absolute left-2 lg:-left-3 top-[195px] -translate-y-1/2 z-20 w-10 h-10 rounded-full border items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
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
            className={`hidden sm:flex absolute right-2 lg:-right-3 top-[195px] -translate-y-1/2 z-20 w-10 h-10 rounded-full border items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF661A] ${
              canScrollRight
                ? 'bg-white/95 border-neutral-300 text-[#111827] hover:bg-white hover:border-neutral-400 shadow-md active:scale-95'
                : 'bg-white/70 border-neutral-200/70 text-neutral-300 shadow-xs cursor-default'
            }`}
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>

          <div
            ref={scrollContainerRef}
            className="flex items-stretch gap-5 overflow-x-auto no-scrollbar pb-4 pt-1 snap-x snap-mandatory"
          >
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                onClick={() => onSelectCourse(course)}
                className="group relative snap-start shrink-0 w-[288px] sm:w-[306px] lg:w-[calc((100%-60px)/4)] min-w-[288px] bg-white border border-neutral-200/90 hover:border-neutral-300 rounded-[22px] overflow-hidden flex flex-col justify-between cursor-pointer transition-all duration-150 shadow-[0_2px_14px_rgba(15,23,42,0.05)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
              >
                <div className="p-3.5 pb-0 flex flex-col flex-1 justify-between">
                  {/* Top Group: Image, University Tag, Title & Rating */}
                  <div>
                    {/* Framed Program Image with Overlay Badges */}
                    <div className="relative h-[182px] sm:h-[190px] w-full rounded-[14px] overflow-hidden bg-neutral-100">
                      <SafeImage
                        src={course.image}
                        alt={course.title}
                        fallbackTitle={course.title}
                        className={`w-full h-full object-cover ${
                          course.id === 'mca-mahe' ? 'object-[50%_8%]' : 'object-center'
                        } group-hover:scale-[1.03] transition-transform duration-200`}
                      />

                      {/* Top Overlay Badges matching Official Card */}
                      {(course.primaryBadge || course.secondaryBadge) && (
                        <div className="absolute top-2.5 inset-x-2.5 flex items-start justify-between gap-1.5 pointer-events-none">
                          {course.primaryBadge ? (
                            <span className="bg-[#FFE600] text-[#141414] text-[10.5px] font-semibold px-2.5 py-1 rounded-full leading-tight shadow-xs max-w-[48%]">
                              {course.primaryBadge}
                            </span>
                          ) : (
                            <span />
                          )}

                          {course.secondaryBadge && (
                            <span className="bg-neutral-900/75 backdrop-blur-xs text-white text-[10.5px] font-medium px-2.5 py-1 rounded-full leading-tight shadow-xs max-w-[54%] text-left">
                              {course.secondaryBadge}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Overlapping University Colored Pill */}
                    <div className="-mt-3.5 relative z-10 flex">
                      <span
                        title={course.universityName}
                        className={`inline-block px-3.5 py-1 rounded-full text-[11px] font-medium leading-snug truncate max-w-[94%] shadow-[0_1px_3px_rgba(0,0,0,0.08)] ${
                          UNIVERSITY_BAR_STYLES[course.universityId]
                        }`}
                      >
                        {course.universityName}
                      </span>
                    </div>

                    {/* Title + Rating Pill Row */}
                    <div className="mt-3 flex items-start justify-between gap-2.5 min-h-[46px]">
                      <h3
                        title={`${course.title} (${course.universityName})`}
                        className="font-sans font-semibold text-[16.5px] sm:text-[17.5px] text-[#141414] group-hover:text-[#F26522] transition-colors leading-[1.28] line-clamp-2"
                      >
                        {course.title}
                      </h3>

                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-neutral-200/90 bg-white text-[12px] font-medium text-[#141414] shrink-0 tabular-nums mt-0.5">
                        <span>{course.rating}</span>
                        <Star className="w-3 h-3 fill-[#141414] text-[#141414]" aria-hidden="true" />
                      </span>
                    </div>
                  </div>

                  {/* Bottom Pinned Group: Duration, Fee, Partner Badge + Action Buttons */}
                  <div className="pt-4 pb-3">
                    <div className="flex items-end justify-between gap-2 min-h-[42px]">
                      <div className="space-y-1.5 text-[12.5px] text-[#262626] tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#141414] shrink-0" aria-hidden="true" />
                          <span>{course.duration}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-[#141414] shrink-0" aria-hidden="true" />
                          <span>{course.feeInr}</span>
                        </div>
                      </div>

                      {course.partnerBadge && (
                        <div className="shrink-0 flex items-center gap-1.5 text-left">
                          {course.partnerBadge === 'IRM Pathway' ? (
                            <>
                              <span className="bg-[#0B3B75] text-white text-[10px] font-bold tracking-tight px-1.5 py-1 rounded-[3px] leading-none">
                                irm
                              </span>
                              <span className="text-[9.5px] leading-[1.15] text-neutral-700 font-medium max-w-[66px]">
                                Institute of Risk Management
                              </span>
                            </>
                          ) : (
                            <span className="text-[10.5px] font-semibold text-[#0B3B75] bg-blue-50 px-2 py-0.5 rounded">
                              {course.partnerBadge}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* View Details & Apply Now Action Row */}
                    <div className="mt-3.5 grid grid-cols-2 gap-2">
                      <a
                        href={`/courses/${course.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onSelectCourse(course);
                        }}
                        className="py-2 px-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-[#141414] font-semibold text-[12.5px] text-center transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#FF661A] flex items-center justify-center"
                      >
                        View Details
                      </a>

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
                        className="py-2 px-2.5 rounded-xl bg-[#FF661A] hover:bg-[#E5530A] text-white font-semibold text-[12.5px] text-center transition-colors shadow-xs whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#FF661A]"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>

                {/* Flush Bottom-Right Dark ShortTag Tab matching Official Card */}
                <div className="flex justify-end">
                  <span className="bg-[#3B3B3B] text-white text-[11.5px] font-medium px-4 py-1 rounded-tl-xl leading-snug">
                    {course.shortTag}
                  </span>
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
