import { ArrowLeft, ArrowRight, Briefcase, CalendarClock, GraduationCap, ScrollText } from 'lucide-react';
import { ADVANTAGE_PILLARS, IMPACT_STATS } from '../data/manipalData';
import { useCarouselScroll } from '../hooks/useCarouselScroll';

function PillarBadgeIcon({ iconType }: { iconType: (typeof ADVANTAGE_PILLARS)[number]['iconType'] }) {
  if (iconType === 'coursera') {
    return (
      <span className="font-sans font-extrabold text-[26px] leading-none text-[#141414] select-none">
        C
      </span>
    );
  }
  if (iconType === 'diploma') {
    return <ScrollText className="w-6 h-6 text-[#141414] stroke-[2]" aria-hidden="true" />;
  }
  if (iconType === 'scholarship') {
    return <GraduationCap className="w-6 h-6 text-[#141414] stroke-[2]" aria-hidden="true" />;
  }
  if (iconType === 'placement') {
    return <Briefcase className="w-6 h-6 text-[#141414] stroke-[2]" aria-hidden="true" />;
  }
  return <CalendarClock className="w-6 h-6 text-[#141414] stroke-[2]" aria-hidden="true" />;
}

export function ImpactAndAdvantagesSection() {
  const { scrollRef, canScrollLeft, canScrollRight, scrollByAmount } = useCarouselScroll();

  const scrollCards = (dir: 'left' | 'right') => {
    scrollByAmount(dir, 390);
  };

  return (
    <section
      id="advantage"
      className="bg-dark-grid text-white py-14 sm:py-18 relative overflow-hidden"
    >
      {/* Large subtle sweeping dark curved loop ribbon matching official dark background */}
      <svg
        viewBox="0 0 1440 680"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      >
        <path
          d="M-60 490C110 470 215 410 315 245C425 65 655 55 725 225C795 395 620 555 480 465C360 390 435 160 660 220C930 290 1240 165 1510 -30"
          stroke="rgba(255,255,255,0.055)"
          strokeWidth="84"
          strokeLinecap="round"
        />
      </svg>

      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Our Impact */}
        <div>
          <h2 className="font-serif font-semibold text-[30px] sm:text-[38px] text-white tracking-tight leading-tight">
            Our Impact
          </h2>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {IMPACT_STATS.map((stat) => {
              const isEightyOne = stat.value === '81%';
              return (
                <div key={stat.value} className="relative">
                  <div className="relative inline-block">
                    <div className="font-serif font-semibold text-[44px] sm:text-[52px] text-white tabular-nums tracking-tight leading-none">
                      {stat.value}
                    </div>

                    {/* "Making a difference" Sky-Blue Cloud Sticker Badge on 81% */}
                    {isEightyOne && (
                      <div
                        aria-hidden="true"
                        className="absolute -right-24 -top-4 rotate-[14deg] select-none pointer-events-none"
                      >
                        <div className="relative w-[104px] h-[58px] flex items-center justify-center">
                          <svg
                            viewBox="0 0 120 72"
                            fill="none"
                            className="absolute inset-0 w-full h-full drop-shadow-sm"
                          >
                            <path
                              d="M19 20C14 11 25 3 36 8C44 2 58 3 64 11C75 5 88 9 91 19C103 20 110 31 103 42C108 52 98 63 86 60C79 68 64 68 57 60C47 67 33 65 29 56C17 58 9 49 14 38C8 30 12 22 19 20Z"
                              fill="#9CD5F8"
                            />
                            {/* Tiny yellow 4-point sparkles */}
                            <path
                              d="M84 5L86 10L91 12L86 14L84 19L82 14L77 12L82 10L84 5Z"
                              fill="#FFE600"
                            />
                            <path
                              d="M22 50L23.5 53.5L27 55L23.5 56.5L22 60L20.5 56.5L17 55L20.5 53.5L22 50Z"
                              fill="#FFE600"
                            />
                          </svg>
                          <span className="relative z-10 text-[11px] font-medium text-[#141414] leading-[1.15] text-center">
                            Making a
                            <br />
                            difference
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="mt-3.5 text-[14px] text-neutral-300 leading-[1.45] max-w-[260px]">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Why Students Choose Us */}
        <div className="mt-14 sm:mt-16">
          <h2 className="font-serif font-semibold text-[30px] sm:text-[38px] text-white tracking-tight leading-tight">
            Why Students Choose Us
          </h2>

          <div
            ref={scrollRef}
            className="mt-7 flex gap-5 sm:gap-6 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory"
          >
            {ADVANTAGE_PILLARS.map((pillar) => (
              <div
                key={pillar.id}
                className="snap-start shrink-0 w-[290px] sm:w-[350px] lg:w-[375px] bg-white text-[#141414] rounded-[22px] p-6 sm:p-7 min-h-[268px] flex flex-col justify-start shadow-[0_6px_24px_rgba(0,0,0,0.18)]"
              >
                <div
                  className={`w-14 h-14 rounded-full ${pillar.accentBg} flex items-center justify-center mb-6 shrink-0`}
                >
                  <PillarBadgeIcon iconType={pillar.iconType} />
                </div>

                <h3 className="font-serif font-semibold text-[21px] sm:text-[23px] text-[#141414] leading-[1.28]">
                  {pillar.title}
                </h3>

                <p className="mt-3 text-[14px] text-neutral-600 leading-[1.55]">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={!canScrollLeft}
              onClick={() => scrollCards('left')}
              aria-label="Scroll advantages left"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
                canScrollLeft
                  ? 'border-white/60 bg-white/15 text-white hover:bg-white/25 hover:border-white active:scale-95'
                  : 'border-white/15 bg-white/5 text-white/25 cursor-default'
              }`}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canScrollRight}
              onClick={() => scrollCards('right')}
              aria-label="Scroll advantages right"
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
                canScrollRight
                  ? 'border-white/60 bg-white/15 text-white hover:bg-white/25 hover:border-white active:scale-95'
                  : 'border-white/15 bg-white/5 text-white/25 cursor-default'
              }`}
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
