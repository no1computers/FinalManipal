import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronDown,
  Clock,
  List,
  Sparkles,
  User,
} from 'lucide-react';
import { SafeImage } from '../components/BrandElements';
import { GlobalAdmissionForm } from '../components/GlobalAdmissionForm';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import { adminCmsApi, publicCmsApi } from '../services/cmsApi';
import type { BlogPost } from '../types/cms';
import { sanitizeBlogHtml } from '../utils/sanitizeHtml';
import {
  estimateReadingTimeMinutes,
  extractTocAndInjectHeadingIds,
  formatReadableDate,
  splitBlogContentSegments,
  type BlogContentSegment,
} from '../utils/seoHelpers';

interface BlogPostPageProps {
  slug?: string;
  previewId?: string;
  onNavigate: (path: string) => void;
  onOpenApplyWithBlog: (blogTitle: string, blogSlug: string) => void;
}

export function BlogPostPage({
  slug,
  previewId,
  onNavigate,
  onOpenApplyWithBlog,
}: BlogPostPageProps) {
  const [blog, setBlog] = useState<BlogPost | null>(null);
  const [related, setRelated] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    const loader = previewId
      ? adminCmsApi.getBlog(previewId).then((res) => ({ blog: res.blog, related: [] as BlogPost[] }))
      : publicCmsApi.getBlogBySlug(slug || '');

    loader
      .then((res) => {
        if (!active) return;
        setBlog(res.blog);
        setRelated(res.related);
        setOpenFaqId(res.blog.faqs[0]?.id ?? null);
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
        setBlog(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, previewId]);

  const { contentSegments, toc } = useMemo(() => {
    if (!blog) return { contentSegments: [] as BlogContentSegment[], toc: [] };
    const sanitized = sanitizeBlogHtml(blog.contentHtml);
    const { htmlWithIds, toc: extractedToc } = extractTocAndInjectHeadingIds(sanitized);
    return { contentSegments: splitBlogContentSegments(htmlWithIds), toc: extractedToc };
  }, [blog]);

  const seoConfig = useMemo(() => {
    const rawOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://manipaladmission.online';
    const origin = rawOrigin.toLowerCase().includes('.onrender.com')
      ? 'https://manipaladmission.online'
      : rawOrigin;
    if (!blog) {
      return {
        title: previewId ? 'Article Preview — Online Manipal CMS' : 'Article — Online Manipal',
        description: 'Explore career guides and university updates from Online Manipal.',
        robots: previewId ? 'noindex,nofollow' : 'index,follow',
      };
    }

    const rawCanon = blog.canonicalUrl?.trim() || '';
    let articleUrl = `${origin}/blogs/${blog.slug}/`;
    if (rawCanon) {
      if (rawCanon.toLowerCase().includes('.onrender.com')) {
        try {
          const parsed = new URL(rawCanon);
          articleUrl = `${origin}${parsed.pathname}${parsed.search}`;
        } catch {
          articleUrl = `${origin}/blogs/${blog.slug}/`;
        }
      } else {
        articleUrl = rawCanon;
      }
    }
    const isUnpublished = blog.status !== 'published' || Boolean(previewId);

    const schemas: Array<Record<string, unknown>> = [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: blog.metaTitle || blog.title,
        description: blog.metaDescription || blog.excerpt,
        image: blog.featuredImage
          ? blog.featuredImage.startsWith('http')
            ? blog.featuredImage
            : `${origin}${blog.featuredImage}`
          : undefined,
        datePublished: blog.publishedAt || blog.createdAt,
        dateModified: blog.updatedAt,
        author: {
          '@type': 'Person',
          name: blog.authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: 'Online Manipal',
          url: `${origin}/`,
          logo: {
            '@type': 'ImageObject',
            url: `${origin}/assets/aistudio/image_b7777927.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': articleUrl,
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blogs/` },
          {
            '@type': 'ListItem',
            position: 3,
            name: blog.categoryName,
            item: `${origin}/blogs/category/${blog.categorySlug}/`,
          },
          { '@type': 'ListItem', position: 4, name: blog.title, item: articleUrl },
        ],
      },
    ];

    if (blog.faqs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: blog.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      });
    }

    return {
      title: blog.metaTitle || `${blog.title} | Online Manipal`,
      description: blog.metaDescription || blog.excerpt,
      canonical: articleUrl,
      robots: isUnpublished ? 'noindex,nofollow' : blog.robots || 'index,follow',
      ogTitle: blog.ogTitle || blog.metaTitle || blog.title,
      ogDescription: blog.ogDescription || blog.metaDescription || blog.excerpt,
      ogImage: blog.ogImage || blog.featuredImage,
      ogType: 'article' as const,
      jsonLd: schemas,
    };
  }, [blog, previewId]);

  useDocumentSeo(seoConfig);

  if (loading) {
    return (
      <div className="pt-32 pb-20 max-w-4xl mx-auto px-4">
        <div className="h-10 bg-neutral-100 rounded-xl w-2/3 animate-pulse mb-4" />
        <div className="h-72 bg-neutral-100 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (notFound || !blog) {
    return (
      <div className="pt-32 pb-24 max-w-2xl mx-auto px-4 text-center">
        <h1 className="font-serif text-3xl font-semibold text-neutral-950">Article Not Found</h1>
        <p className="mt-3 text-sm text-neutral-600">
          This article may have been moved, unpublished, or the URL may be incorrect.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/blogs/')}
            className="px-6 py-2.5 bg-[#F26522] text-white text-sm font-semibold rounded-full hover:bg-[#D95212]"
          >
            Browse All Blogs
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-6 py-2.5 bg-white border border-neutral-300 text-neutral-900 text-sm font-semibold rounded-full"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const readMins = estimateReadingTimeMinutes(blog.contentHtml);

  return (
    <div className="pt-28 pb-16 bg-white min-h-screen">
      {previewId && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-semibold text-amber-900 mb-6">
          Admin Preview Mode ({blog.status.toUpperCase()}) · Robots set to noindex, nofollow ·{' '}
          <button
            type="button"
            onClick={() => onNavigate(`/admin/blog-editor/${blog.id}`)}
            className="underline ml-1"
          >
            Return to Editor
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="text-xs text-neutral-500 flex items-center flex-wrap gap-2 mb-6">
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
            className="hover:text-[#D95212]"
          >
            Blogs
          </a>
          <span>/</span>
          <a
            href={`/blogs/category/${blog.categorySlug}/`}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(`/blogs/category/${blog.categorySlug}/`);
            }}
            className="hover:text-[#D95212]"
          >
            {blog.categoryName}
          </a>
          <span>/</span>
          <span className="text-neutral-900 font-medium line-clamp-1">{blog.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Main Article Column */}
          <article className="lg:col-span-8">
            <div className="flex items-center gap-3 flex-wrap text-xs font-medium text-neutral-500 mb-3">
              <a
                href={`/blogs/category/${blog.categorySlug}/`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/blogs/category/${blog.categorySlug}/`);
                }}
                className="text-[#D95212] font-semibold uppercase tracking-wide"
              >
                {blog.categoryName}
              </a>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                {formatReadableDate(blog.publishedAt || blog.createdAt)}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {readMins} min read
              </span>
            </div>

            <h1 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[42px] text-neutral-950 leading-[1.18] tracking-tight">
              {blog.title}
            </h1>

            {blog.excerpt && (
              <p className="mt-4 text-base sm:text-lg text-neutral-600 leading-relaxed">
                {blog.excerpt}
              </p>
            )}

            {/* Author Row */}
            <div className="mt-6 pb-6 border-b border-neutral-200 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 text-[#D95212] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-neutral-950">{blog.authorName}</div>
                  <div className="text-xs text-neutral-500">{blog.authorRole}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenApplyWithBlog(blog.title, blog.slug)}
                className="px-5 py-2 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold transition-colors"
              >
                Apply Now
              </button>
            </div>

            {/* Featured Image */}
            {blog.featuredImage && (
              <div className="mt-7 rounded-3xl overflow-hidden border border-neutral-200/80 aspect-[16/9] bg-neutral-100">
                <SafeImage
                  src={blog.featuredImage}
                  alt={blog.featuredImageAlt || blog.title}
                  title={blog.featuredImageTitle || blog.title}
                  fallbackTitle={blog.title}
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Mobile TOC */}
            {toc.length > 0 && (
              <div className="lg:hidden mt-7 bg-neutral-50 border border-neutral-200 rounded-2xl p-5">
                <div className="flex items-center gap-2 font-serif font-semibold text-base text-neutral-950 mb-3">
                  <List className="w-4 h-4 text-[#F26522]" aria-hidden="true" />
                  <span>Table of Contents</span>
                </div>
                <ul className="space-y-2 text-sm">
                  {toc.map((item) => (
                    <li
                      key={item.id}
                      className={item.level === 3 ? 'pl-4' : item.level === 4 ? 'pl-8' : ''}
                    >
                      <a
                        href={`#${item.id}`}
                        className="text-neutral-700 hover:text-[#D95212] transition-colors"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Article Body + Inline Blocks */}
            <div className="mt-8 space-y-6">
              {contentSegments.map((seg, idx) => {
                if (seg.type === 'cta') {
                  return (
                    <div
                      key={`cta-${idx}`}
                      className="my-8 rounded-2xl bg-gradient-to-r from-[#17171A] to-[#26262B] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-sm"
                    >
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-300 mb-1.5">
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Online Manipal Admissions</span>
                        </div>
                        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white">
                          {blog.ctaHeading || 'Explore UGC-Entitled Online Degrees'}
                        </h3>
                        <p className="mt-1.5 text-sm text-neutral-300 max-w-xl">
                          {blog.ctaDescription ||
                            'Scholarships up to 30% & zero-cost EMI options across MAHE, MUJ & SMU.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenApplyWithBlog(blog.title, blog.slug)}
                        className="px-6 py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {seg.ctaText || blog.ctaButtonText || 'Apply Now'}
                      </button>
                    </div>
                  );
                }

                if (seg.type === 'form') {
                  return (
                    <div key={`form-${idx}`} className="my-8">
                      <GlobalAdmissionForm
                        variant="cms-apply-card"
                        sourceType="blog"
                        formName={`blog_embedded_lead_form_${idx}`}
                        sourcePage={`/blogs/${blog.slug}/`}
                        sourceBlogTitle={blog.title}
                        sourceBlogSlug={blog.slug}
                        cardHeading={seg.formHeadline || blog.ctaHeading || 'Get Free Counseling'}
                        cardSubtitle={
                          seg.hasCustomSubtext
                            ? seg.formSubtext
                            : blog.ctaDescription ||
                              'Fill the form and our team will call you back'
                        }
                        submitLabel={seg.ctaText || blog.ctaButtonText || 'Apply Now'}
                      />
                    </div>
                  );
                }

                return (
                  <div
                    key={`html-${idx}`}
                    className="prose prose-neutral max-w-none text-neutral-700
                      [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:sm:text-3xl [&_h2]:font-semibold [&_h2]:text-neutral-950 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:scroll-mt-28
                      [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-neutral-900 [&_h3]:mt-6 [&_h3]:mb-2.5 [&_h3]:scroll-mt-28
                      [&_h4]:font-semibold [&_h4]:text-lg [&_h4]:text-neutral-900 [&_h4]:mt-5 [&_h4]:mb-2 [&_h4]:scroll-mt-28
                      [&_p]:text-[15.5px] [&_p]:sm:text-base [&_p]:text-neutral-700 [&_p]:leading-[1.78] [&_p]:mb-4
                      [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:my-4 [&_ul]:text-neutral-700
                      [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:my-4 [&_ol]:text-neutral-700
                      [&_blockquote]:border-l-4 [&_blockquote]:border-[#F26522] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:my-5 [&_blockquote]:italic [&_blockquote]:text-neutral-700 [&_blockquote]:bg-orange-50/40
                      [&_a]:text-[#D95212] [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2
                      [&_table]:w-full [&_table]:border-collapse [&_table]:my-5 [&_th]:bg-neutral-100 [&_th]:text-left [&_th]:p-3 [&_th]:border [&_th]:border-neutral-200 [&_td]:p-3 [&_td]:border [&_td]:border-neutral-200
                      [&_img]:rounded-2xl [&_img]:my-5 [&_img]:max-w-full"
                    dangerouslySetInnerHTML={{ __html: seg.html || '' }}
                  />
                );
              })}
            </div>

            {/* Bottom CTA Banner */}
            {blog.ctaEnabled && (
              <div className="mt-10 rounded-3xl bg-[#FFF4EE] border border-orange-200 p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-neutral-950">
                    {blog.ctaHeading}
                  </h2>
                  <p className="mt-1.5 text-sm text-neutral-700 max-w-xl">{blog.ctaDescription}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenApplyWithBlog(blog.title, blog.slug)}
                  className="px-7 py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm"
                >
                  {blog.ctaButtonText || 'Apply Now'}
                </button>
              </div>
            )}

            {/* Inline Blog Lead Form (when enabled and not already manually placed) */}
            {blog.inlineFormEnabled && !contentSegments.some((s) => s.type === 'form') && (
              <div className="mt-8">
                <GlobalAdmissionForm
                  variant="cms-apply-card"
                  sourceType="blog"
                  formName="blog_bottom_admission_form"
                  sourcePage={`/blogs/${blog.slug}/`}
                  sourceBlogTitle={blog.title}
                  sourceBlogSlug={blog.slug}
                  cardHeading={blog.ctaHeading || `Apply for ${blog.categoryName}`}
                  cardSubtitle={
                    blog.ctaDescription ||
                    'Get fee structure, program curriculum & scholarship eligibility from our admissions team.'
                  }
                  submitLabel={blog.ctaButtonText || 'Apply Now'}
                />
              </div>
            )}

            {/* FAQ Accordion */}
            {blog.faqs.length > 0 && (
              <section className="mt-12 pt-8 border-t border-neutral-200">
                <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 mb-5">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-3">
                  {blog.faqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className="bg-neutral-50 border border-neutral-200/80 rounded-2xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          aria-expanded={isOpen}
                          className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-neutral-100/70"
                        >
                          <span className="font-serif font-medium text-base text-neutral-950">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-neutral-600 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-4 pt-1 text-sm text-neutral-700 leading-relaxed bg-white border-t border-neutral-200/60">
                            {faq.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Author Card */}
            <div className="mt-10 bg-neutral-50 border border-neutral-200 rounded-2xl p-6 flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-orange-100 text-[#D95212] flex items-center justify-center shrink-0">
                <User className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#D95212] uppercase tracking-wide">
                  About the Author
                </div>
                <div className="font-serif font-semibold text-lg text-neutral-950 mt-0.5">
                  {blog.authorName}
                </div>
                <div className="text-xs text-neutral-500">{blog.authorRole}</div>
                {blog.authorBio && (
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{blog.authorBio}</p>
                )}
              </div>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => onNavigate('/blogs/')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-700 hover:text-[#D95212]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to all Online Manipal articles</span>
              </button>
            </div>
          </article>

          {/* Sticky Right Sidebar: TOC + Quick Apply CTA */}
          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
            {toc.length > 0 && (
              <div className="hidden lg:block bg-neutral-50 border border-neutral-200/90 rounded-2xl p-6">
                <div className="flex items-center gap-2 font-serif font-semibold text-lg text-neutral-950 mb-3">
                  <List className="w-4 h-4 text-[#F26522]" aria-hidden="true" />
                  <span>Table of Contents</span>
                </div>
                <nav aria-label="Article table of contents">
                  <ul className="space-y-2 text-sm">
                    {toc.map((item) => (
                      <li
                        key={item.id}
                        className={item.level === 3 ? 'pl-4 text-[13px]' : item.level === 4 ? 'pl-7 text-xs' : ''}
                      >
                        <a
                          href={`#${item.id}`}
                          className="text-neutral-700 hover:text-[#D95212] transition-colors block py-0.5"
                        >
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            )}

            <div className="bg-neutral-950 text-white rounded-2xl p-6 space-y-4">
              <div className="text-xs font-semibold text-orange-400 uppercase tracking-wider">
                2026 Admissions Open
              </div>
              <h3 className="font-serif text-xl font-semibold leading-snug">
                UGC-Entitled Degrees from MAHE, MUJ &amp; SMU
              </h3>
              <ul className="space-y-2 text-xs text-neutral-300">
                <li>• 100% online flexible live &amp; recorded classes</li>
                <li>• Scholarships up to 30% &amp; zero-cost EMI</li>
                <li>• Dedicated career &amp; placement support</li>
              </ul>
              <button
                type="button"
                onClick={() => onOpenApplyWithBlog(blog.title, blog.slug)}
                className="w-full py-3 rounded-full bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold transition-colors"
              >
                Apply Now
              </button>
            </div>
          </aside>
        </div>

        {/* Related Blogs */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-neutral-200">
            <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-neutral-950 mb-6">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((rel) => (
                <article
                  key={rel.id}
                  className="bg-white border border-neutral-200/90 rounded-2xl overflow-hidden hover:shadow-sm transition-shadow"
                >
                  <a
                    href={`/blogs/${rel.slug}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/blogs/${rel.slug}/`);
                    }}
                    className="block"
                  >
                    <div className="aspect-[16/10] bg-neutral-100 overflow-hidden">
                      <SafeImage
                        src={rel.featuredImage}
                        alt={rel.featuredImageAlt || rel.title}
                        fallbackTitle={rel.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-xs font-semibold text-[#D95212]">{rel.categoryName}</div>
                      <h3 className="mt-2 font-serif font-semibold text-lg text-neutral-950 leading-snug line-clamp-2">
                        {rel.title}
                      </h3>
                      <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-neutral-700">
                        Read More <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                    </div>
                  </a>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
