import { ArrowRight } from 'lucide-react';
import { SafeImage } from './BrandElements';
import { IMAGES } from '../data/manipalData';

interface CourseFinderBannerProps {
  onOpenQuiz: () => void;
}

export function CourseFinderBanner({ onOpenQuiz }: CourseFinderBannerProps) {
  return (
    <section className="pb-16 sm:pb-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden min-h-[290px] sm:min-h-[340px] flex items-center border border-neutral-200">
          <SafeImage
            src={IMAGES.courseFinderBanner}
            alt="Learner planning her online degree on a laptop"
            fallbackTitle="Course Finder Guide"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          {/* Measured dark scrim for guaranteed >= 4.5:1 text legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/65 to-neutral-950/20"
          />

          <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-xl">
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-white leading-tight tracking-tight">
              Unsure Which Course Is Right for You?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-neutral-200 leading-relaxed">
              Answer three quick questions about your background and career goals, and we will match
              you to the ideal Manipal degree or certification.
            </p>
            <button
              type="button"
              onClick={onOpenQuiz}
              className="mt-7 inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-[#F26522] text-neutral-950 hover:text-white text-sm font-semibold rounded-full shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Find My Course</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
