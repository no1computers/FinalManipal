import { useState } from 'react';
import { Play, MapPin, CheckCircle2, Pause } from 'lucide-react';
import { SafeImage } from './BrandElements';
import {
  COURSE_HIGHLIGHTS,
  CourseHighlightPreview,
  IMMERSION_MOMENTS,
  ImmersionMoment,
  IMAGES,
} from '../data/manipalData';

interface ImmersionsAndHighlightsSectionProps {
  onSelectImmersion: (moment: ImmersionMoment) => void;
}

export function ImmersionsAndHighlightsSection({
  onSelectImmersion,
}: ImmersionsAndHighlightsSectionProps) {
  const [selectedHighlight, setSelectedHighlight] = useState<CourseHighlightPreview>(
    COURSE_HIGHLIGHTS[0]
  );
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const handleSelectHighlight = (item: CourseHighlightPreview) => {
    setSelectedHighlight(item);
    setActiveSlideIndex(0);
    setIsPlayingPreview(true);
  };

  return (
    <>
      {/* Campus Immersions */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-neutral-950 tracking-tight">
              Campus Immersions
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-neutral-600">
              Step into student life with our optional 2-day in-person campus immersion experiences
              and city meetups.
            </p>
          </div>

          <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2 snap-x">
            {IMMERSION_MOMENTS.map((moment) => (
              <button
                key={moment.id}
                type="button"
                onClick={() => onSelectImmersion(moment)}
                className="group snap-start shrink-0 w-[235px] sm:w-[255px] text-left rounded-2xl overflow-hidden border border-neutral-200 bg-white hover:border-[#F26522] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
              >
                <div className="relative aspect-[3/4] w-full bg-neutral-100 overflow-hidden">
                  <SafeImage
                    src={moment.image}
                    alt={moment.title}
                    fallbackTitle={moment.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                  />
                  {moment.isVideoHighlight && (
                    <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/95 text-neutral-950 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                      <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-200 mb-1">
                      <MapPin className="w-3 h-3" aria-hidden="true" />
                      <span>{moment.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{moment.date}</span>
                    </div>
                    <div className="font-sans font-semibold text-sm leading-snug line-clamp-2">
                      {moment.title}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Watch A Course Highlight */}
      <section className="pb-16 sm:pb-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl overflow-hidden border border-neutral-200 min-h-[420px] grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <SafeImage
              src={IMAGES.courseHighlightTablet}
              alt="Student watching an online Manipal lecture highlight on a digital tablet"
              fallbackTitle="Course Highlight Player"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-neutral-950/92 via-neutral-950/75 to-neutral-950/55"
            />

            {/* Left Column: Lecture Controls */}
            <div className="relative z-10 lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between text-white">
              <div>
                <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-white tracking-tight">
                  Watch A Course Highlight
                </h2>
                <p className="mt-3 text-sm sm:text-base text-neutral-200 max-w-md leading-relaxed">
                  Take a quick look at real class highlights to see how engaging and structured
                  your online learning journey can be.
                </p>

                <div className="mt-6 space-y-2.5">
                  {COURSE_HIGHLIGHTS.map((item) => {
                    const active = item.id === selectedHighlight.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectHighlight(item)}
                        className={`w-full text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                          active
                            ? 'bg-white/15 border-white/40 text-white'
                            : 'bg-black/30 border-white/10 text-neutral-300 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-orange-300 font-medium">
                            {item.courseTitle} · {item.duration}
                          </div>
                          <div className="text-sm font-semibold truncate">{item.topic}</div>
                        </div>
                        <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Slide & Lecture Stage */}
            <div className="relative z-10 lg:col-span-6 p-6 sm:p-10 flex items-center">
              <div className="w-full bg-white/95 backdrop-blur-md text-neutral-950 rounded-2xl p-6 shadow-xl border border-white/40">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-neutral-200">
                  <div>
                    <div className="text-xs font-semibold text-[#D95212]">
                      {selectedHighlight.courseTitle}
                    </div>
                    <h3 className="font-serif font-semibold text-lg sm:text-xl text-neutral-950 mt-0.5">
                      {selectedHighlight.topic}
                    </h3>
                    <div className="text-xs text-neutral-500 mt-1">
                      {selectedHighlight.faculty} · {selectedHighlight.role}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPlayingPreview(!isPlayingPreview)}
                    aria-label={isPlayingPreview ? 'Pause class preview' : 'Play class preview'}
                    className="w-11 h-11 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white flex items-center justify-center shrink-0 transition-colors"
                  >
                    {isPlayingPreview ? (
                      <Pause className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Interactive Slide Viewer */}
                <div className="mt-4 bg-neutral-50 border border-neutral-200/80 rounded-xl p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-neutral-500 mb-2">
                    <span>
                      Slide {activeSlideIndex + 1} of {selectedHighlight.slides.length} —{' '}
                      {selectedHighlight.slides[activeSlideIndex].heading}
                    </span>
                    <span className="tabular-nums">
                      {isPlayingPreview ? 'Preview Active' : 'Ready'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-sm text-neutral-800">
                    {selectedHighlight.slides[activeSlideIndex].bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <CheckCircle2
                          className="w-4 h-4 text-[#F26522] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  {selectedHighlight.slides.length > 1 && (
                    <div className="mt-4 flex items-center gap-2">
                      {selectedHighlight.slides.map((s, idx) => (
                        <button
                          key={s.heading}
                          type="button"
                          onClick={() => setActiveSlideIndex(idx)}
                          className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                            idx === activeSlideIndex
                              ? 'bg-neutral-900 text-white'
                              : 'bg-white border border-neutral-200 text-neutral-600 hover:text-neutral-900'
                          }`}
                        >
                          {s.heading}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
