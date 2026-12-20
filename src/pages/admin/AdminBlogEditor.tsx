import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Folder,
  Heading,
  HelpCircle,
  Hourglass,
  Image as ImageIcon,
  Link2,
  ListOrdered,
  PenTool,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  UploadCloud,
  UserCheck,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { RichTextEditor } from '../../components/RichTextEditor';
import { SafeImage } from '../../components/BrandElements';
import { GlobalAdmissionForm } from '../../components/GlobalAdmissionForm';
import { adminCmsApi } from '../../services/cmsApi';
import type {
  BlogAuthor,
  BlogCategory,
  BlogStatus,
  FaqEntry,
  MediaAsset,
} from '../../types/cms';
import {
  analyzeBlogSeo,
  extractTocAndInjectHeadingIds,
  slugify,
} from '../../utils/seoHelpers';

interface AdminBlogEditorProps {
  blogId?: string;
  onNavigate: (path: string) => void;
  onBlogCreated?: (blogId: string) => void;
  onBlogsMutated?: () => void;
}

export function AdminBlogEditor({ blogId, onNavigate, onBlogCreated, onBlogsMutated }: AdminBlogEditorProps) {
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [authors, setAuthors] = useState<BlogAuthor[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugLocked, setSlugLocked] = useState(false);
  const [excerpt, setExcerpt] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [status, setStatus] = useState<BlogStatus>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [selectedExtraCatIds, setSelectedExtraCatIds] = useState<string[]>([]);
  const [authorId, setAuthorId] = useState('');
  const [tagsList, setTagsList] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');

  const [featuredImage, setFeaturedImage] = useState('');
  const [featuredImageAlt, setFeaturedImageAlt] = useState('');
  const [featuredImageTitle, setFeaturedImageTitle] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [robots, setRobots] = useState<'index,follow' | 'noindex,nofollow'>('index,follow');
  const [ogTitle, setOgTitle] = useState('');
  const [ogDescription, setOgDescription] = useState('');
  const [ogImage, setOgImage] = useState('');
  const [showAdvancedSeo, setShowAdvancedSeo] = useState(false);

  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [ctaEnabled, setCtaEnabled] = useState(true);
  const [ctaHeading, setCtaHeading] = useState('Apply for Online Manipal');
  const [ctaDescription, setCtaDescription] = useState(
    'Get fee structure, curriculum brochure & scholarship eligibility from our admissions team.'
  );
  const [ctaButtonText, setCtaButtonText] = useState('Apply Now');
  const [inlineFormEnabled, setInlineFormEnabled] = useState(true);

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingAuthor, setAddingAuthor] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState('');
  const [newAuthorRole, setNewAuthorRole] = useState('Academic Advisor');

  const [savedId, setSavedId] = useState<string | undefined>(blogId);
  const loadedBlogIdRef = useRef<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(blogId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [notice, setNotice] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [mediaModalCallback, setMediaModalCallback] = useState<
    ((url: string, alt?: string) => void) | null
  >(null);

  const faqSectionRef = useRef<HTMLDivElement>(null);
  const scheduleInputRef = useRef<HTMLInputElement>(null);
  const featuredFileInputRef = useRef<HTMLInputElement>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mediaModalCallback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMediaModalCallback(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mediaModalCallback]);

  useEffect(() => {
    Promise.all([
      adminCmsApi.getCategories(),
      adminCmsApi.getAuthors(),
      adminCmsApi.getMedia(),
      adminCmsApi.getSettings(),
    ])
      .then(([cRes, aRes, mRes, sRes]) => {
        setCategories(cRes.categories);
        setAuthors(aRes.authors);
        setMediaAssets(mRes.media);
        if (!blogId) {
          if (cRes.categories[0]) setCategoryId((prev) => prev || cRes.categories[0].id);
          if (aRes.authors[0]) setAuthorId((prev) => prev || aRes.authors[0].id);
          if (sRes?.settings) {
            setCtaHeading((prev) =>
              prev === 'Apply for Online Manipal' && sRes.settings.defaultBlogCtaHeading
                ? sRes.settings.defaultBlogCtaHeading
                : prev
            );
            setCtaDescription((prev) =>
              prev ===
                'Get fee structure, curriculum brochure & scholarship eligibility from our admissions team.' &&
              sRes.settings.defaultBlogCtaDescription
                ? sRes.settings.defaultBlogCtaDescription
                : prev
            );
            setCtaButtonText((prev) =>
              prev === 'Apply Now' && sRes.settings.defaultBlogCtaButton
                ? sRes.settings.defaultBlogCtaButton
                : prev
            );
          }
        }
      })
      .catch(() => {});
  }, [blogId]);

  useEffect(() => {
    if (blogId && blogId === loadedBlogIdRef.current) {
      return;
    }
    setSavedId(blogId);
    setLoadError(null);
    if (!blogId) {
      loadedBlogIdRef.current = undefined;
      setTitle('');
      setSlug('');
      setSlugLocked(false);
      setExcerpt('');
      setContentHtml('');
      setStatus('draft');
      setScheduledAt('');
      setTagsList([]);
      setTagDraft('');
      setSelectedExtraCatIds([]);
      setFeaturedImage('');
      setFeaturedImageAlt('');
      setFeaturedImageTitle('');
      setMetaTitle('');
      setMetaDescription('');
      setFocusKeyword('');
      setPrimaryKeyword('');
      setCanonicalUrl('');
      setRobots('index,follow');
      setOgTitle('');
      setOgDescription('');
      setOgImage('');
      setFaqs([]);
      setCtaEnabled(true);
      setInlineFormEnabled(true);
      setNotice(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    adminCmsApi
      .getBlog(blogId)
      .then((res) => {
        if (!active) return;
        const b = res.blog;
        loadedBlogIdRef.current = b.id;
        setTitle(b.title);
        setSlug(b.slug);
        setSlugLocked(true);
        setExcerpt(b.excerpt);
        setContentHtml(b.contentHtml);
        setStatus(b.status);
        setScheduledAt(b.scheduledAt ? b.scheduledAt.slice(0, 16) : '');
        setCategoryId(b.categoryId);
        setAuthorId(b.authorId);
        setTagsList(b.tags || []);
        setFeaturedImage(b.featuredImage);
        setFeaturedImageAlt(b.featuredImageAlt);
        setFeaturedImageTitle(b.featuredImageTitle);
        setMetaTitle(b.metaTitle);
        setMetaDescription(b.metaDescription);
        setFocusKeyword(b.focusKeyword);
        setPrimaryKeyword(
          (b.focusKeyword || '')
            .split(/[,;\n]+/)[0]
            ?.trim() || ''
        );
        setCanonicalUrl(b.canonicalUrl);
        setRobots(b.robots);
        setOgTitle(b.ogTitle);
        setOgDescription(b.ogDescription);
        setOgImage(b.ogImage);
        setFaqs(b.faqs || []);
        setCtaEnabled(b.ctaEnabled);
        setCtaHeading(b.ctaHeading);
        setCtaDescription(b.ctaDescription);
        setCtaButtonText(b.ctaButtonText);
        setInlineFormEnabled(b.inlineFormEnabled);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Unable to load article.';
        setLoadError(msg);
        setNotice({
          type: 'err',
          text: msg,
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [blogId, reloadNonce]);

  // Restore extra category checkboxes from tags if any tag matches an existing category
  useEffect(() => {
    if (!categories.length || !tagsList.length) return;
    const matchedIds = categories
      .filter((c) => c.id !== categoryId && tagsList.includes(c.name))
      .map((c) => c.id);
    if (matchedIds.length > 0) {
      setSelectedExtraCatIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
    }
  }, [categories, categoryId, tagsList]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugLocked && !savedId) {
      setSlug(slugify(val));
    }
  };

  const handleUploadImageAsset = (
    file: File,
    onSuccess: (asset: MediaAsset) => void
  ) => {
    if (file.size > 5 * 1024 * 1024) {
      setNotice({ type: 'err', text: 'Image must be smaller than 5 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      try {
        const res = await adminCmsApi.uploadMedia({
          filename: file.name,
          dataUrl: reader.result,
          alt: featuredImageAlt || title || file.name,
          title: featuredImageTitle || title || file.name,
        });
        setMediaAssets((prev) => [res.asset, ...prev]);
        onSuccess(res.asset);
      } catch (err) {
        setNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Image upload failed.',
        });
      }
    };
    reader.onerror = () => {
      setNotice({ type: 'err', text: 'Could not read the selected image file.' });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadFeaturedFile = (file: File) => {
    handleUploadImageAsset(file, (asset) => {
      setFeaturedImage(asset.url);
      setOgImage((prev) =>
        !prev || prev === featuredImage || prev.startsWith('/src/assets/images/')
          ? asset.url
          : prev
      );
      if (!featuredImageAlt) setFeaturedImageAlt(asset.alt);
      setNotice({ type: 'ok', text: 'Featured image uploaded to Media Library.' });
    });
  };

  const handleAddTag = (raw: string) => {
    const pieces = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (pieces.length === 0) {
      setTagDraft('');
      return;
    }
    setTagsList((prev) => {
      const next = [...prev];
      for (const p of pieces) {
        if (!next.includes(p)) next.push(p);
      }
      return next;
    });
    setTagDraft('');
  };

  const handleQuickCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) return;
    try {
      const res = await adminCmsApi.createCategory({
        name: trimmed,
        description: `${trimmed} articles and admission guides for Online Manipal.`,
      });
      setCategories((prev) => [...prev, res.category]);
      setCategoryId(res.category.id);
      setNewCategoryName('');
      setAddingCategory(false);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add category.',
      });
    }
  };

  const handleQuickCreateAuthor = async () => {
    const trimmed = newAuthorName.trim();
    if (trimmed.length < 2) return;
    try {
      const res = await adminCmsApi.createAuthor({
        name: trimmed,
        role: newAuthorRole.trim() || 'Academic Advisor',
        bio: `Contributes guides and insights for Online Manipal learners.`,
        avatarUrl: '',
        email: 'editorial@onlinemanipal.edu',
      });
      setAuthors((prev) => [...prev, res.author]);
      setAuthorId(res.author.id);
      setNewAuthorName('');
      setAddingAuthor(false);
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add author.',
      });
    }
  };

  const { toc } = useMemo(() => extractTocAndInjectHeadingIds(contentHtml), [contentHtml]);
  const effectiveKeyword = focusKeyword || primaryKeyword;
  const seo = useMemo(
    () =>
      analyzeBlogSeo({
        title,
        slug,
        metaTitle,
        metaDescription,
        focusKeyword: effectiveKeyword,
        contentHtml,
        featuredImage,
        featuredImageAlt,
        faqCount: faqs.length,
      }),
    [
      title,
      slug,
      metaTitle,
      metaDescription,
      effectiveKeyword,
      contentHtml,
      featuredImage,
      featuredImageAlt,
      faqs.length,
    ]
  );

  const saveArticle = async (overrideStatus?: BlogStatus) => {
    const targetStatus = overrideStatus ?? status;
    if (title.trim().length < 3) {
      setNotice({ type: 'err', text: 'Blog Title (H1) must be at least 3 characters.' });
      return;
    }
    const finalSlug = slugify(slug || title);
    if (!finalSlug || finalSlug.length < 2) {
      setNotice({ type: 'err', text: 'Please enter a valid URL slug (at least 2 characters).' });
      return;
    }
    const plainBody = contentHtml.replace(/<[^>]+>/g, ' ').trim();
    const hasEmbedded = /data-cms-block=/i.test(contentHtml) || /<img\b/i.test(contentHtml);
    if (!plainBody && !hasEmbedded) {
      setNotice({ type: 'err', text: 'Please add blog content before saving.' });
      return;
    }
    if (
      canonicalUrl.trim() &&
      !/^(https?:\/\/|\/(?![/\\]))/i.test(canonicalUrl.trim())
    ) {
      setNotice({
        type: 'err',
        text: 'Canonical URL must start with https://, http://, or a safe /path.',
      });
      return;
    }
    if (targetStatus === 'scheduled' && !scheduledAt) {
      setStatus('scheduled');
      setNotice({
        type: 'err',
        text: 'Select a publish date and time under Publish Settings to schedule this post.',
      });
      window.setTimeout(() => scheduleInputRef.current?.focus(), 60);
      return;
    }

    setSaving(true);
    setNotice(null);

    const extraCategoryNames = categories
      .filter((c) => selectedExtraCatIds.includes(c.id) && c.id !== categoryId)
      .map((c) => c.name);
    const mergedTags = Array.from(new Set([...tagsList, ...extraCategoryNames]));

    const payload = {
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim(),
      contentHtml,
      status: targetStatus,
      scheduledAt:
        targetStatus === 'scheduled' && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : null,
      categoryId: categoryId || categories[0]?.id || '',
      tags: mergedTags,
      authorId: authorId || authors[0]?.id || '',
      featuredImage: featuredImage.trim(),
      featuredImageAlt: featuredImageAlt.trim(),
      featuredImageTitle: featuredImageTitle.trim(),
      metaTitle: metaTitle.trim() || title.trim(),
      metaDescription: metaDescription.trim() || excerpt.trim(),
      focusKeyword: (focusKeyword || primaryKeyword).trim(),
      canonicalUrl: canonicalUrl.trim(),
      robots,
      ogTitle: ogTitle.trim(),
      ogDescription: ogDescription.trim(),
      ogImage: ogImage.trim(),
      faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
      ctaEnabled,
      ctaHeading: ctaHeading.trim(),
      ctaDescription: ctaDescription.trim(),
      ctaButtonText: ctaButtonText.trim() || 'Apply Now',
      inlineFormEnabled,
    };

    try {
      const wasNew = !savedId;
      const res = savedId
        ? await adminCmsApi.updateBlog(savedId, payload)
        : await adminCmsApi.createBlog(payload);
      loadedBlogIdRef.current = res.blog.id;
      setSavedId(res.blog.id);
      setSlug(res.blog.slug);
      setStatus(res.blog.status);
      if (wasNew) {
        onBlogCreated?.(res.blog.id);
      }
      onBlogsMutated?.();
      const baseText =
        res.blog.status === 'published'
          ? `Published live at /blogs/${res.blog.slug}/`
          : `Saved (${res.blog.status.replace('_', ' ')})`;

      if (res.cloudSync && !res.cloudSync.synced) {
        setNotice({
          type: 'warn',
          text: `${baseText} locally only — permanent cloud save failed (${res.cloudSync.reason || 'check SUPABASE_SERVICE_ROLE_KEY on Render'}).`,
        });
      } else {
        setNotice({ type: 'ok', text: `${baseText} and permanently saved to cloud.` });
      }
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save article.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-sm text-slate-500">Loading editor...</div>;
  }

  if (loadError) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-8 bg-white border border-slate-200 rounded-2xl text-center space-y-4">
        <h2 className="font-serif font-semibold text-xl text-slate-950">Could not open article</h2>
        <p className="text-sm text-slate-600">{loadError}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="px-4 py-2 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin/blogs')}
            className="px-4 py-2 rounded-full border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50"
          >
            Back to All Blogs
          </button>
        </div>
      </div>
    );
  }

  const metaTitleLen = metaTitle.length;
  const metaDescLen = metaDescription.length;
  const metaTitlePct = Math.min(100, Math.round((metaTitleLen / 60) * 100));
  const metaDescPct = Math.min(100, Math.round((metaDescLen / 250) * 100));

  return (
    <div className="min-h-full bg-[#F4F6F9]">
      {/* Sticky Sub-Header Action Bar matching screenshot */}
      <div className="sticky top-16 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/admin/blogs')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>All Blogs</span>
          </button>
          <span className="text-sm text-slate-400 truncate">
            {savedId ? `Saved · ${status.replace('_', ' ')}` : 'Not saved yet'}
          </span>
          {savedId && (
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  status === 'published' ? `/blogs/${slug}/` : `/admin/preview/${savedId}`
                )
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" /> Preview
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveArticle('draft')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 transition-colors"
          >
            <FileText className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveArticle('pending_review')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-400 bg-white hover:bg-amber-50 text-xs sm:text-sm font-semibold text-amber-600 transition-colors"
          >
            <Hourglass className="w-4 h-4" aria-hidden="true" />
            <span>Submit for Review</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveArticle('published')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{status === 'published' ? 'Update' : 'Publish'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        {notice && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-4 ${
              notice.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : notice.type === 'warn'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline ml-4 shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {/* Two-Column CMS Editor Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT MAIN COLUMN */}
          <div className="xl:col-span-8 space-y-5">
            {/* Card 1: Blog Title & Excerpt */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Heading className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">Blog Title &amp; Excerpt</h2>
              </div>

              <div className="p-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="blog-title-input"
                      className="text-sm font-semibold text-slate-800"
                    >
                      Blog Title (H1) <span className="text-[#DC2626]">*</span>
                    </label>
                    <span className="text-xs font-semibold text-amber-600 tabular-nums">
                      {title.length}/70
                    </span>
                  </div>
                  <input
                    id="blog-title-input"
                    type="text"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Enter blog title (displays as H1 on page)"
                    className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    This will be rendered as the main <strong className="text-slate-700">H1</strong> heading on the blog page.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="blog-excerpt-input"
                      className="text-sm font-semibold text-slate-800"
                    >
                      Short Description / Excerpt <span className="text-[#DC2626]">*</span>
                    </label>
                    <span className="text-xs font-semibold text-amber-600 tabular-nums">
                      {excerpt.length}/250
                    </span>
                  </div>
                  <textarea
                    id="blog-excerpt-input"
                    rows={3}
                    value={excerpt}
                    onChange={(e) => setExcerpt(e.target.value)}
                    placeholder="A brief summary shown in blog listing and meta description..."
                    className="w-full px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                </div>
              </div>
            </section>

            {/* Card 2: Feature Image */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ImageIcon className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-bold text-[15px] text-slate-900">Feature Image</h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setMediaModalCallback(() => (url: string, alt?: string) => {
                      setFeaturedImage(url);
                      setOgImage((prev) =>
                        !prev || prev === featuredImage || prev.startsWith('/src/assets/images/')
                          ? url
                          : prev
                      );
                      if (alt && !featuredImageAlt) setFeaturedImageAlt(alt);
                    })
                  }
                  className="text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  Choose from Media Library
                </button>
              </div>

              <div className="p-5 space-y-4">
                <input
                  ref={featuredFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) handleUploadFeaturedFile(f);
                  }}
                />

                {featuredImage ? (
                  <div className="space-y-3">
                    <div className="aspect-[1200/628] max-h-64 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                      <SafeImage
                        src={featuredImage}
                        alt={featuredImageAlt || title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 truncate max-w-md">{featuredImage}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => featuredFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Replace Image
                        </button>
                        <button
                          type="button"
                          onClick={() => setFeaturedImage('')}
                          className="px-3 py-1.5 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) handleUploadFeaturedFile(f);
                    }}
                    onClick={() => featuredFileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        featuredFileInputRef.current?.click();
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl px-6 py-10 text-center cursor-pointer transition-colors ${
                      dragActive
                        ? 'border-[#DC2626] bg-red-50/40'
                        : 'border-slate-300 bg-white hover:border-slate-400'
                    }`}
                  >
                    <UploadCloud className="w-10 h-10 text-slate-300 mx-auto mb-3" aria-hidden="true" />
                    <div className="text-sm font-medium text-slate-600">
                      Drag &amp; drop image or{' '}
                      <span className="text-[#DC2626] font-semibold hover:underline">browse</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      JPG, WebP · Max 5MB · Recommended 1200×628px
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Image Alt Text <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="text"
                      value={featuredImageAlt}
                      onChange={(e) => setFeaturedImageAlt(e.target.value)}
                      placeholder="Describe the image for SEO & accessibility"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Image Title <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={featuredImageTitle}
                      onChange={(e) => setFeaturedImageTitle(e.target.value)}
                      placeholder="Image title attribute"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Card 3: Blog Content */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <PenTool className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-bold text-[15px] text-slate-900">Blog Content</h2>
                </div>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {toc.length} headings
                </span>
              </div>
              <div className="p-5">
                <RichTextEditor
                  value={contentHtml}
                  onChange={setContentHtml}
                  sourceBlogTitle={title}
                  sourceBlogSlug={slug}
                  onOpenMediaPicker={(cb) => setMediaModalCallback(() => cb)}
                  onLeadFormCreated={({ headline, subtext, buttonText }) => {
                    setCtaHeading((prev) => (prev.trim() ? prev : headline));
                    setCtaDescription((prev) => (prev.trim() ? prev : subtext));
                    setCtaButtonText((prev) => (prev.trim() ? prev : buttonText));
                  }}
                  onInsertFaqSection={() => {
                    setFaqs((prev) => [
                      ...prev,
                      { id: `faq-${Date.now()}`, question: '', answer: '' },
                    ]);
                    window.setTimeout(() => {
                      faqSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 60);
                  }}
                />
              </div>
            </section>

            {/* Card 4: FAQ Schema Builder */}
            <section
              ref={faqSectionRef}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-bold text-[15px] text-slate-900">
                    FAQ Schema Builder ({faqs.length})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFaqs((prev) => [
                      ...prev,
                      { id: `faq-${Date.now()}`, question: '', answer: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add FAQ
                </button>
              </div>
              <div className="p-5 space-y-3">
                {faqs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Add frequently asked questions to auto-generate Google FAQ rich snippets on the blog page.
                  </p>
                ) : (
                  faqs.map((faq, idx) => (
                    <div
                      key={faq.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">FAQ #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => setFaqs((prev) => prev.filter((f) => f.id !== faq.id))}
                          className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Remove
                        </button>
                      </div>
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((f) =>
                              f.id === faq.id ? { ...f, question: e.target.value } : f
                            )
                          )
                        }
                        placeholder="Question (e.g. Is Online MBA from Manipal UGC-entitled?)"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        value={faq.answer}
                        onChange={(e) =>
                          setFaqs((prev) =>
                            prev.map((f) => (f.id === faq.id ? { ...f, answer: e.target.value } : f))
                          )
                        }
                        placeholder="Clear, factual answer..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Card 5: Embedded Apply Now Lead Form Settings & Preview (Dark Navy Card) */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-bold text-[15px] text-slate-900">
                    Blog Apply Now Lead Form (Syncs to Supabase)
                  </h2>
                </div>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap gap-6 text-sm text-slate-700">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inlineFormEnabled}
                      onChange={(e) => setInlineFormEnabled(e.target.checked)}
                      className="accent-[#DC2626] w-4 h-4"
                    />
                    <span>Show Dark Navy Apply Now Form on Blog Page</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ctaEnabled}
                      onChange={(e) => setCtaEnabled(e.target.checked)}
                      className="accent-[#DC2626] w-4 h-4"
                    />
                    <span>Show Bottom Apply Now CTA Banner</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={ctaHeading}
                    onChange={(e) => setCtaHeading(e.target.value)}
                    placeholder="Form Heading (e.g. Apply for Online Manipal)"
                    className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={ctaButtonText}
                    onChange={(e) => setCtaButtonText(e.target.value)}
                    placeholder="Button Text (e.g. Apply Now)"
                    className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <input
                  type="text"
                  value={ctaDescription}
                  onChange={(e) => setCtaDescription(e.target.value)}
                  placeholder="Form Subtitle"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
                />

                {inlineFormEnabled && (
                  <div className="pt-2">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Live Blog Apply Form Preview
                    </div>
                    <GlobalAdmissionForm
                      variant="cms-apply-card"
                      sourceType="blog"
                      formName="cms_editor_preview_form"
                      sourcePage={slug ? `/blogs/${slug}/` : '/blogs/'}
                      sourceBlogTitle={title || undefined}
                      sourceBlogSlug={slug || undefined}
                      cardHeading={ctaHeading || 'Apply for Online Manipal'}
                      cardSubtitle={ctaDescription}
                      submitLabel={ctaButtonText || 'Apply Now'}
                    />
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT SIDEBAR COLUMN */}
          <aside className="xl:col-span-4 space-y-5">
            {/* Sidebar Card 1: SEO & Meta */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Search className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-bold text-[15px] text-slate-900">SEO &amp; Meta</h2>
                </div>
                <span
                  className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded ${
                    seo.score >= 80
                      ? 'bg-emerald-50 text-emerald-700'
                      : seo.score >= 55
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {seo.score}/100
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-semibold text-slate-800">
                      Meta Title <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        metaTitleLen > 65
                          ? 'text-red-600'
                          : metaTitleLen >= 45
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {metaTitleLen}/60
                    </span>
                  </div>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="SEO title (60 chars ideal)"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full transition-all ${
                        metaTitleLen > 65 ? 'bg-red-500' : metaTitleLen >= 40 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${metaTitlePct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">60 characters ideal for Google display.</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-semibold text-slate-800">
                      Meta Description <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        metaDescLen > 165
                          ? 'text-amber-600'
                          : metaDescLen >= 120
                            ? 'text-emerald-600'
                            : 'text-amber-600'
                      }`}
                    >
                      {metaDescLen}/165
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="120–160 chars ideal for Google search snippet & click-through rate."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <div className="w-full h-1 bg-slate-200 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-all ${
                        metaDescLen > 250 ? 'bg-red-500' : metaDescLen >= 120 ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${metaDescPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-sm font-semibold text-slate-800">
                      Focus Keywords <span className="text-[#DC2626]">*</span>
                    </label>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        focusKeyword.length > 500 ? 'text-red-600' : 'text-slate-400'
                      }`}
                    >
                      {focusKeyword.length}/500
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={500}
                    value={focusKeyword}
                    onChange={(e) => {
                      const next = e.target.value;
                      setFocusKeyword(next);
                      const first = next.split(/[,;\n]+/)[0]?.trim() || '';
                      setPrimaryKeyword(first);
                    }}
                    placeholder="e.g. online manipal ugc approval, online manipal degree valid"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Separate multiple keywords with commas. All keywords are analyzed in SEO checks.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Primary Keyword{' '}
                    <span className="text-slate-400 font-normal">(Main SEO Target)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={primaryKeyword}
                    onChange={(e) => {
                      const main = e.target.value;
                      setPrimaryKeyword(main);
                      const extras = focusKeyword
                        .split(/[,;\n]+/)
                        .slice(1)
                        .map((s) => s.trim())
                        .filter(Boolean);
                      setFocusKeyword(
                        [main.trim(), ...extras].filter(Boolean).join(', ')
                      );
                    }}
                    placeholder="Main target keyword phrase"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowAdvancedSeo((s) => !s)}
                  className="text-xs font-semibold text-[#DC2626] hover:underline"
                >
                  {showAdvancedSeo ? 'Hide SEO Checklist & Canonical Options' : 'Show SEO Checklist, SERP & Canonical Options'}
                </button>

                {showAdvancedSeo && (
                  <div className="pt-2 space-y-3 border-t border-slate-100">
                    <div className="space-y-2">
                      {seo.checks.map((c) => (
                        <div key={c.id} className="flex items-start gap-2 text-xs">
                          {c.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-medium text-slate-800">{c.label}</div>
                            <div className="text-slate-500">{c.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                        Google SERP Preview
                      </div>
                      <div className="text-[11px] text-emerald-700 truncate">
                        {(typeof window !== 'undefined' ? window.location.origin : 'https://manipaladmission.online')}/blogs/{slug || 'article-slug'}/
                      </div>
                      <div className="text-sm font-medium text-[#1a0dab] line-clamp-1 mt-0.5">
                        {metaTitle || title || 'Online Manipal Article Title'}
                      </div>
                      <div className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                        {metaDescription ||
                          excerpt ||
                          'Add a meta description to preview search appearance.'}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Canonical URL (optional)
                      </label>
                      <input
                        type="text"
                        value={canonicalUrl}
                        onChange={(e) => setCanonicalUrl(e.target.value)}
                        placeholder="Auto-generated from /blogs/slug/"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Robots Directive
                      </label>
                      <select
                        value={robots}
                        onChange={(e) =>
                          setRobots(e.target.value as 'index,follow' | 'noindex,nofollow')
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="index,follow">index, follow</option>
                        <option value="noindex,nofollow">noindex, nofollow</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Sidebar Card 2: URL Slug */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Link2 className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">URL Slug</h2>
              </div>
              <div className="p-5 space-y-2">
                <label className="block text-sm font-semibold text-slate-800">Slug</label>
                <div className="flex items-stretch border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                  <span className="px-3 py-2.5 text-xs sm:text-sm text-slate-500 border-r border-slate-200 bg-slate-100/70 select-none">
                    /blogs/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setSlug(slugify(e.target.value));
                    }}
                    placeholder="auto-generated-from-title"
                    className="flex-1 min-w-0 px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Lowercase, hyphens only. Auto-generated from title.
                </p>
              </div>
            </section>

            {/* Sidebar Card 3: Publish Settings */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">Publish Settings</h2>
              </div>
              <div className="p-5 space-y-3">
                <div className="text-sm font-semibold text-slate-800">Publish Status</div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { value: 'draft', label: 'Draft' },
                      { value: 'pending_review', label: 'Pending' },
                      { value: 'published', label: 'Published' },
                      { value: 'scheduled', label: 'Scheduled' },
                    ] as const
                  ).map((opt) => {
                    const active = status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(opt.value)}
                        className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-slate-200/80 border-slate-400 text-slate-950'
                            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {status === 'scheduled' && (
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Schedule Date &amp; Time *
                    </label>
                    <input
                      ref={scheduleInputRef}
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Sidebar Card 4: Categories * */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Folder className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">
                  Categories <span className="text-[#DC2626]">*</span>
                </h2>
              </div>
              <div className="p-5 space-y-2.5">
                {categories.map((cat) => {
                  const isPrimary = categoryId === cat.id;
                  const isChecked = isPrimary || selectedExtraCatIds.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                        isChecked
                          ? 'border-slate-400 bg-slate-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              if (!categoryId) {
                                setCategoryId(cat.id);
                              } else if (categoryId !== cat.id) {
                                setSelectedExtraCatIds((prev) =>
                                  prev.includes(cat.id) ? prev : [...prev, cat.id]
                                );
                              }
                            } else {
                              if (isPrimary) {
                                const nextPrimary =
                                  selectedExtraCatIds.find((id) => id !== cat.id) || '';
                                setCategoryId(nextPrimary);
                                setSelectedExtraCatIds((prev) =>
                                  prev.filter((id) => id !== cat.id && id !== nextPrimary)
                                );
                              } else {
                                setSelectedExtraCatIds((prev) =>
                                  prev.filter((id) => id !== cat.id)
                                );
                              }
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 accent-[#DC2626] shrink-0"
                        />
                        <span className="text-sm text-slate-800 font-medium truncate">
                          {cat.name}
                        </span>
                      </span>
                      {isPrimary && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-red-50 text-[#DC2626] shrink-0">
                          Primary
                        </span>
                      )}
                    </label>
                  );
                })}

                {!addingCategory ? (
                  <button
                    type="button"
                    onClick={() => setAddingCategory(true)}
                    className="pt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add new category</span>
                  </button>
                ) : (
                  <div className="pt-2 flex items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreateCategory();
                        }
                      }}
                      placeholder="Category name"
                      className="flex-1 min-w-0 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleQuickCreateCategory}
                      className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddingCategory(false);
                        setNewCategoryName('');
                      }}
                      className="px-2 py-1.5 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Sidebar Card 5: Tags (Optional) */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <Tag className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">
                  Tags <span className="text-slate-400 font-normal">(Optional)</span>
                </h2>
              </div>
              <div className="p-5 space-y-2.5">
                {tagsList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tagsList.map((tg) => (
                      <span
                        key={tg}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700"
                      >
                        <span>{tg}</span>
                        <button
                          type="button"
                          onClick={() => setTagsList((prev) => prev.filter((t) => t !== tg))}
                          aria-label={`Remove ${tg}`}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  value={tagDraft}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v.includes(',')) {
                      handleAddTag(v);
                    } else {
                      setTagDraft(v);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag(tagDraft);
                    }
                  }}
                  onBlur={() => {
                    if (tagDraft.trim()) handleAddTag(tagDraft);
                  }}
                  placeholder="Type tag and press Enter"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
                />
                <p className="text-xs text-slate-500">Press Enter or comma after each tag.</p>
              </div>
            </section>

            {/* Sidebar Card 6: Author */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">Author</h2>
              </div>
              <div className="p-5 space-y-2.5">
                <label className="block text-sm font-semibold text-slate-800">Select Author</label>
                <select
                  value={authorId}
                  onChange={(e) => setAuthorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white text-slate-800"
                >
                  <option value="">— Select Author —</option>
                  {authors.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>

                {!addingAuthor ? (
                  <button
                    type="button"
                    onClick={() => setAddingAuthor(true)}
                    className="pt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#DC2626] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add new author</span>
                  </button>
                ) : (
                  <div className="pt-2 space-y-2">
                    <input
                      type="text"
                      value={newAuthorName}
                      onChange={(e) => setNewAuthorName(e.target.value)}
                      placeholder="Author full name"
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={newAuthorRole}
                      onChange={(e) => setNewAuthorRole(e.target.value)}
                      placeholder="Role (e.g. Academic Advisor)"
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleQuickCreateAuthor}
                        className="px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold"
                      >
                        Add Author
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingAuthor(false);
                          setNewAuthorName('');
                        }}
                        className="px-2 py-1.5 text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Sidebar Card 7: Table of Contents */}
            <section className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.04)] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
                <ListOrdered className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                <h2 className="font-bold text-[15px] text-slate-900">Table of Contents</h2>
              </div>
              <div className="p-5">
                {toc.length === 0 ? (
                  <p className="text-sm text-slate-400 leading-relaxed">
                    TOC will auto-generate from H2/H3/H4 headings in content.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {toc.map((item) => (
                      <li
                        key={item.id}
                        className={item.level === 3 ? 'pl-4' : item.level === 4 ? 'pl-7' : 'font-semibold'}
                      >
                        H{item.level}: {item.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Bottom Sidebar Action Buttons matching screenshot */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveArticle('published')}
                className="w-full py-3 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Zap className="w-4 h-4" aria-hidden="true" />
                <span>{status === 'published' ? 'Update Published' : 'Publish Now'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveArticle('scheduled')}
                className="w-full py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span>Schedule Post</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => saveArticle('draft')}
                className="w-full py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FileText className="w-4 h-4" aria-hidden="true" />
                <span>Save as Draft</span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* Media Picker Modal */}
      {mediaModalCallback && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaModalCallback(null);
          }}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <input
              ref={modalFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f || !mediaModalCallback) return;
                handleUploadImageAsset(f, (asset) => {
                  mediaModalCallback(asset.url, asset.alt);
                  setMediaModalCallback(null);
                  setNotice({ type: 'ok', text: `Uploaded and inserted ${asset.filename}.` });
                });
              }}
            />
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <h3 className="font-bold text-lg text-slate-950">
                Select Image from Media Library
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => modalFileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
                >
                  Upload New Image
                </button>
                <button
                  type="button"
                  onClick={() => setMediaModalCallback(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {mediaAssets.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  No images uploaded to your Media Library yet.
                </p>
                <button
                  type="button"
                  onClick={() => modalFileInputRef.current?.click()}
                  className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
                >
                  Upload Image Now
                </button>
              </div>
            ) : (
              <div className="py-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-4">
                {mediaAssets.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      mediaModalCallback(m.url, m.alt);
                      setMediaModalCallback(null);
                    }}
                    className="group text-left border border-slate-200 rounded-xl overflow-hidden hover:border-[#DC2626] transition-colors"
                  >
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                      <SafeImage
                        src={m.url}
                        alt={m.alt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="text-xs font-semibold text-slate-900 truncate">{m.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{m.alt}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
