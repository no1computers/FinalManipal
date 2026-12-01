import { ManipalLogo, SafeImage } from './BrandElements';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';
import type { LeadSourceType } from '../types/cms';
import {
  DegreeCategory,
  IMAGES,
  UNIVERSITIES,
  UniversityId,
} from '../data/manipalData';

interface CounsellorAndFooterProps {
  onApplyClick: () => void;
  onSelectCategory: (category: DegreeCategory) => void;
  onSelectUniversity: (universityId: UniversityId) => void;
  onScrollTo: (sectionId: string) => void;
  onOpenPlacement: () => void;
  onNavigate?: (path: string) => void;
  leadSourceType?: LeadSourceType;
  leadSourcePage?: string;
  leadSourceBlogSlug?: string;
}

export function CounsellorAndFooter({
  onSelectCategory,
  onSelectUniversity,
  onScrollTo,
  onOpenPlacement,
  onNavigate,
  leadSourceType = 'website',
  leadSourcePage = '/#help-center',
  leadSourceBlogSlug,
}: CounsellorAndFooterProps) {
  const handleRoute = (path: string, fallbackSection?: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else if (fallbackSection) {
      onScrollTo(fallbackSection);
    } else {
      window.location.href = path;
    }
  };

  return (
    <>
      {/* Connect With Our Counsellor Banner */}
      <section id="help-center" className="bg-[#F2F6D8] border-t border-neutral-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16 pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Copy & Inline Lead Form */}
            <div className="lg:col-span-7">
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-neutral-950 leading-tight tracking-tight">
                Have Questions?
                <br />
                Connect With Our Counsellor
              </h2>
              <p className="mt-3 text-sm sm:text-base text-neutral-700 max-w-lg">
                Fill in your details below and an academic advisor will connect with you shortly to
                guide you on eligibility, scholarships, and EMI plans.
              </p>

              <GlobalAdmissionForm
                variant="counsellor"
                sourceType={leadSourceType}
                formName="counsellor_callback_form"
                sourcePage={leadSourcePage}
                sourceBlogSlug={leadSourceBlogSlug}
                submitLabel="Request Callback"
              />
            </div>

            {/* Right Counsellor Portrait */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[340px] rounded-3xl overflow-hidden border border-neutral-200/80 bg-white shadow-sm aspect-[4/4]">
                <SafeImage
                  src={IMAGES.counsellorPortrait}
                  alt="Online Manipal academic counsellor ready to assist"
                  fallbackTitle="Academic Counsellor"
                  className="w-full h-full object-cover object-[50%_28%]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Container */}
        <footer className="bg-white rounded-t-3xl border-t border-neutral-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Institutions Column */}
              <div className="lg:col-span-4 space-y-5">
                <ManipalLogo />
                <div className="divide-y divide-neutral-200/70 pt-2">
                  {UNIVERSITIES.map((uni) => (
                    <button
                      key={uni.id}
                      type="button"
                      onClick={() => onSelectUniversity(uni.id)}
                      className="w-full py-3 text-left flex items-center justify-between gap-3 group"
                    >
                      <div>
                        <div className="font-serif font-semibold text-sm text-neutral-950 group-hover:text-[#D95212] transition-colors">
                          {uni.name}
                        </div>
                        <div className="text-xs text-neutral-500">{uni.credential}</div>
                      </div>
                      <span className="text-xs font-medium text-neutral-500 shrink-0">
                        {uni.location}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Links Columns */}
              <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8">
                <div>
                  <h3 className="font-serif font-semibold text-base text-neutral-950 mb-4">
                    Company
                  </h3>
                  <ul className="space-y-2.5 text-sm text-neutral-600">
                    <li>
                      <button
                        type="button"
                        onClick={() => onScrollTo('universities')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Our Universities
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onScrollTo('advantage')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        The Manipal Advantage
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onScrollTo('faqs')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Help Center &amp; FAQs
                      </button>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-serif font-semibold text-base text-neutral-950 mb-4">
                    Online Courses
                  </h3>
                  <ul className="space-y-2.5 text-sm text-neutral-600">
                    <li>
                      <button
                        type="button"
                        onClick={() => onSelectCategory('Masters')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Master&apos;s Courses
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onSelectCategory('Bachelors')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Bachelor&apos;s Courses
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onSelectCategory('Certifications')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Certificate Courses
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onScrollTo('specializations')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Specializations
                      </button>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-serif font-semibold text-base text-neutral-950 mb-4">
                    Online Degrees
                  </h3>
                  <ul className="space-y-2.5 text-sm text-neutral-600">
                    {['MBA Courses', 'MCA Courses', 'BBA Courses', 'BCA Courses', 'BCom Courses', 'BA Courses'].map(
                      (label) => {
                        const isBachelors =
                          label.startsWith('BBA') ||
                          label.startsWith('BCA') ||
                          label.startsWith('BCom') ||
                          label.startsWith('BA');
                        return (
                          <li key={label}>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectCategory(isBachelors ? 'Bachelors' : 'Masters')
                              }
                              className="hover:text-[#D95212] transition-colors"
                            >
                              {label}
                            </button>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>

                <div>
                  <h3 className="font-serif font-semibold text-base text-neutral-950 mb-4">
                    Resources
                  </h3>
                  <ul className="space-y-2.5 text-sm text-neutral-600">
                    <li>
                      <a
                        href="/blogs/"
                        onClick={(e) => {
                          e.preventDefault();
                          handleRoute('/blogs/', 'blogs');
                        }}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Blogs &amp; Career Guides
                      </a>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={onOpenPlacement}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        Placement Assistance
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => onScrollTo('faqs')}
                        className="hover:text-[#D95212] transition-colors"
                      >
                        FAQs
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
              <span>© 2026 Online Manipal. UGC-Entitled Online Degree Programs.</span>
              <span>MAHE · Manipal University Jaipur · Sikkim Manipal University</span>
            </div>
          </div>
        </footer>
      </section>
    </>
  );
}
