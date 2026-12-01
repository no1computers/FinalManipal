import { ArrowRight } from 'lucide-react';
import { HandDrawnOval, SafeImage } from './BrandElements';
import { IMAGES, LEADING_RECRUITERS, PLACEMENT_STATS } from '../data/manipalData';

interface PlacementSectionProps {
  onLearnMore: () => void;
}

export function PlacementSection({ onLearnMore }: PlacementSectionProps) {
  const hiringPartnerCards = [
    {
      id: 'quess',
      name: 'Quess',
      render: () => (
        <svg viewBox="0 0 150 48" className="h-9 w-auto" aria-label="Quess Winning Together">
          <circle cx="24" cy="20" r="10.5" fill="none" stroke="#00A1E0" strokeWidth="4.2" />
          <path d="M27 23 L33 30" stroke="#00A1E0" strokeWidth="4.2" strokeLinecap="round" />
          <text
            x="40"
            y="26"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="20"
            letterSpacing="0.8"
            fill="#1E293B"
          >
            UESS
          </text>
          <text
            x="40"
            y="38"
            fontFamily="Arial, sans-serif"
            fontWeight="700"
            fontSize="6.5"
            letterSpacing="0.9"
            fill="#475569"
          >
            WINNING TOGETHER
          </text>
        </svg>
      ),
    },
    {
      id: 'ey',
      name: 'EY',
      render: () => (
        <svg viewBox="0 0 90 60" className="h-11 w-auto" aria-label="EY">
          <polygon points="18,16 66,4 66,11 18,18" fill="#FFE600" />
          <text
            x="18"
            y="50"
            fontFamily="Arial, sans-serif"
            fontWeight="900"
            fontSize="30"
            letterSpacing="-1"
            fill="#1A1A1A"
          >
            EY
          </text>
        </svg>
      ),
    },
    {
      id: 'diageo',
      name: 'Diageo',
      render: () => (
        <svg viewBox="0 0 160 44" className="h-7 w-auto" aria-label="Diageo">
          <text
            x="80"
            y="29"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
            fontWeight="600"
            fontSize="21"
            letterSpacing="2.2"
            fill="#111111"
          >
            DIAGEO
          </text>
        </svg>
      ),
    },
    {
      id: 'sportdunia',
      name: 'SportDunia',
      render: () => (
        <div className="bg-[#181818] px-4 py-2 rounded-[4px] flex items-center justify-center">
          <svg viewBox="0 0 132 34" className="h-6 w-auto" aria-label="SportDunia">
            <text
              x="66"
              y="20"
              textAnchor="middle"
              fontFamily="Arial, sans-serif"
              fontStyle="italic"
              fontWeight="800"
              fontSize="17"
            >
              <tspan fill="#EAB308">Sport</tspan>
              <tspan fill="#FFFFFF">Dunia</tspan>
            </text>
            <path
              d="M36 27 Q66 22 96 27"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ),
    },
    {
      id: 'hp',
      name: 'HP',
      render: () => (
        <svg viewBox="0 0 56 56" className="h-11 w-11" aria-label="HP">
          <circle cx="28" cy="28" r="24" fill="#0070BA" />
          <text
            x="27"
            y="37"
            textAnchor="middle"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="800"
            fontSize="28"
            fill="#FFFFFF"
          >
            hp
          </text>
        </svg>
      ),
    },
    {
      id: 'deloitte',
      name: 'Deloitte',
      render: () => (
        <svg viewBox="0 0 150 44" className="h-7 w-auto" aria-label="Deloitte">
          <text
            x="72"
            y="29"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="22"
            fill="#111111"
          >
            Deloitte<tspan fill="#86BC25">.</tspan>
          </text>
        </svg>
      ),
    },
    {
      id: 'accenture',
      name: 'Accenture',
      render: () => (
        <svg viewBox="0 0 160 48" className="h-8 w-auto" aria-label="Accenture">
          <path
            d="M84 8 L96 12.5 L84 17"
            fill="none"
            stroke="#A100FF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="80"
            y="34"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontWeight="700"
            fontSize="21"
            letterSpacing="-0.4"
            fill="#111111"
          >
            accenture
          </text>
        </svg>
      ),
    },
    {
      id: 'infosys',
      name: 'Infosys',
      render: () => (
        <svg viewBox="0 0 140 44" className="h-8 w-auto" aria-label="Infosys">
          <text
            x="70"
            y="29"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
            fontWeight="800"
            fontSize="23"
            fill="#007CC3"
          >
            Infosys
          </text>
        </svg>
      ),
    },
    {
      id: 'hdfc',
      name: 'HDFC Bank',
      render: () => (
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
            <rect x="2" y="2" width="24" height="24" fill="#ED232A" />
            <rect x="8" y="8" width="12" height="12" fill="#FFFFFF" />
            <rect x="11" y="11" width="6" height="6" fill="#004C8F" />
          </svg>
          <span className="font-sans font-extrabold text-[15px] tracking-tight text-[#004C8F]">
            HDFC BANK
          </span>
        </div>
      ),
    },
    {
      id: 'tcs',
      name: 'TCS',
      render: () => (
        <div className="flex items-center gap-2">
          <span className="font-sans font-black text-[22px] tracking-tight text-[#1E3A8A]">
            tcs
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 border-l border-neutral-300 pl-2 leading-tight">
            Tata Consultancy
          </span>
        </div>
      ),
    },
  ];

  const loopPartners = [...hiringPartnerCards, ...hiringPartnerCards];

  return (
    <section id="placements" className="pt-16 sm:pt-20 bg-white border-b border-neutral-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Portrait + Leading Recruiters */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="bg-neutral-100 rounded-3xl overflow-hidden border border-neutral-200/80 aspect-[4/4] max-h-[340px]">
              <SafeImage
                src={IMAGES.placementMale}
                alt="Online Manipal graduate prepared for career placement"
                fallbackTitle="Manipal Career Services"
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="bg-neutral-50 border border-neutral-200/80 rounded-2xl p-5 flex-1">
              <div className="text-xs font-semibold text-neutral-500 mb-3">
                Leading Recruiters
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-neutral-800">
                {LEADING_RECRUITERS.slice(0, 6).map((company) => (
                  <span key={company} className="whitespace-nowrap">
                    {company}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Claim + Tabular Proof */}
          <div className="lg:col-span-8 bg-neutral-50/70 border border-neutral-200/70 rounded-3xl p-7 sm:p-10 lg:p-12 flex flex-col justify-between">
            <div>
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[42px] text-neutral-950 leading-[1.18] tracking-tight max-w-xl">
                Experience{' '}
                <HandDrawnOval>
                  <span>100%</span>
                </HandDrawnOval>{' '}
                Placement Assistance For Your Career Success
              </h2>
              <p className="mt-4 text-sm sm:text-base text-neutral-600 max-w-lg leading-relaxed">
                Unlock your career potential with job-ready portfolio workshops, 1-on-1 mock
                interviews, virtual career fairs, and dedicated recruiter referrals.
              </p>

              <button
                type="button"
                onClick={onLearnMore}
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#F26522] hover:text-[#D95212] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] rounded"
              >
                <span>Learn More</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-10 pt-8 border-t border-neutral-200/80 grid grid-cols-2 sm:grid-cols-4 gap-6">
              {PLACEMENT_STATS.map((item) => (
                <div key={item.label}>
                  <div className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 tabular-nums">
                    {item.value}
                  </div>
                  <div className="mt-1.5 text-xs sm:text-sm text-neutral-600 leading-snug">
                    {item.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Our Learners Work At — Full-Width Hiring Partners Band */}
      <div className="mt-14 sm:mt-16 bg-[#F3F4F6] py-12 sm:py-16 border-t border-neutral-200/70 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h3 className="font-sans font-bold text-[26px] sm:text-[34px] text-[#0B0B0B] tracking-tight leading-tight">
            Our learners work at
          </h3>
          <p className="mt-1.5 text-[14.5px] sm:text-[15.5px] text-[#374151]">
            Top hiring partners of Online Manipal University
          </p>
        </div>

        <div className="mt-8 sm:mt-10 overflow-hidden">
          <div className="animate-manipal-marquee flex items-center gap-5 sm:gap-6 px-3">
            {loopPartners.map((partner, idx) => (
              <div
                key={`${partner.id}-${idx}`}
                className="bg-white rounded-[10px] border border-neutral-200/75 shadow-[0_2px_12px_rgba(15,23,42,0.06)] w-[205px] sm:w-[232px] h-[92px] flex items-center justify-center px-6 shrink-0"
              >
                {partner.render()}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
