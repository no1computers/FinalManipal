import { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  FileBadge,
  GraduationCap,
  MonitorPlay,
} from 'lucide-react';

interface RankingCardItem {
  id: string;
  ribbon?: string;
  caption: string;
  imageSrc: string;
  imageAlt: string;
}

const VALUE_PILLARS = [
  {
    id: 'online',
    line1: '100% online',
    line2: 'learning',
    Icon: GraduationCap,
  },
  {
    id: 'curriculum',
    line1: 'Industry relevant',
    line2: 'curriculum',
    Icon: MonitorPlay,
  },
  {
    id: 'oncampus',
    line1: 'At par with',
    line2: 'on-campus degrees',
    Icon: FileBadge,
  },
  {
    id: 'placement',
    line1: '100% placement',
    line2: 'assistance',
    Icon: Briefcase,
  },
];

const RANKING_CARDS: RankingCardItem[] = [
  {
    id: 'mahe-nirf',
    ribbon: 'MAHE Rank 3',
    caption: "Amongst India's Top 3 Universities (2025)",
    imageSrc: '/assets/rankings/nirf.webp',
    imageAlt: 'NIRF National Institutional Ranking Framework logo',
  },
  {
    id: 'mahe-naac',
    ribbon: 'MAHE',
    caption: 'Achieved Highest Accreditation Grade by NAAC',
    imageSrc: '/assets/rankings/naac_app.webp',
    imageAlt: 'NAAC Accredited with Grade A++ emblem',
  },
  {
    id: 'muj-qs',
    ribbon: 'MUJ',
    caption: 'Rated 5-Star for Online Learning by QS',
    imageSrc: '/assets/rankings/qs_5star.webp',
    imageAlt: 'QS 5-Star Online Learning emblem',
  },
  {
    id: 'ugc-entitled',
    caption: 'UGC-entitled Online Degrees Equivalent to Campus Degree',
    imageSrc: '/assets/rankings/ugc.webp',
    imageAlt: 'University Grants Commission UGC emblem',
  },
  {
    id: 'mahe-ioe',
    ribbon: 'MAHE',
    caption: "Among India’s Few Universities Granted IOE Status",
    imageSrc: '/assets/rankings/ioe.webp',
    imageAlt: 'Institution of Eminence by Government of India logo',
  },
  {
    id: 'muj-nirf',
    ribbon: 'MUJ Rank 58',
    caption: "Ranked 58 amongst India's Top Universities in 2025",
    imageSrc: '/assets/rankings/nirf.webp',
    imageAlt: 'NIRF National Institutional Ranking Framework logo',
  },
  {
    id: 'smu-naac',
    caption: 'NAAC A+ Accredited University',
    imageSrc: '/assets/rankings/naac_ap.webp',
    imageAlt: 'NAAC Accredited with Grade A+ emblem',
  },
];

export function RankingsSection() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: dir === 'left' ? -270 : 270,
      behavior: 'smooth',
    });
  };

  return (
    <section id="rankings" className="bg-white border-b border-neutral-200/60">
      {/* Top 4 Value Pillars Strip (matching second-page header strip) */}
      <div className="bg-[#F6F6F7] border-b border-neutral-200/70 py-6 sm:py-7">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
            {VALUE_PILLARS.map(({ id, line1, line2, Icon }) => (
              <div key={id} className="flex items-center gap-3.5 sm:gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white shadow-[0_2px_10px_rgba(15,23,42,0.06)] flex items-center justify-center shrink-0 text-[#141414]">
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.9]" aria-hidden="true" />
                </div>
                <div className="font-serif text-[15px] sm:text-[18px] leading-[1.25] text-[#141414]">
                  {line1}
                  <br />
                  {line2}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Rankings & Accreditations */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-11 sm:pt-12 sm:pb-12">
        <h2 className="font-[Georgia,Cambria,'Times_New_Roman',Times,serif] font-normal text-[28px] sm:text-[36px] text-[#141414] tracking-[-0.01em] leading-[1.2] mb-6">
          Rankings &amp; Accreditations
        </h2>

        <div
          ref={scrollRef}
          className="flex gap-5 overflow-x-auto no-scrollbar pt-3 pb-2 snap-x snap-mandatory"
        >
          {RANKING_CARDS.map((card) => (
            <div
              key={card.id}
              className="relative snap-start shrink-0 w-[215px] sm:w-[234px] bg-[#F3F3F4] border border-neutral-200/75 rounded-[20px] p-3.5 pb-5 flex flex-col items-center text-center transition-shadow hover:shadow-md"
            >
              {card.ribbon && (
                <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 flex items-start justify-center">
                  {/* Left & Right subtle folded dark-crimson shoulder tabs */}
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-1.5 bg-[#7F1D1D] rounded-tl-full mt-0 -mr-1.5"
                  />
                  <div className="relative z-10 min-w-[144px] bg-gradient-to-b from-[#DF262C] to-[#BE171D] text-white text-[13px] font-semibold tracking-tight px-6 py-1.5 rounded-b-lg shadow-sm [clip-path:polygon(0_0,100%_0,91%_100%,9%_100%)] whitespace-nowrap">
                    {card.ribbon}
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-1.5 bg-[#7F1D1D] rounded-tr-full mt-0 -ml-1.5"
                  />
                </div>
              )}

              <div className="w-full aspect-[1.06/1] bg-white rounded-[16px] shadow-[0_1px_4px_rgba(0,0,0,0.03)] flex items-center justify-center p-3 overflow-hidden">
                <img
                  src={card.imageSrc}
                  alt={card.imageAlt}
                  width={180}
                  height={180}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain"
                />
              </div>

              <p className="mt-4 px-1 text-[14px] sm:text-[14.5px] font-normal text-[#141414] leading-[1.38]">
                {card.caption}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => scrollByCards('left')}
            aria-label="Scroll rankings left"
            className="w-10 h-10 rounded-full border border-neutral-300/80 bg-white hover:bg-neutral-50 text-neutral-700 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards('right')}
            aria-label="Scroll rankings right"
            className="w-10 h-10 rounded-full border border-neutral-300/80 bg-white hover:bg-neutral-50 text-neutral-700 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
