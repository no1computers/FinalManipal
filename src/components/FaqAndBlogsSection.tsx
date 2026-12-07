import { useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown } from 'lucide-react';
import { SafeImage } from './BrandElements';
import { FaqItem } from '../data/manipalData';
import type { BlogPost } from '../types/cms';
import { estimateReadingTimeMinutes, formatReadableDate } from '../utils/seoHelpers';
import { useCarouselScroll } from '../hooks/useCarouselScroll';

interface FaqAndBlogsSectionProps {
  faqs: FaqItem[];
  blogs: BlogPost[];
  onSelectBlogSlug: (slug: string) => void;
  onViewAllBlogs: () => void;
}

export function FaqAndBlogsSection({
  faqs,
  blogs,
  onSelectBlogSlug,
  onViewAllBlogs,
}: FaqAndBlogsSectionProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const {
    scrollRef: blogTrackRef,
    canScrollLeft,
    canScrollRight,
    scrollByAmount,
  } = useCarouselScroll('track');

  const visibleFaqs = showAllFaqs ? faqs : faqs.slice(0, 5);

  const scrollBlogs = (direction: 'left' | 'right') => {
    scrollByAmount(direction, 360);
  };

  return (
    <>
      {/* Frequently Asked Questions */}
      <section id="faqs" className="py-16 sm:py-20 bg-white border-t border-neutral-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-neutral-950 tracking-tight mb-8">
            Frequently Asked Questions
          </h2>

          <div className="space-y-3">
            {visibleFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-neutral-50/70 border border-neutral-200/80 rounded-2xl overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 hover:bg-neutral-100/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F26522]"
                  >
                    <span className="font-serif font-medium text-base sm:text-lg text-neutral-950">
                      {faq.question}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full border border-neutral-200 bg-white flex items-center justify-center shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    >
                      <ChevronDown className="w-4 h-4 text-neutral-700" aria-hidden="true" />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-sm sm:text-base text-neutral-600 leading-relaxed border-t border-neutral-200/50 bg-white">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowAllFaqs(!showAllFaqs)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-neutral-900 bg-white border border-neutral-300 hover:border-neutral-900 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522]"
            >
              <span>{showAllFaqs ? 'Show Fewer' : 'Load More'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showAllFaqs ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Read Our Blogs */}
      <section id="blogs" className="py-16 sm:py-20 bg-neutral-50/50 border-t border-neutral-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-neutral-950 tracking-tight">
                Read Our Blogs
              </h2>
              <p className="mt-1.5 text-sm text-neutral-600">
                Career guides, academic insights, and university ranking explainers.
              </p>
            </div>
            <a
              href="/blogs/"
              onClick={(e) => {
                e.preventDefault();
                onViewAllBlogs();
              }}
              className="px-5 py-2 text-sm font-semibold text-neutral-900 bg-white border border-neutral-300 hover:border-neutral-900 rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              View All
            </a>
          </div>

          {blogs.length === 0 ? (
            <div className="bg-white border border-neutral-200/80 rounded-2xl p-8 text-center text-sm text-neutral-500">
              No published articles yet.
            </div>
          ) : (
            <>
              <div
                ref={blogTrackRef}
                className="flex gap-5 overflow-x-auto no-scrollbar pb-2 snap-x"
              >
                {blogs.map((blog) => {
                  const readMins = estimateReadingTimeMinutes(blog.contentHtml);
                  return (
                    <article
                      key={blog.id}
                      className="snap-start shrink-0 w-[300px] sm:w-[340px] bg-white border border-neutral-200/80 rounded-2xl overflow-hidden flex flex-col hover:border-neutral-300 hover:shadow-sm transition-all duration-150"
                    >
                      <a
                        href={`/blogs/${blog.slug}/`}
                        onClick={(e) => {
                          e.preventDefault();
                          onSelectBlogSlug(blog.slug);
                        }}
                        className="text-left flex-1 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F26522]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                          <SafeImage
                            src={blog.featuredImage}
                            alt={blog.featuredImageAlt || blog.title}
                            fallbackTitle={blog.title}
                            className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-200"
                          />
                        </div>
                        <div className="p-5 flex-1 flex flex-col">
                          <div className="text-xs font-medium text-neutral-500 flex items-center gap-2 flex-wrap">
                            <span className="text-[#D95212]">{blog.categoryName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatReadableDate(blog.publishedAt || blog.createdAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{readMins} min read</span>
                          </div>
                          <h3 className="mt-2.5 font-serif font-semibold text-lg text-neutral-950 leading-snug hover:text-[#D95212] transition-colors">
                            {blog.title}
                          </h3>
                          <p className="mt-2 text-xs sm:text-sm text-neutral-600 line-clamp-2">
                            {blog.excerpt}
                          </p>
                        </div>
                      </a>
                    </article>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={!canScrollLeft}
                  onClick={() => scrollBlogs('left')}
                  aria-label="Scroll articles left"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
                    canScrollLeft
                      ? 'border-neutral-400/90 bg-white text-[#141414] hover:border-[#141414] hover:bg-neutral-50 shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-95'
                      : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={!canScrollRight}
                  onClick={() => scrollBlogs('right')}
                  aria-label="Scroll articles right"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F26522] ${
                    canScrollRight
                      ? 'border-neutral-400/90 bg-white text-[#141414] hover:border-[#141414] hover:bg-neutral-50 shadow-[0_1px_3px_rgba(0,0,0,0.06)] active:scale-95'
                      : 'border-neutral-200/70 bg-white/75 text-neutral-300 cursor-default'
                  }`}
                >
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}
