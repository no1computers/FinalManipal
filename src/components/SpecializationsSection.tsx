import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  Cloud,
  Cpu,
  Globe,
  HeartPulse,
  Landmark,
  Megaphone,
  Settings,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { SpecializationItem } from '../data/manipalData';

interface SpecializationsSectionProps {
  specializations: SpecializationItem[];
  onSelectSpecialization: (spec: SpecializationItem) => void;
}

const ICON_MAP: Record<SpecializationItem['iconName'], typeof Landmark> = {
  finance: Landmark,
  hrm: Users,
  analytics: BarChart3,
  operations: Settings,
  marketing: Megaphone,
  aiml: Cpu,
  cyber: ShieldCheck,
  healthcare: HeartPulse,
  cloud: Cloud,
  supply: Truck,
  fintech: Briefcase,
  intl: Globe,
};

export function SpecializationsSection({
  specializations,
  onSelectSpecialization,
}: SpecializationsSectionProps) {
  const [page, setPage] = useState(0);
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(specializations.length / pageSize));
  const visibleItems = specializations.slice(page * pageSize, page * pageSize + pageSize);

  const canGoPrev = page > 0;
  const canGoNext = page < totalPages - 1;

  return (
    <section id="specializations" className="py-10 sm:py-14 bg-white">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-serif font-semibold text-[30px] sm:text-[38px] text-[#141414] tracking-tight leading-tight mb-7">
          In-Demand Specializations
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {visibleItems.map((spec) => {
            const Icon = ICON_MAP[spec.iconName];
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onSelectSpecialization(spec)}
                className="group text-left bg-[#F6F6F7] hover:bg-[#EFEFF2] border border-transparent hover:border-neutral-300/80 rounded-[18px] px-4 sm:px-5 py-4 min-h-[78px] flex items-center gap-3.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
              >
                <div className="w-11 h-11 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.05)] text-[#141414] group-hover:text-[#F26522] flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-5 h-5 stroke-[1.9]" aria-hidden="true" />
                </div>
                <span className="font-serif font-normal text-[16px] sm:text-[17px] text-[#141414] group-hover:text-[#D95212] leading-[1.3] transition-colors">
                  {spec.title}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-7 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label="Previous specializations"
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
              canGoPrev
                ? 'border-neutral-400/90 bg-white text-[#141414] hover:border-[#141414] hover:bg-neutral-50 shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-95'
                : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
            }`}
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            aria-label="Next specializations"
            className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
              canGoNext
                ? 'border-neutral-400/90 bg-white text-[#141414] hover:border-[#141414] hover:bg-neutral-50 shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-95'
                : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
            }`}
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
