import { ArrowRight } from 'lucide-react';
import { SafeImage } from './BrandElements';
import { UNIVERSITIES, UniversityId } from '../data/manipalData';

interface UniversitiesSectionProps {
  onSelectUniversity: (universityId: UniversityId) => void;
}

export function UniversitiesSection({ onSelectUniversity }: UniversitiesSectionProps) {
  const [muj, mahe, smu] = UNIVERSITIES;

  return (
    <section id="universities" className="py-16 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-neutral-950 tracking-tight">
            Shape Your Future with Our Top-Ranked Universities
          </h2>
          <p className="mt-2 text-sm sm:text-base text-neutral-600 max-w-2xl">
            Earn accredited online degrees from three distinguished institutions of the Manipal
            Education Group.
          </p>
        </div>

        {/* Asymmetric Bento Grid matching screenshot 4 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Tall Card: MUJ */}
          <div
            className={`lg:col-span-6 ${muj.cardBg} rounded-3xl overflow-hidden flex flex-col justify-between border border-neutral-200/50`}
          >
            <div className="p-7 sm:p-9">
              <div className="text-xs font-semibold text-neutral-700 mb-2">
                {muj.credential} · {muj.location}
              </div>
              <h3 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 leading-tight max-w-sm">
                {muj.name}
              </h3>
              <p className="mt-3 text-sm text-neutral-700 leading-relaxed max-w-md">
                {muj.description}
              </p>
              <button
                type="button"
                onClick={() => onSelectUniversity(muj.id)}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-neutral-950 hover:text-white text-neutral-950 text-sm font-semibold rounded-full shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
              >
                <span>View all Courses</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="px-6 pt-2">
              <div className="aspect-[16/10] w-full overflow-hidden rounded-t-2xl">
                <SafeImage
                  src={muj.image}
                  alt={muj.name}
                  fallbackTitle={muj.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right Stacked Column: MAHE + SMU */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            {[mahe, smu].map((uni, idx) => (
              <div
                key={uni.id}
                className={`${uni.cardBg} rounded-3xl overflow-hidden border border-neutral-200/50 flex-1 grid grid-cols-1 sm:grid-cols-12 items-stretch`}
              >
                <div className="sm:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-semibold text-neutral-700 mb-2">
                      {idx === 0 ? uni.rankNote : `${uni.credential} · ${uni.location}`}
                    </div>
                    <h3 className="font-serif font-semibold text-2xl text-neutral-950 leading-tight">
                      {uni.name}
                    </h3>
                    <p className="mt-2.5 text-xs sm:text-sm text-neutral-700 leading-relaxed">
                      {uni.description}
                    </p>
                  </div>

                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={() => onSelectUniversity(uni.id)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-neutral-950 hover:text-white text-neutral-950 text-sm font-semibold rounded-full shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
                    >
                      <span>View all Courses</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="sm:col-span-5 min-h-[190px] sm:min-h-full">
                  <SafeImage
                    src={uni.image}
                    alt={uni.name}
                    fallbackTitle={uni.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
