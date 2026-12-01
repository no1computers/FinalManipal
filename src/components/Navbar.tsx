import { useState, useRef, useEffect } from 'react';
import { Clock, Menu, Search } from 'lucide-react';
import { ManipalLogo } from './BrandElements';
import {
  COURSES,
  CourseItem,
  DegreeCategory,
  UniversityId,
  UNIVERSITIES,
} from '../data/manipalData';

interface NavbarProps {
  onApplyClick: () => void;
  onSearchClick: () => void;
  onSelectCategory: (category: DegreeCategory) => void;
  onSelectUniversity: (universityId: UniversityId) => void;
  onSelectCourse: (course: CourseItem) => void;
  onNavigate?: (path: string) => void;
}

interface MegaCourseCard {
  id: string;
  tag: string;
  title: string;
  category: DegreeCategory;
  universities: UniversityId[];
  duration: string;
  linkedCourseId: string;
}

const MEGA_MENU_PROGRAMS: MegaCourseCard[] = [
  {
    id: 'mega-mba',
    tag: 'Online MBA',
    title: 'Master of Business Administration',
    category: 'Masters',
    universities: ['MAHE', 'MUJ', 'SMU'],
    duration: '2 Years',
    linkedCourseId: 'mba-mahe',
  },
  {
    id: 'mega-mca',
    tag: 'Online MCA',
    title: 'Master of Computer Applications',
    category: 'Masters',
    universities: ['MAHE', 'MUJ', 'SMU'],
    duration: '2 Years',
    linkedCourseId: 'mca-muj',
  },
  {
    id: 'mega-bba',
    tag: 'Online BBA',
    title: 'Bachelor of Business Administration',
    category: 'Bachelors',
    universities: ['MAHE', 'MUJ', 'SMU'],
    duration: '3 Years',
    linkedCourseId: 'bba-muj',
  },
  {
    id: 'mega-bca',
    tag: 'Online BCA',
    title: 'Bachelor of Computer Applications',
    category: 'Bachelors',
    universities: ['MUJ', 'SMU'],
    duration: '3 Years',
    linkedCourseId: 'bca-muj',
  },
  {
    id: 'mega-bcom',
    tag: 'Online BCom',
    title: 'Bachelor of Commerce',
    category: 'Bachelors',
    universities: ['MAHE', 'MUJ', 'SMU'],
    duration: '3 Years',
    linkedCourseId: 'bcom-smu',
  },
  {
    id: 'mega-ba',
    tag: 'Online BA',
    title: 'Bachelor of Arts',
    category: 'Bachelors',
    universities: ['SMU'],
    duration: '3 Years',
    linkedCourseId: 'ba-smu',
  },
  {
    id: 'mega-ma',
    tag: 'Online MA',
    title: 'Master of Arts (English / Pol. Sci / Sociology)',
    category: 'Masters',
    universities: ['MUJ', 'SMU'],
    duration: '2 Years',
    linkedCourseId: 'ma-smu',
  },
  {
    id: 'mega-ma-jmc',
    tag: 'Online MA (JMC)',
    title: 'MA in Journalism & Mass Communication',
    category: 'Masters',
    universities: ['MUJ'],
    duration: '2 Years',
    linkedCourseId: 'ma-jmc-muj',
  },
  {
    id: 'mega-msc',
    tag: 'Online MSc',
    title: 'Master of Science (Analytics / Data Science / Math)',
    category: 'Masters',
    universities: ['MAHE', 'MUJ'],
    duration: '2 Years',
    linkedCourseId: 'msc-mahe',
  },
  {
    id: 'mega-mcom',
    tag: 'Online MCom',
    title: 'Master of Commerce',
    category: 'Masters',
    universities: ['MUJ', 'SMU'],
    duration: '2 Years',
    linkedCourseId: 'mcom-smu',
  },
  {
    id: 'mega-pgcp-ba',
    tag: 'PGCP Analytics',
    title: 'PG Certificate in Business Analytics',
    category: 'Certifications',
    universities: ['MAHE'],
    duration: '1 Year',
    linkedCourseId: 'pgcp-ba-mahe',
  },
  {
    id: 'mega-pgcp-ds',
    tag: 'PGCP Data Science',
    title: 'PG Certificate in Data Science & ML',
    category: 'Certifications',
    universities: ['MAHE'],
    duration: '1 Year',
    linkedCourseId: 'pgcp-ds-mahe',
  },
  {
    id: 'mega-pgcp-scm',
    tag: 'PGCP Supply Chain',
    title: 'PG Certificate in Logistics & Supply Chain',
    category: 'Certifications',
    universities: ['MAHE'],
    duration: '1 Year',
    linkedCourseId: 'pgcp-supply-mahe',
  },
  {
    id: 'mega-pgcp-ei',
    tag: 'PGCP Entrepreneurship',
    title: 'PG Certificate in Entrepreneurship & Innovation',
    category: 'Certifications',
    universities: ['MAHE'],
    duration: '1 Year',
    linkedCourseId: 'pgcp-ei-mahe',
  },
  {
    id: 'mega-cert-ai',
    tag: 'Certificate AI',
    title: 'Executive Certificate in Generative AI',
    category: 'Certifications',
    universities: ['MUJ'],
    duration: '6 Months',
    linkedCourseId: 'cert-ai-muj',
  },
];

