import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { HandDrawnOval, SafeImage } from './BrandElements';
import { IMAGES, LEADING_RECRUITERS, PLACEMENT_STATS } from '../data/manipalData';

interface PlacementSectionProps {
  onLearnMore: () => void;
}

interface PartnerTile {
  id: string;
  name: string;
  render: () => ReactNode;
}

const HIRING_PARTNER_SLIDES: PartnerTile[][] = [
  // Slide 1 (12 partners — EY, Goldman Sachs, LTIMindtree, Diageo, Allstate, Rippling, Manipal Hospitals, Lenskart, TeamLease, Sutherland, NoBroker, Quess)
  [
    {
      id: 'ey',
      name: 'EY',
      render: () => (
        <svg viewBox="0 0 90 62" className="h-12 w-auto" aria-label="EY">
          <polygon points="18,16 66,4 66,11 18,18" fill="#FFE600" />
          <text x="18" y="51" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="31" letterSpacing="-1" fill="#1A1A1A">
            EY
          </text>
        </svg>
      ),
    },
    {
      id: 'goldman-sachs',
      name: 'Goldman Sachs',
      render: () => (
        <div className="text-center font-serif leading-[1.08] text-[18px] sm:text-[19px] font-medium text-[#141414]">
          <div>Goldman</div>
          <div>Sachs</div>
        </div>
      ),
    },
    {
      id: 'ltimindtree',
      name: 'LTIMindtree',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
            <circle cx="16" cy="16" r="13.5" fill="none" stroke="#0066B3" strokeWidth="2.5" />
            <polygon points="16,7 24,22 8,22" fill="#0066B3" />
          </svg>
          <span className="font-sans text-[15.5px] tracking-tight text-[#00579B]">
            <strong className="font-extrabold">LTI</strong>
            <span className="italic font-normal">Mindtree</span>
          </span>
        </div>
      ),
    },
    {
      id: 'diageo',
      name: 'Diageo',
      render: () => (
        <span className="font-sans font-black text-[18px] tracking-[0.22em] text-[#111111]">
          DIAGEO
        </span>
      ),
    },
    {
      id: 'allstate',
      name: 'Allstate',
      render: () => (
        <span className="font-sans italic font-extrabold text-[20px] tracking-tight text-[#004A8D]">
          Allstate<sup className="text-[10px] not-italic font-semibold ml-0.5">®</sup>
        </span>
      ),
    },
    {
      id: 'rippling',
      name: 'Rippling',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 28 24" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path d="M5 4 Q9 9 5 14 Q2 18 5 21" fill="none" stroke="#5A4A42" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M12 4 Q16 9 12 14 Q9 18 12 21" fill="none" stroke="#5A4A42" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M19 4 Q23 9 19 14 Q16 18 19 21" fill="none" stroke="#5A4A42" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <span className="font-sans font-bold text-[14px] tracking-[0.14em] text-[#3B2820]">
            RIPPLING
          </span>
        </div>
      ),
    },
    {
      id: 'manipal-hospitals',
      name: 'Manipal Hospitals',
      render: () => (
        <div className="text-right leading-tight">
          <div className="font-sans font-bold text-[13.5px] tracking-tight text-[#008C99]">
            manipalhospitals
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-[8.5px] font-bold tracking-wider text-[#E11D48]">
            <span>LIFE&apos;S ON</span>
            <span className="w-3 h-3 rounded-full bg-[#E11D48] text-white inline-flex items-center justify-center text-[8px] leading-none">
              +
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 'lenskart',
      name: 'Lenskart',
      render: () => (
        <div className="flex flex-col items-center gap-1">
          <svg viewBox="0 0 64 24" className="h-5 w-auto" aria-hidden="true">
            <circle cx="16" cy="12" r="8.5" fill="#7CC242" />
            <circle cx="48" cy="12" r="8.5" fill="#00A99D" />
            <path d="M24 11 Q32 8 40 11" fill="none" stroke="#1E293B" strokeWidth="2.2" />
          </svg>
          <span className="font-sans font-bold text-[17px] tracking-tight text-[#262626] leading-none">
            lenskart
          </span>
        </div>
      ),
    },
    {
      id: 'teamlease',
      name: 'TeamLease',
      render: () => (
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
            <circle cx="16" cy="16" r="12" fill="#0095DA" />
            <circle cx="16" cy="16" r="14.5" fill="none" stroke="#0095DA" strokeWidth="1.5" strokeDasharray="3 2" />
          </svg>
          <div className="leading-tight text-left">
            <div className="font-sans font-extrabold text-[13px] text-[#111827]">
              TeamLease<span className="text-[9.5px] font-semibold">.com</span>
            </div>
            <div className="text-[6.5px] font-semibold tracking-wide text-[#0077B6]">
              PUTTING INDIA TO WORK
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'sutherland',
      name: 'Sutherland',
      render: () => (
        <div className="flex items-center gap-2">
          <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="suthGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
            </defs>
            <rect x="6" y="6" width="20" height="20" rx="5" transform="rotate(45 16 16)" fill="url(#suthGrad)" />
          </svg>
          <span className="font-sans font-semibold text-[13px] tracking-[0.12em] text-[#1F2937]">
            SUTHERLAND
          </span>
        </div>
      ),
    },
    {
      id: 'nobroker',
      name: 'NoBroker',
      render: () => (
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-[#E62E3D] text-white font-bold text-[12px] inline-flex items-center justify-center shrink-0">
            %
          </span>
          <span className="font-sans font-extrabold text-[15px] tracking-tight text-[#1E293B]">
            NOBROKER
          </span>
        </div>
      ),
    },
    {
      id: 'quess',
      name: 'Quess',
      render: () => (
        <svg viewBox="0 0 150 48" className="h-9 w-auto" aria-label="Quess Winning Together">
          <circle cx="24" cy="20" r="10.5" fill="none" stroke="#00A1E0" strokeWidth="4.2" />
          <path d="M27 23 L33 30" stroke="#00A1E0" strokeWidth="4.2" strokeLinecap="round" />
          <text x="40" y="26" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="20" letterSpacing="0.8" fill="#1E293B">
            UESS
          </text>
          <text x="40" y="38" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="6.5" letterSpacing="0.9" fill="#475569">
            WINNING TOGETHER
          </text>
        </svg>
      ),
    },
  ],

  // Slide 2 (12 partners — Concentrix, Jio, SBI Securities, TTEC, HDFC ERGO, HexaHealth, Fincare, CarDekho, Infinity Learn, Accenture, PlanetSpark, Russell Tobin)
  [
    {
      id: 'concentrix',
      name: 'Concentrix',
      render: () => (
        <span className="font-sans font-extrabold text-[17px] tracking-tight text-[#005B6E]">
          concentrix<sup className="text-[9px] font-semibold">™</sup>
        </span>
      ),
    },
    {
      id: 'jio',
      name: 'Jio',
      render: () => (
        <div className="w-12 h-12 rounded-full bg-[#D91B36] flex items-center justify-center">
          <span className="font-sans font-extrabold text-[19px] text-white tracking-tight">Jio</span>
        </div>
      ),
    },
    {
      id: 'sbi-securities',
      name: 'SBI Securities',
      render: () => (
        <div className="w-12 h-12 rounded-lg bg-[#5A1D5D] flex flex-col items-center justify-center text-white p-1">
          <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="#00AEEF" />
            <circle cx="12" cy="12" r="3" fill="#5A1D5D" />
            <rect x="11" y="13" width="2" height="8" fill="#5A1D5D" />
          </svg>
          <span className="text-[8.5px] font-bold leading-none mt-0.5">SBI</span>
          <span className="text-[5.5px] opacity-90 leading-none mt-0.5">Securities</span>
        </div>
      ),
    },
    {
      id: 'ttec',
      name: 'TTEC',
      render: () => (
        <span className="font-sans font-extrabold text-[23px] tracking-tight text-[#1E293B]">
          ttec<sup className="text-[9px] font-semibold">™</sup>
        </span>
      ),
    },
    {
      id: 'hdfc-ergo',
      name: 'HDFC ERGO',
      render: () => (
        <div className="w-12 h-12 rounded-md bg-[#CF1126] flex flex-col items-center justify-center text-white leading-tight px-1">
          <span className="text-[9.5px] font-extrabold tracking-wide">HDFC</span>
          <span className="w-8 h-[1px] bg-white/60 my-0.5" />
          <span className="text-[9.5px] font-semibold tracking-wide">ERGO</span>
        </div>
      ),
    },
    {
      id: 'hexahealth',
      name: 'HexaHealth',
      render: () => (
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-[#0D74DA] text-white font-bold text-base inline-flex items-center justify-center shrink-0">
            +
          </span>
          <div className="leading-tight text-left">
            <div className="font-sans font-bold text-[13.5px] text-[#0F172A]">HexaHealth</div>
            <div className="text-[6.5px] font-semibold tracking-wider text-neutral-500">
              SURGERY SIMPLIFIED
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'fincare',
      name: 'Fincare',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
            <circle cx="14" cy="14" r="10" fill="#EF4444" />
            <polygon points="14,26 22,16 14,16" fill="#F97316" />
          </svg>
          <span className="font-sans font-bold text-[17px] tracking-tight text-[#B9382C]">
            fincare
          </span>
        </div>
      ),
    },
    {
      id: 'cardekho',
      name: 'CarDekho',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 28 28" className="w-6 h-6 shrink-0" aria-hidden="true">
            <circle cx="14" cy="14" r="10" fill="none" stroke="#F97316" strokeWidth="4.5" />
            <circle cx="14" cy="14" r="3" fill="#F97316" />
          </svg>
          <div className="leading-tight text-left">
            <div className="font-sans font-extrabold text-[14px] text-[#111827]">CarDekho</div>
            <div className="text-[6px] font-semibold tracking-wider text-neutral-500">
              BADHTE INDIA KA BHAROSA
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'infinity-learn',
      name: 'Infinity Learn',
      render: () => (
        <div className="flex items-center gap-2">
          <div className="leading-tight text-left font-sans font-bold text-[13px] text-[#005596]">
            <div>Infinity</div>
            <div>Learn</div>
          </div>
          <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true">
            <rect x="2" y="2" width="9" height="9" rx="2" fill="#00AEEF" />
            <rect x="13" y="2" width="9" height="9" rx="2" fill="#005596" />
            <rect x="2" y="13" width="9" height="9" rx="2" fill="#005596" />
            <rect x="13" y="13" width="9" height="9" rx="2" fill="#00AEEF" />
          </svg>
        </div>
      ),
    },
    {
      id: 'accenture',
      name: 'Accenture',
      render: () => (
        <svg viewBox="0 0 160 48" className="h-8 w-auto" aria-label="Accenture">
          <path d="M126 11 L136 15.5 L126 20" fill="none" stroke="#A100FF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="72" y="34" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="20" letterSpacing="-0.5" fill="#111111">
            accenture
          </text>
        </svg>
      ),
    },
    {
      id: 'planetspark',
      name: 'PlanetSpark',
      render: () => (
        <div className="flex items-center gap-1.5">
          <span className="w-7 h-6 rounded-md border-2 border-[#3B82F6] flex items-center justify-center shrink-0">
            <span className="w-2.5 h-1 rounded-full bg-[#EF4444]" />
          </span>
          <span className="font-sans font-extrabold text-[13.5px] tracking-tight">
            <span className="text-[#2563EB]">PLANET</span>
            <span className="text-[#EA580C]">SPARK</span>
          </span>
        </div>
      ),
    },
    {
      id: 'russell-tobin',
      name: 'Russell Tobin',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 28 24" className="w-6 h-5 shrink-0" aria-hidden="true">
            <path d="M4 18 A10 10 0 0 1 24 18" fill="none" stroke="#1E3A8A" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
          <div className="leading-tight text-left">
            <div className="font-sans font-extrabold text-[11px] tracking-tight text-[#0F2C59]">
              RUSSELLTOBIN
            </div>
            <div className="text-[5.5px] text-neutral-500">Minority-Owned Business</div>
          </div>
        </div>
      ),
    },
  ],

  // Slide 3 (12 partners — AML RightSource, Equiniti, HP, Codeyoung, PhonePe, Radancy, Jaro Education, Bambinos, Teleperformance, Intellipaat, Bhanzu, Bajaj Life)
  [
    {
      id: 'aml-rightsource',
      name: 'AML RightSource',
      render: () => (
        <div className="text-center leading-tight">
          <svg viewBox="0 0 24 20" className="h-4 w-auto mx-auto mb-1" aria-hidden="true">
            <polygon points="12,2 22,18 2,18" fill="#0D9488" />
          </svg>
          <div className="font-sans font-bold text-[10.5px] tracking-wider text-[#0F2C59]">
            AML RIGHTSOURCE
          </div>
          <div className="text-[6px] tracking-widest text-neutral-400 mt-0.5">
            REIMAGINING COMPLIANCE
          </div>
        </div>
      ),
    },
    {
      id: 'equiniti',
      name: 'Equiniti',
      render: () => (
        <span className="font-sans font-bold text-[17px] tracking-wider text-[#374151]">
          E<span className="text-[#DC2626]">Q</span>UINITI
        </span>
      ),
    },
    {
      id: 'hp',
      name: 'HP',
      render: () => (
        <svg viewBox="0 0 56 56" className="h-11 w-11" aria-label="HP">
          <circle cx="28" cy="28" r="24" fill="#0070BA" />
          <text x="27" y="37" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="800" fontSize="28" fill="#FFFFFF">
            hp
          </text>
        </svg>
      ),
    },
    {
      id: 'codeyoung',
      name: 'Codeyoung',
      render: () => (
        <div className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 26" className="w-4 h-6 shrink-0" aria-hidden="true">
            <rect x="2" y="3" width="5" height="14" rx="2.5" fill="#FACC15" />
            <rect x="10" y="8" width="5" height="14" rx="2.5" fill="#F59E0B" />
          </svg>
          <span className="font-sans font-bold text-[15.5px] tracking-tight text-[#111827]">
            Codeyoung
          </span>
        </div>
      ),
    },
    {
      id: 'phonepe',
      name: 'PhonePe',
      render: () => (
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#5F259F] text-white font-bold text-sm inline-flex items-center justify-center shrink-0">
            पे
          </span>
          <span className="font-sans font-bold text-[16px] tracking-tight text-[#5F259F]">
            PhonePe
          </span>
        </div>
      ),
    },
    {
      id: 'radancy',
      name: 'Radancy',
      render: () => (
        <div className="flex items-center gap-1.5">
          <span className="relative w-6 h-6 rounded-md border-2 border-[#6D28D9] shrink-0">
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#06B6D4]" />
          </span>
          <span className="font-sans font-bold text-[16.5px] tracking-tight text-[#4C1D95]">
            radancy
          </span>
        </div>
      ),
    },
    {
      id: 'jaro-education',
      name: 'Jaro Education',
      render: () => (
        <span className="font-serif text-[16.5px] text-[#0F172A] tracking-tight">
          <span className="text-[#F97316] font-bold">j</span>aro education
        </span>
      ),
    },
    {
      id: 'bambinos',
      name: 'Bambinos',
      render: () => (
        <div className="px-3.5 py-1.5 rounded-md bg-[#1D6BFF] text-white font-sans font-bold text-[13.5px] inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-white/90 inline-block" />
          <span>bambinos</span>
        </div>
      ),
    },
    {
      id: 'teleperformance',
      name: 'Teleperformance',
      render: () => (
        <div className="flex items-center gap-1.5">
          <span className="font-sans font-black text-[18px] tracking-tighter text-[#7E1D7A]">TP</span>
          <div className="leading-tight text-left">
            <div className="font-sans font-bold text-[11px] text-[#111827]">Teleperformance</div>
            <div className="text-[5.5px] tracking-wider text-neutral-400">
              EACH INTERACTION MATTERS
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'intellipaat',
      name: 'Intellipaat',
      render: () => (
        <div className="flex items-center gap-1">
          <span className="font-serif italic font-black text-[20px] text-[#0F172A] leading-none">
            <span className="text-[#F97316]">i</span>
          </span>
          <span className="font-sans font-bold text-[15px] tracking-tight">
            <span className="text-[#0F172A]">Intelli</span>
            <span className="text-[#EA580C]">Paat</span>
          </span>
        </div>
      ),
    },
    {
      id: 'bhanzu',
      name: 'Bhanzu',
      render: () => (
        <span className="font-sans font-black text-[17px] tracking-tight text-[#111827] inline-flex items-center gap-1">
          <span>bhanzu</span>
          <span className="text-[#F97316] font-black">&gt;</span>
        </span>
      ),
    },
    {
      id: 'bajaj-life',
      name: 'Bajaj Life',
      render: () => (
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md bg-[#0066B3] text-white font-black italic text-sm inline-flex items-center justify-center shrink-0">
            B
          </span>
          <div className="leading-tight text-left">
            <div className="font-sans font-extrabold text-[11px] text-[#005596]">BAJAJ LIFE</div>
            <div className="text-[6px] font-semibold tracking-wider text-[#0077B6]">
              LIFE GOALS. DONE.
            </div>
          </div>
        </div>
      ),
    },
  ],
];

export function PlacementSection({ onLearnMore }: PlacementSectionProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const totalSlides = HIRING_PARTNER_SLIDES.length;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % totalSlides);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, totalSlides]);

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % totalSlides);
  };

  const currentPartners = HIRING_PARTNER_SLIDES[activeSlide] ?? HIRING_PARTNER_SLIDES[0];

  return (
    <section id="placements" className="pt-16 sm:pt-20 pb-14 bg-white border-b border-neutral-200/70">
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

      {/* Our Reputed Hiring Partners — 3-Slide x 12-Card Carousel matching Reference */}
      <div
        className="mt-14 sm:mt-16 max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div className="flex items-center justify-between gap-4 mb-6">
          <h3 className="font-serif font-normal sm:font-medium text-[30px] sm:text-[40px] text-[#0F172A] tracking-tight leading-tight">
            Our Reputed Hiring Partners
          </h3>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous hiring partners slide"
              className="w-10 h-10 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 text-[#141414] flex items-center justify-center transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next hiring partners slide"
              className="w-10 h-10 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 text-[#141414] flex items-center justify-center transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="bg-[#F6F6F7] border border-neutral-200/70 rounded-[24px] p-5 sm:p-8 lg:p-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {currentPartners.map((partner) => (
              <div
                key={partner.id}
                className="bg-white rounded-[16px] border border-black/[0.04] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)] h-[104px] sm:h-[114px] px-4 flex items-center justify-center transition-shadow"
              >
                {partner.render()}
              </div>
            ))}
          </div>

          {/* 3-Slide Pagination Indicators (Diamond Active + Hollow Circles) */}
          <div className="mt-7 flex items-center justify-center gap-2.5" role="tablist" aria-label="Hiring partners pages">
            {HIRING_PARTNER_SLIDES.map((_, idx) => {
              const isActive = idx === activeSlide;
              return (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show hiring partners slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className="p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] rounded"
                >
                  {isActive ? (
                    <span className="block w-2.5 h-2.5 bg-[#141414] rotate-45" />
                  ) : (
                    <span className="block w-2.5 h-2.5 rounded-full border border-neutral-500 bg-transparent hover:border-[#141414] transition-colors" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
