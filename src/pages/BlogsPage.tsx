import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Calendar, Clock, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { SafeImage } from '../components/BrandElements';
import { GlobalAdmissionForm } from '../components/GlobalAdmissionForm';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import { publicCmsApi } from '../services/cmsApi';
import type { BlogCategory, BlogPost } from '../types/cms';
import { estimateReadingTimeMinutes, formatReadableDate } from '../utils/seoHelpers';

interface BlogsPageProps {
  initialCategorySlug?: string;
  onNavigate: (path: string) => void;
  onOpenApply: () => void;
}

export function BlogsPage({
  initialCategorySlug = 'all',
  onNavigate,
  onOpenApply,
}: BlogsPageProps) {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<Array<BlogCategory & { publishedCount: number }>>([]);
  const [activeCategory, setActiveCategory] = useState(initialCategorySlug);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setActiveCategory(initialCategorySlug || 'all');
    setPage(1);
  }, [initialCategorySlug]);

  useEffect(() => {
    publicCmsApi
      .getCategories()
      .then((res) => setCategories(res.categories))
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicCmsApi
      .getBlogs({
        category: activeCategory === 'all' ? undefined : activeCategory,
        search: search.trim() || undefined,
        page,
        limit: 9,
      })
      .then((res) => {
        if (!active) return;
        setBlogs(res.blogs);
        setTotalPages(res.pagination.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setBlogs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeCategory, search, page]);

  const activeCategoryObj = categories.find((c) => c.slug === activeCategory);

  const seoConfig = useMemo(() => {
    const title = activeCategoryObj
      ? `${activeCategoryObj.name} Blogs — Online Manipal Career & Degree Insights`
      : 'Online Manipal Blogs — Career Guides, Rankings & Degree Insights';
    const description =
      activeCategoryObj?.description ||
      'Explore expert guides on UGC-entitled Online MBA, MCA, MSc, BBA, BCA, BCom degrees, NIRF rankings, AI careers, and admission advice from Online Manipal.';
    const rawOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://manipaladmission.online';
    const origin = rawOrigin.toLowerCase().includes('.onrender.com')
      ? 'https://manipaladmission.online'
      : rawOrigin;
    const canonical =
      activeCategoryObj
        ? `${origin}/blogs/category/${activeCategoryObj.slug}/`
        : `${origin}/blogs/`;

    return {
      title,
      description,
      canonical,
      robots: 'index,follow',
      ogType: 'website' as const,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: activeCategoryObj ? `${activeCategoryObj.name} — Online Manipal Blogs` : 'Online Manipal Blogs & Career Guides',
          description,
          url: canonical,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs/` },
            ...(activeCategoryObj
              ? [
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: activeCategoryObj.name,
                    item: canonical,
                  },
                ]
              : []),
          ],
        },
      ],
    };
  }, [activeCategoryObj]);

  useDocumentSeo(seoConfig);

  return (
    <div className="pt-28 pb-16 bg-neutral-50/50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="text-xs text-neutral-500 flex items-center gap-2 mb-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#D95212]"
          >
            Home
          </a>
          <span>/</span>
          <a
            href="/blogs/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/blogs/');
            }}
            className={activeCategoryObj ? 'hover:text-[#D95212]' : 'text-neutral-900 font-semibold'}
          >
            Blogs
          </a>
          {activeCategoryObj && (
            <>
              <span>/</span>
              <span className="text-neutral-900 font-semibold">{activeCategoryObj.name}</span>
            </>
          )}
        </nav>

        {/* Hero Banner */}
        <div className="bg-white rounded-3xl border border-neutral-200/80 p-7 sm:p-10 shadow-xs mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#D95212] mb-2">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>Online Manipal Knowledge Hub</span>
            </div>
            <h1 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-5xl text-neutral-950 tracking-tight leading-tight">
              {activeCategoryObj ? activeCategoryObj.name : 'Articles, Career Guides & Admissions Insights'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
              {activeCategoryObj?.description ||
                'In-depth guides across Online MBA, MCA, MSc Data Science, NIRF rankings, scholarships, and career progression from MAHE, MUJ & SMU faculty.'}
            </p>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onOpenApply}
              className="px-6 py-3 bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold rounded-full transition-colors shadow-sm"
            >
              Talk to Admission Counsellor
            </button>
          </div>
        </div>

        {/* Search & Category Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setPage(1);
                onNavigate('/blogs/');
              }}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                activeCategory === 'all'
                  ? 'bg-neutral-950 text-white'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400'
              }`}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.slug);
                  setPage(1);
                  onNavigate(`/blogs/category/${cat.slug}/`);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-[#F26522] text-white'
                    : 'bg-white border border-neutral-200 text-neutral-700 hover:border-neutral-400'
                }`}
              >
                {cat.name}
                {cat.publishedCount > 0 && (
                  <span className="ml-1.5 opacity-75">({cat.publishedCount})</span>
                )}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search articles..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-neutral-200 rounded-full focus:outline-none focus:ring-2 focus:ring-[#F26522]"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-neutral-200 h-96 animate-pulse" />
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-neutral-200 p-12 text-center">
            <h2 className="font-serif text-2xl font-semibold text-neutral-900">No published articles match your filter</h2>
            <p className="mt-2 text-sm text-neutral-600">
              Try clearing your search or switching back to all topics.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setActiveCategory('all');
                onNavigate('/blogs/');
              }}
              className="mt-5 px-5 py-2.5 bg-[#F26522] text-white text-sm font-semibold rounded-full hover:bg-[#D95212]"
            >
              View All Articles
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {blogs.map((blog) => {
                const readMins = estimateReadingTimeMinutes(blog.contentHtml);
                return (
                  <article
                    key={blog.id}
                    className="bg-white border border-neutral-200/90 rounded-2xl overflow-hidden flex flex-col hover:border-neutral-300 hover:shadow-md transition-all"
                  >
                    <a
                      href={`/blogs/${blog.slug}/`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/blogs/${blog.slug}/`);
                      }}
                      className="flex flex-col flex-1"
                    >
                      <div className="aspect-[16/10] w-full bg-neutral-100 overflow-hidden">
                        <SafeImage
                          src={blog.featuredImage}
                          alt={blog.featuredImageAlt || blog.title}
                          fallbackTitle={blog.title}
                          className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-200"
                        />
                      </div>
                      <div className="p-6 flex flex-col flex-1">
                        <div className="text-xs font-medium text-neutral-500 flex items-center gap-2 flex-wrap">
                          <span className="text-[#D95212] font-semibold">{blog.categoryName}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            {formatReadableDate(blog.publishedAt || blog.createdAt)}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {readMins} min read
                          </span>
                        </div>
                        <h2 className="mt-3 font-serif font-semibold text-xl text-neutral-950 leading-snug hover:text-[#D95212] transition-colors">
                          {blog.title}
                        </h2>
                        <p className="mt-2.5 text-sm text-neutral-600 line-clamp-3 flex-1">
                          {blog.excerpt}
                        </p>
                        <div className="mt-5 pt-4 border-t border-neutral-100 flex items-center justify-between text-xs font-semibold text-neutral-900">
                          <span>By {blog.authorName}</span>
                          <span className="inline-flex items-center gap-1 text-[#D95212]">
                            Read Article <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </a>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-neutral-300 text-sm font-medium disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm font-medium text-neutral-600 tabular-nums">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-white border border-neutral-300 text-sm font-medium disabled:opacity-40"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}

        {/* Bottom Admission Enquiry Banner */}
        <div className="mt-14">
          <GlobalAdmissionForm
            variant="cms-apply-card"
            sourceType="blog"
            formName="blogs_listing_admission_form"
            sourcePage="/blogs/"
            cardHeading="Apply for Online Manipal Degrees"
            cardSubtitle="Connect with our admissions team for curriculum brochures, scholarship checks, and zero-cost EMI plans."
            submitLabel="Apply Now"
          />
        </div>
      </div>
    </div>
  );
}