const UNI_BADGE_COLORS: Record<UniversityId, string> = {
  MAHE: 'bg-[#C4E1FF] text-neutral-900',
  MUJ: 'bg-[#D6C5FF] text-neutral-900',
  SMU: 'bg-[#B3F2F2] text-neutral-900',
};

export function Navbar({
  onSearchClick,
  onSelectCategory,
  onSelectUniversity,
  onSelectCourse,
  onNavigate,
}: NavbarProps) {
  const [openMenu, setOpenMenu] = useState<'courses' | 'institutions' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaDegreeFilter, setMegaDegreeFilter] = useState<'All' | DegreeCategory>('All');
  const [megaUniFilter, setMegaUniFilter] = useState<'ALL' | UniversityId>('ALL');
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const scrollToSection = (id: string) => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (window.location.pathname !== '/' && onNavigate) {
      onNavigate(`/#${id}`);
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const filteredMegaPrograms = MEGA_MENU_PROGRAMS.filter((item) => {
    const matchesDeg = megaDegreeFilter === 'All' || item.category === megaDegreeFilter;
    const matchesUni = megaUniFilter === 'ALL' || item.universities.includes(megaUniFilter);
    return matchesDeg && matchesUni;
  });

  return (
    <div ref={navRef} className="fixed top-3 inset-x-0 z-40 px-4 sm:px-6 lg:px-8 max-w-[1320px] mx-auto">
      <header className="bg-[#F5F5F5]/95 backdrop-blur-md border border-black/[0.03] rounded-[18px] shadow-[0_4px_20px_rgba(0,0,0,0.06)] px-5 sm:px-8 h-[76px] flex items-center justify-between gap-6 sm:gap-8 relative">
        {/* Zone 1: Official Crest & Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (window.location.pathname !== '/' && onNavigate) {
              onNavigate('/');
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F] rounded-lg"
          aria-label="Online Manipal Home"
        >
          <ManipalLogo />
        </a>

        {/* Right Group: Nav Links + Circular Search & Menu Actions */}
        <div className="flex items-center gap-6 lg:gap-8">
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-7 text-[15px] font-normal text-[#141414]"
          >
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setOpenMenu(openMenu === 'courses' ? null : 'courses');
              }}
              className="inline-flex items-center gap-2 py-1 hover:text-[#D95212] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F] rounded"
              aria-expanded={openMenu === 'courses'}
            >
              <span
                aria-hidden="true"
                className="w-[22px] h-[22px] rounded-full bg-[#DCE4F5] flex items-center justify-center shrink-0"
              >
                <span className="w-[10px] h-[10px] rounded-full bg-[#0044B8]" />
              </span>
              <span>Courses</span>
              <svg
                width="10"
                height="6"
                viewBox="0 0 10 6"
                fill="currentColor"
                aria-hidden="true"
                className={`transition-transform duration-150 ${
                  openMenu === 'courses' ? 'rotate-180' : ''
                }`}
              >
                <path d="M0.5 0.75L5 5.25L9.5 0.75H0.5Z" />
              </svg>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setOpenMenu(openMenu === 'institutions' ? null : 'institutions');
                }}
                className="inline-flex items-center gap-2 py-1 hover:text-[#D95212] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F] rounded"
                aria-expanded={openMenu === 'institutions'}
              >
                <span>Institutions</span>
                <svg
                  width="10"
                  height="6"
                  viewBox="0 0 10 6"
                  fill="currentColor"
                  aria-hidden="true"
                  className={`transition-transform duration-150 ${
                    openMenu === 'institutions' ? 'rotate-180' : ''
                  }`}
                >
                  <path d="M0.5 0.75L5 5.25L9.5 0.75H0.5Z" />
                </svg>
              </button>

              {openMenu === 'institutions' && (
                <div className="absolute left-0 top-full mt-4 w-80 bg-white border border-neutral-200 rounded-2xl shadow-lg p-2 z-50">
                  {UNIVERSITIES.map((uni) => (
                    <button
                      key={uni.id}
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onSelectUniversity(uni.id);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-orange-50 transition-colors group"
                    >
                      <div className="text-sm font-semibold text-neutral-900 group-hover:text-[#D95212]">
                        {uni.name}
                      </div>
                      <div className="text-xs text-neutral-500 mt-0.5">
                        {uni.location} · {uni.credential}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection('advantage')}
              className="py-1 hover:text-[#D95212] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F] rounded"
            >
              The Manipal Advantage
            </button>
          </nav>

          {/* Circular White Search + Menu Icon Buttons */}
          <div className="flex items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={onSearchClick}
              aria-label="Search courses and specializations"
              className="w-12 h-12 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.05)] hover:bg-neutral-50 text-[#141414] flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F]"
            >
              <Search className="w-[19px] h-[19px] stroke-[2.2]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setMobileOpen(!mobileOpen);
              }}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF621F] ${
                mobileOpen
                  ? 'bg-[#0044B8] text-white shadow-[0_4px_14px_rgba(0,68,184,0.3)] hover:bg-[#00399C]'
                  : 'bg-white text-[#141414] shadow-[0_2px_10px_rgba(0,0,0,0.05)] hover:bg-neutral-50'
              }`}
            >
              <Menu className="w-[19px] h-[19px] stroke-[2.4]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Official Full-Width Courses Mega-Menu (matching image_1dc993bf.png) */}
      {openMenu === 'courses' && (
        <div className="hidden lg:block absolute left-4 right-4 sm:left-6 sm:right-6 lg:left-8 lg:right-8 top-full mt-3 bg-[#FAFAFA] border border-neutral-200/90 rounded-[24px] shadow-[0_20px_50px_rgba(15,23,42,0.14)] p-6 z-50">
          <div className="grid grid-cols-12 gap-6 items-start">
            {/* Left Filter Sidebar */}
            <div className="col-span-3 bg-white border border-neutral-200/80 rounded-2xl p-5 shadow-xs">
              <div className="font-serif font-semibold text-base text-neutral-950 pb-3">
                By Degree
              </div>
              <div className="divide-y divide-neutral-200/70">
                {(['All', 'Masters', 'Bachelors', 'Certifications'] as const).map((deg) => {
                  const isActive = megaDegreeFilter === deg && megaUniFilter === 'ALL';
                  return (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => {
                        setMegaUniFilter('ALL');
                        setMegaDegreeFilter(deg);
                      }}
                      className={`relative w-full text-left py-2.5 px-2 text-sm transition-colors ${
                        isActive
                          ? 'font-semibold text-neutral-950'
                          : 'font-normal text-neutral-700 hover:text-[#D95212]'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-5 top-1/2 -translate-y-1/2 w-1.5 h-5 rounded-r-full bg-[#F26522]"
                        />
                      )}
                      {deg === 'All' ? 'All Degrees' : deg}
                    </button>
                  );
                })}
              </div>

              <div className="font-serif font-semibold text-base text-neutral-950 pt-5 pb-3">
                By Institution
              </div>
              <div className="divide-y divide-neutral-200/70">
                {UNIVERSITIES.map((uni) => {
                  const isActive = megaUniFilter === uni.id;
                  return (
                    <button
                      key={uni.id}
                      type="button"
                      onClick={() => {
                        setMegaDegreeFilter('All');
                        setMegaUniFilter(uni.id);
                      }}
                      className={`relative w-full text-left py-2.5 px-2 text-sm leading-snug transition-colors ${
                        isActive
                          ? 'font-semibold text-[#D95212]'
                          : 'font-normal text-neutral-700 hover:text-[#D95212]'
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute -left-5 top-1/2 -translate-y-1/2 w-1.5 h-5 rounded-r-full bg-[#F26522]"
                        />
                      )}
                      {uni.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 3-Column Scrollable Grid + View All Courses */}
            <div className="col-span-9 flex flex-col justify-between">
              <div className="grid grid-cols-3 gap-4 max-h-[370px] overflow-y-auto pr-2">
                {filteredMegaPrograms.map((prog) => (
                  <button
                    key={prog.id}
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      const found = COURSES.find((c) => c.id === prog.linkedCourseId);
                      if (found) {
                        onSelectCourse(found);
                      } else {
                        onSelectCategory(prog.category);
                      }
                    }}
                    className="group relative text-left bg-white border border-neutral-200/90 hover:border-neutral-400 rounded-2xl p-4 pt-6 transition-all shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
                  >
                    {/* Top-right dark pill corner */}
                    <span className="absolute top-0 right-0 bg-[#3A3A3A] text-white text-[11px] font-medium px-3 py-1 rounded-bl-xl rounded-tr-2xl">
                      {prog.tag}
                    </span>

                    <div className="text-[15px] font-normal text-neutral-900 group-hover:text-[#D95212] leading-snug pr-10 min-h-[42px]">
                      {prog.title}
                    </div>

                    <div className="mt-3 text-[11px] text-neutral-500">Universities</div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {prog.universities.map((uId) => (
                          <span
                            key={uId}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${UNI_BADGE_COLORS[uId]}`}
                          >
                            {uId}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-700 whitespace-nowrap shrink-0 tabular-nums">
                        <Clock className="w-3 h-3 text-neutral-800" aria-hidden="true" />
                        <span>{prog.duration}</span>
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="mt-4 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (megaUniFilter !== 'ALL') {
                      onSelectUniversity(megaUniFilter);
                    } else {
                      onSelectCategory(
                        megaDegreeFilter === 'All' ? 'Masters' : megaDegreeFilter
                      );
                    }
                  }}
                  className="w-full py-3 bg-white hover:bg-neutral-50 border border-neutral-300 rounded-full text-sm font-medium text-neutral-900 transition-colors"
                >
                  View all courses
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Quick Navigation Menu */}
      {mobileOpen && (
        <div className="absolute right-4 sm:right-6 lg:right-8 top-full mt-3 w-[265px] sm:w-[278px] bg-white border border-black/[0.04] rounded-[24px] shadow-[0_14px_40px_rgba(15,23,42,0.12)] px-6 py-2 z-50">
          <nav aria-label="Quick Menu" className="divide-y divide-neutral-200/75">
            {[
              { label: 'About Us', targetId: 'universities' },
              { label: 'Placements', targetId: 'placements' },
              { label: 'Blogs', routePath: '/blogs/' },
              { label: 'Admission Process', targetId: 'admission-process' },
              { label: 'Help Center', targetId: 'help-center' },
              { label: 'FAQs', targetId: 'faqs' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.routePath && onNavigate) {
                    setMobileOpen(false);
                    onNavigate(item.routePath);
                  } else if (item.targetId) {
                    scrollToSection(item.targetId);
                  }
                }}
                className="w-full text-left py-4 text-[15.5px] font-normal text-[#141414] hover:text-[#D95212] transition-colors focus-visible:outline-none focus-visible:text-[#D95212]"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
