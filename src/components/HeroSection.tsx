import { HandDrawnOval, SafeImage } from './BrandElements';
import { DegreeCategory, IMAGES, QUICK_DEGREE_STRIP } from '../data/manipalData';

interface HeroSectionProps {
  onApplyClick: () => void;
  onExploreCategory: (category: DegreeCategory, courseId?: string) => void;
}

export function HeroSection({ onApplyClick, onExploreCategory }: HeroSectionProps) {
  const marqueeCards = [...QUICK_DEGREE_STRIP, ...QUICK_DEGREE_STRIP];

  return (
    <section
      id="top"
      className="relative bg-architectural-grid overflow-hidden pt-[100px] lg:pt-[104px] pb-5 lg:pb-6 border-b border-neutral-200/70 md:min-h-[min(100vh,615px)] flex flex-col"
    >
      {/* Soft sky-blue architectural ribbon behind portrait, spanning from y=0 under header */}
      <svg
        viewBox="0 0 900 540"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-full w-auto max-w-[66%] opacity-80"
      >
        <path
          d="M210 -40C260 140 365 370 545 440C725 510 860 250 785 100C715 -40 530 120 600 315C670 510 865 520 950 435"
          stroke="#DAF0FC"
          strokeWidth="46"
          strokeLinecap="round"
        />
      </svg>

      {/* Main Content Container (section#top > div:nth-of-type(1)) */}
      <div className="relative w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-between">
        {/* Top Copy Block */}
        <div className="relative z-10 md:max-w-[52%] lg:max-w-[630px] my-auto py-2 lg:py-3">
          <div className="inline-flex items-center gap-2.5 text-[14px] sm:text-[15px] font-medium text-neutral-800 mb-2.5">
            <img
              src="/assets/aistudio/image_6a0c8dfa.png"
              alt="UGC-Entitled emblem"
              width={28}
              height={28}
              loading="eager"
              decoding="async"
              className="w-7 h-7 object-contain mix-blend-multiply shrink-0"
            />
            <span>UGC-Entitled</span>
          </div>

          <h1 className="font-serif font-semibold text-[#141414] tracking-tight leading-[1.1] text-[clamp(2.2rem,3.6vw,3.3rem)]">
            Education That
            <br />
            Powers Your{' '}
            <HandDrawnOval>
              <span className="text-[#141414]">Ambition</span>
            </HandDrawnOval>
          </h1>

          <p className="mt-3 text-[15px] sm:text-[16.5px] text-neutral-700 leading-snug">
            Online degrees &amp; courses from{' '}
            <span className="text-[#F26522] italic font-medium">Manipal universities.</span>
          </p>

          <div className="mt-5">
            <button
              type="button"
              onClick={onApplyClick}
              className="inline-flex items-center justify-center px-9 py-3 text-[15px] font-semibold text-white bg-[#F26522] hover:bg-[#D95212] rounded-full shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#F26522]"
            >
              Apply Now
            </button>
          </div>
        </div>

        {/* Continuously Moving Degree Strip (runs strictly on the left of the portrait, nothing behind/right of her) */}
        <div className="relative z-10 mt-4 md:w-[calc(100%-325px)] lg:w-[calc(100%-395px)] xl:w-[calc(100%-435px)] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_2%,black_84%,transparent)]">
          <div className="animate-manipal-marquee gap-4 py-1">
            {marqueeCards.map((item, idx) => (
              <button
                key={`${item.id}-${idx}`}
                type="button"
                onClick={() => onExploreCategory(item.category, item.id.replace('-ug', ''))}
                className="group shrink-0 w-[160px] sm:w-[174px] xl:w-[184px] text-center bg-[#F6F6F7]/95 backdrop-blur-sm border border-neutral-200/90 hover:border-[#F26522] rounded-2xl p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
              >
                <div className="h-[88px] sm:h-[92px] xl:h-[98px] w-full overflow-hidden rounded-xl bg-neutral-100">
                  <SafeImage
                    src={item.image}
                    alt={item.label}
                    fallbackTitle={item.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="mt-2 pb-0.5 font-serif font-medium text-[13.5px] sm:text-[14px] text-[#141414] group-hover:text-[#D95212] truncate">
                  {item.label}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Transparent-Cutout Portrait Anchored from Navbar Clearance Down to Bottom Border */}
        <div className="hidden md:block pointer-events-none absolute right-0 xl:right-4 top-[-10px] lg:top-[-8px] -bottom-5 lg:-bottom-6 w-[390px] lg:w-[485px] xl:w-[535px] z-20">
          {/* Tilted "Onwards & Upwards" Badge */}
          <div className="absolute -left-10 lg:-left-12 top-[38%] z-20 -rotate-12 bg-white border border-yellow-300/90 rounded-full px-3.5 py-1.5 shadow-sm">
            <span className="text-[11.5px] font-medium text-neutral-800 text-center leading-tight block">
              Onwards
              <br />
              &amp; Upwards
            </span>
          </div>

          {/* Decorative 4-point orange stars & loop arrow matching screenshot */}
          <svg
            viewBox="0 0 24 24"
            fill="#F26522"
            aria-hidden="true"
            className="absolute left-[14%] top-[14%] w-5 h-5 z-10"
          >
            <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
          </svg>
          <svg
            viewBox="0 0 24 24"
            fill="#F26522"
            aria-hidden="true"
            className="absolute right-8 top-[2%] w-5 h-5 z-10"
          >
            <path d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z" />
          </svg>
          <svg
            viewBox="0 0 90 70"
            fill="none"
            aria-hidden="true"
            className="absolute right-0 top-[18%] w-18 h-14 z-20"
          >
            <path
              d="M6 52C28 54 48 44 46 31C44 21 30 22 31 32C32 42 54 42 78 14M78 14L65 15M78 14L75 27"
              stroke="#141414"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <svg
            viewBox="0 0 40 30"
            fill="none"
            aria-hidden="true"
            className="absolute -left-2 top-[64%] w-8 h-6 z-10"
          >
            <path
              d="M6 10L18 14M4 18L17 18M9 26L19 22"
              stroke="#141414"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>

          <div className="w-full h-full overflow-hidden">
            <SafeImage
              src={IMAGES.heroPortrait}
              alt="Online Manipal graduate professional in blue blazer"
              fallbackTitle="Online Manipal Learner"
              width={535}
              height={590}
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover object-[50%_20%] scale-[1.08] origin-[50%_18%]"
            />
          </div>
        </div>

        {/* Mobile Portrait Fallback (< 768px, tight spacing & waist-up crop) */}
        <div className="md:hidden mt-2 -mb-5 flex justify-center">
          <div className="relative w-full max-w-[340px] h-[310px] overflow-hidden">
            <SafeImage
              src={IMAGES.heroPortrait}
              alt="Online Manipal graduate professional in blue blazer"
              fallbackTitle="Online Manipal Learner"
              width={340}
              height={310}
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover object-[50%_14%] scale-[1.06] origin-[50%_14%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
