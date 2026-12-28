import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { RankingsSection } from './components/RankingsSection';
import { CoursesSection } from './components/CoursesSection';
import { SpecializationsSection } from './components/SpecializationsSection';
import { UniversitiesSection } from './components/UniversitiesSection';
import { CourseFinderBanner } from './components/CourseFinderBanner';
import { ImpactAndAdvantagesSection } from './components/ImpactAndAdvantagesSection';
import { SampleCertificateSection } from './components/SampleCertificateSection';
import { PlacementSection } from './components/PlacementSection';
import { ImmersionsAndHighlightsSection } from './components/ImmersionsAndHighlightsSection';
import { AdmissionProcessSection } from './components/AdmissionProcessSection';
import { FaqAndBlogsSection } from './components/FaqAndBlogsSection';
import { CounsellorAndFooter } from './components/CounsellorAndFooter';
import { FloatingChatWidgets } from './components/FloatingChatWidgets';
import {
  ApplicationModal,
  CourseDetailModal,
  CourseFinderModal,
  ImmersionModal,
  PlacementModal,
  SearchModal,
} from './components/Modals';
import type { AdminSection } from './pages/admin/AdminLayout';

function lazyWithRetry<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await loader();
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
        }
      }
    }
    if (typeof window !== 'undefined') {
      const msg = lastError instanceof Error ? lastError.message : String(lastError || '');
      const isChunkLoadErr =
        /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
          msg
        );
      if (isChunkLoadErr) {
        const lastReload = Number(window.sessionStorage.getItem('om_chunk_reload_at') || '0');
        if (!Number.isFinite(lastReload) || Date.now() - lastReload > 15_000) {
          window.sessionStorage.setItem('om_chunk_reload_at', String(Date.now()));
          window.location.reload();
          return new Promise<never>(() => {});
        }
      }
    }
    throw lastError;
  });
}

class ChunkErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[40vh] flex flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-neutral-700">
            This view could not finish loading due to a network refresh.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-2 bg-[#F26522] hover:bg-[#D95212] text-white text-xs font-semibold rounded-full transition-colors"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const BlogsPage = lazyWithRetry(() =>
  import('./pages/BlogsPage').then((m) => ({ default: m.BlogsPage }))
);
const BlogPostPage = lazyWithRetry(() =>
  import('./pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage }))
);
const CourseDetailPage = lazyWithRetry(() =>
  import('./pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const AdminAuthPage = lazyWithRetry(() =>
  import('./pages/admin/AdminAuthPage').then((m) => ({ default: m.AdminAuthPage }))
);
const AdminLayout = lazyWithRetry(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminDashboard = lazyWithRetry(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminBlogsList = lazyWithRetry(() =>
  import('./pages/admin/AdminBlogsList').then((m) => ({ default: m.AdminBlogsList }))
);
const AdminBlogEditor = lazyWithRetry(() =>
  import('./pages/admin/AdminBlogEditor').then((m) => ({ default: m.AdminBlogEditor }))
);
const AdminCategories = lazyWithRetry(() =>
  import('./pages/admin/AdminCategories').then((m) => ({ default: m.AdminCategories }))
);
const AdminAuthors = lazyWithRetry(() =>
  import('./pages/admin/AdminAuthors').then((m) => ({ default: m.AdminAuthors }))
);
const AdminMediaLibrary = lazyWithRetry(() =>
  import('./pages/admin/AdminMediaLibrary').then((m) => ({ default: m.AdminMediaLibrary }))
);
const AdminLeads = lazyWithRetry(() =>
  import('./pages/admin/AdminLeads').then((m) => ({ default: m.AdminLeads }))
);
const AdminSettings = lazyWithRetry(() =>
  import('./pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings }))
);
import { authApi, publicCmsApi, setInMemoryAuthToken } from './services/cmsApi';
import { useDocumentSeo } from './hooks/useDocumentSeo';
import type { AdminUserPublic, BlogPost, LeadSourceType } from './types/cms';
import {
  BLOGS,
  COURSES,
  CourseItem,
  DegreeCategory,
  FAQS,
  ImmersionMoment,
  SPECIALIZATIONS,
  SpecializationItem,
  UniversityId,
} from './data/manipalData';

function fallbackStaticBlogsToCms(): BlogPost[] {
  return BLOGS.map((b) => ({
    id: b.id,
    websiteId: 'manipal',
    title: b.title,
    slug: b.id,
    excerpt: b.excerpt,
    contentHtml: b.paragraphs.map((p) => `<p>${p}</p>`).join(''),
    status: 'published',
    categoryId: 'cat-general',
    categoryName: b.category,
    categorySlug: 'general',
    tags: [],
    authorId: 'auth-editorial',
    authorName: b.author,
    authorRole: 'Editorial Desk',
    authorBio: '',
    featuredImage: b.image,
    featuredImageAlt: b.title,
    featuredImageTitle: b.title,
    metaTitle: b.title,
    metaDescription: b.excerpt,
    focusKeyword: '',
    canonicalUrl: '',
    robots: 'index,follow',
    ogTitle: b.title,
    ogDescription: b.excerpt,
    ogImage: b.image,
    faqs: [],
    ctaEnabled: true,
    ctaHeading: 'Advance Your Career with Online Manipal',
    ctaDescription: 'Explore UGC-entitled Online Degrees from MAHE, MUJ & SMU.',
    ctaButtonText: 'Apply Now',
    inlineFormEnabled: true,
    publishedAt: null,
    scheduledAt: null,
    createdAt: '',
    updatedAt: '',
  }));
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [editorResetKey, setEditorResetKey] = useState(0);
  const justCreatedBlogIdRef = useRef<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<'All Programs' | DegreeCategory>('All Programs');
  const [activeUniversity, setActiveUniversity] = useState<UniversityId | 'ALL'>('ALL');

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [applyPreselectCourse, setApplyPreselectCourse] = useState<CourseItem | null>(null);
  const [applyPreselectSpec, setApplyPreselectSpec] = useState<SpecializationItem | null>(null);
  const [applySourceType, setApplySourceType] = useState<LeadSourceType>('website');
  const [applyBlogTitle, setApplyBlogTitle] = useState<string | undefined>(undefined);
  const [applyBlogSlug, setApplyBlogSlug] = useState<string | undefined>(undefined);
  const hasShownApplyPopupRef = useRef(false);

  const [selectedCourseDetail, setSelectedCourseDetail] = useState<CourseItem | null>(null);
  const [quizOpen, setQuizOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedImmersion, setSelectedImmersion] = useState<ImmersionMoment | null>(null);
  const [placementModalOpen, setPlacementModalOpen] = useState(false);

  const [publishedBlogs, setPublishedBlogs] = useState<BlogPost[]>(fallbackStaticBlogsToCms);
  const [blogsLoadedFromServer, setBlogsLoadedFromServer] = useState(false);

  // Admin auth session state
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUserPublic | null>(null);

  useEffect(() => {
    const onPopState = () => {
      justCreatedBlogIdRef.current = null;
      setCurrentPath(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target: string) => {
    const [rawPath, hashPart] = target.split('#');
    const cleanPath = rawPath || '/';
    if (cleanPath === '/admin/blog-editor') {
      justCreatedBlogIdRef.current = null;
      setEditorResetKey((k) => k + 1);
    } else if (
      cleanPath.startsWith('/admin/blog-editor/') &&
      cleanPath.replace('/admin/blog-editor/', '') !== justCreatedBlogIdRef.current
    ) {
      justCreatedBlogIdRef.current = null;
    }
    if (window.location.pathname !== cleanPath) {
      window.history.pushState({}, '', cleanPath + (hashPart ? `#${hashPart}` : ''));
      setCurrentPath(cleanPath);
    }
    if (hashPart) {
      window.setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const refreshPublishedBlogs = useCallback(() => {
    publicCmsApi
      .getBlogs({ limit: 20 })
      .then((res) => {
        setPublishedBlogs(res.blogs);
        setBlogsLoadedFromServer(true);
      })
      .catch(() => {});
  }, []);

  const normalizedPath = currentPath.replace(/\/+$/, '') || '/';
  const isAdminRoute = normalizedPath === '/admin' || normalizedPath.startsWith('/admin/');
  const isHomeRoute = normalizedPath === '/';
  const hasFetchedPublicBlogsRef = useRef(false);
  const prevIsAdminRef = useRef(isAdminRoute);

  useEffect(() => {
    const leftAdmin = prevIsAdminRef.current && !isAdminRoute;
    prevIsAdminRef.current = isAdminRoute;
    if (isAdminRoute) return;
    if (!hasFetchedPublicBlogsRef.current || isHomeRoute || leftAdmin) {
      hasFetchedPublicBlogsRef.current = true;
      refreshPublishedBlogs();
    }
  }, [refreshPublishedBlogs, isAdminRoute, isHomeRoute]);
  const isBlogsListRoute = normalizedPath === '/blogs';
  const isBlogCategoryRoute = normalizedPath.startsWith('/blogs/category/') && normalizedPath.length > '/blogs/category/'.length;
  const isBlogDetailRoute =
    (normalizedPath.startsWith('/blogs/') &&
      !normalizedPath.startsWith('/blogs/category') &&
      normalizedPath.length > '/blogs/'.length) ||
    (normalizedPath.startsWith('/blog/') && normalizedPath.length > '/blog/'.length);
  const isCourseDetailRoute =
    normalizedPath.startsWith('/courses/') && normalizedPath.length > '/courses/'.length;
  const isNotFoundRoute =
    !isAdminRoute &&
    !isHomeRoute &&
    !isBlogsListRoute &&
    !isBlogCategoryRoute &&
    !isBlogDetailRoute &&
    !isCourseDetailRoute;

  useEffect(() => {
    if (!isAdminRoute) return;
    setAuthChecked(false);
    authApi
      .me()
      .then((meRes) => {
        setAdminUser(meRes.user);
      })
      .catch(() => {
        setAdminUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, [isAdminRoute]);

  // 30-second auto-open Apply Now popup on public pages (never inside /admin/ or 404)
  useEffect(() => {
    if (isAdminRoute || isNotFoundRoute) return;
    const timer = window.setTimeout(() => {
      if (!hasShownApplyPopupRef.current) {
        hasShownApplyPopupRef.current = true;
        setApplyPreselectCourse(null);
        setApplyPreselectSpec(null);
        setApplySourceType(normalizedPath.startsWith('/blogs') ? 'blog' : 'website');
        setApplyBlogTitle(undefined);
        setApplyBlogSlug(undefined);
        setApplyModalOpen(true);
      }
    }, 30000);

    return () => window.clearTimeout(timer);
  }, [isAdminRoute, isNotFoundRoute, normalizedPath]);

  // Route-scoped SEO metadata (BlogsPage & BlogPostPage manage their own SEO when mounted)
  const homeSeo = useMemo(() => {
    const rawOrigin =
      typeof window !== 'undefined' ? window.location.origin : 'https://manipaladmission.online';
    const siteOrigin = rawOrigin.toLowerCase().includes('.onrender.com')
      ? 'https://manipaladmission.online'
      : rawOrigin;
    return {
      title: 'Online Manipal — UGC-Entitled Online Degrees & Courses',
      description:
        'Explore UGC-entitled online MBA, MCA, MSc, MCom, BBA, BCA, BA, BCom degrees and executive certifications from Manipal universities (MAHE, MUJ, SMU).',
      canonical: `${siteOrigin}/`,
      robots: 'index,follow',
      ogImage: '/assets/aistudio/image_b7777927.png',
      ogType: 'website' as const,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: 'Online Manipal',
          url: `${siteOrigin}/`,
          logo: `${siteOrigin}/assets/aistudio/image_b7777927.png`,
          description:
            'UGC-entitled online MBA, MCA, MSc, MCom, BBA, BCA, BA, BCom degrees and certifications from MAHE, Manipal University Jaipur (MUJ), and Sikkim Manipal University (SMU).',
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+91-6388603391',
            contactType: 'admissions',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Online Manipal',
          url: `${siteOrigin}/`,
          potentialAction: {
            '@type': 'SearchAction',
            target: `${siteOrigin}/blogs/?search={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.slice(0, 6).map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        },
      ],
    };
  }, []);
  const notFoundSeo = useMemo(
    () => ({
      title: 'Page Not Found — Online Manipal',
      description: 'The requested Online Manipal page could not be found.',
      robots: 'noindex,nofollow',
      ogType: 'website' as const,
    }),
    []
  );
  const adminSeo = useMemo(
    () => ({
      title: 'Online Manipal CMS — Editorial & Leads Admin',
      description: 'Protected Online Manipal CMS administration dashboard.',
      robots: 'noindex,nofollow',
      ogType: 'website' as const,
    }),
    []
  );
  useDocumentSeo(
    isAdminRoute ? adminSeo : isNotFoundRoute ? notFoundSeo : homeSeo,
    (isHomeRoute || isNotFoundRoute || isAdminRoute) && !isCourseDetailRoute
  );

  const scrollToSection = (sectionId: string) => {
    if (normalizedPath !== '/') {
      navigate(`/#${sectionId}`);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openCourseDetail = useCallback(
    (course: CourseItem) => {
      setSelectedCourseDetail(null);
      navigate(`/courses/${course.id}`);
    },
    [navigate]
  );

  const handleSelectCategory = (category: 'All Programs' | DegreeCategory, courseId?: string) => {
    if (courseId) {
      const found = COURSES.find((c) => c.id === courseId);
      if (found) {
        openCourseDetail(found);
        return;
      }
    }
    setActiveUniversity('ALL');
    setActiveCategory(category);
    scrollToSection('courses');
  };

  const handleSelectUniversity = (universityId: UniversityId) => {
    setActiveUniversity(universityId);
    scrollToSection('courses');
  };

  const handleOpenApply = (
    course?: CourseItem,
    spec?: SpecializationItem,
    blogContext?: { title: string; slug: string }
  ) => {
    hasShownApplyPopupRef.current = true;
    setApplyPreselectCourse(course ?? null);
    setApplyPreselectSpec(spec ?? null);
    setApplySourceType(blogContext ? 'blog' : normalizedPath.startsWith('/blogs') ? 'blog' : 'website');
    setApplyBlogTitle(blogContext?.title);
    setApplyBlogSlug(blogContext?.slug);
    setApplyModalOpen(true);
  };

  const handleSelectSpecialization = (spec: SpecializationItem) => {
    const linked = COURSES.find((c) => c.id === spec.linkedCourseId) ?? null;
    if (linked) {
      openCourseDetail(linked);
    } else {
      handleOpenApply(undefined, spec);
    }
  };

  // --------------------------------------------------------------------------
  // ADMIN PANEL ROUTES (/admin/*)
  // --------------------------------------------------------------------------
  if (isAdminRoute) {
    if (!authChecked) {
      return (
        <div className="min-h-screen bg-neutral-100 flex items-center justify-center text-sm text-neutral-600">
          Verifying Online Manipal CMS session...
        </div>
      );
    }

    if (!adminUser) {
      return (
        <ChunkErrorBoundary>
          <Suspense
            fallback={
              <div className="min-h-screen bg-neutral-100 flex items-center justify-center text-sm text-neutral-600">
                Loading Online Manipal Admin...
              </div>
            }
          >
            <AdminAuthPage
              onAuthenticated={(u) => {
                setAdminUser(u);
                if (normalizedPath === '/admin/login') {
                  navigate('/admin/');
                }
              }}
              onNavigateHome={() => navigate('/')}
            />
          </Suspense>
        </ChunkErrorBoundary>
      );
    }

    // Admin Article Preview route (/admin/preview/:id)
    if (normalizedPath.startsWith('/admin/preview/')) {
      const previewId = normalizedPath.replace('/admin/preview/', '');
      return (
        <div className="min-h-screen bg-white text-neutral-900">
          <Navbar
            onApplyClick={() => handleOpenApply()}
            onSearchClick={() => setSearchOpen(true)}
            onSelectCategory={(cat) => handleSelectCategory(cat)}
            onSelectUniversity={handleSelectUniversity}
            onSelectCourse={openCourseDetail}
            onNavigate={navigate}
          />
          <ChunkErrorBoundary>
            <Suspense fallback={<div className="pt-32 pb-20 text-center text-sm text-neutral-500">Loading preview...</div>}>
              <BlogPostPage
                previewId={previewId}
                onNavigate={navigate}
                onOpenApplyWithBlog={(title, slug) =>
                  handleOpenApply(undefined, undefined, { title, slug })
                }
              />
            </Suspense>
          </ChunkErrorBoundary>
        </div>
      );
    }

    let activeSection: AdminSection = 'dashboard';
    let editBlogId: string | undefined;

    if (normalizedPath === '/admin/blogs') activeSection = 'blogs';
    else if (normalizedPath === '/admin/blog-editor') activeSection = 'editor';
    else if (normalizedPath.startsWith('/admin/blog-editor/')) {
      activeSection = 'editor';
      editBlogId = normalizedPath.replace('/admin/blog-editor/', '');
    } else if (normalizedPath === '/admin/categories') activeSection = 'categories';
    else if (normalizedPath === '/admin/authors') activeSection = 'authors';
    else if (normalizedPath === '/admin/media') activeSection = 'media';
    else if (normalizedPath === '/admin/leads') activeSection = 'leads';
    else if (normalizedPath === '/admin/settings') activeSection = 'settings';

    const handleLogout = async () => {
      await authApi.logout().catch(() => {});
      setInMemoryAuthToken(null);
      setAdminUser(null);
      navigate('/admin/login');
    };

    const editorInstanceKey =
      editBlogId && justCreatedBlogIdRef.current === editBlogId
        ? `new-blog-${editorResetKey}`
        : editBlogId || `new-blog-${editorResetKey}`;

    return (
      <ChunkErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-screen bg-neutral-100 flex items-center justify-center text-sm text-neutral-600">
              Loading workspace...
            </div>
          }
        >
          <AdminLayout
            user={adminUser}
            activeSection={activeSection}
            isEditingBlog={Boolean(editBlogId)}
            onNavigate={navigate}
            onLogout={handleLogout}
          >
            {activeSection === 'dashboard' && <AdminDashboard onNavigate={navigate} />}
            {activeSection === 'blogs' && (
              <AdminBlogsList onNavigate={navigate} onBlogsMutated={refreshPublishedBlogs} />
            )}
            {activeSection === 'editor' && (
              <AdminBlogEditor
                key={editorInstanceKey}
                blogId={editBlogId}
                onNavigate={navigate}
                onBlogsMutated={refreshPublishedBlogs}
                onBlogCreated={(createdId) => {
                  justCreatedBlogIdRef.current = createdId;
                  const nextPath = `/admin/blog-editor/${createdId}`;
                  if (window.location.pathname !== nextPath) {
                    window.history.replaceState({}, '', nextPath);
                    setCurrentPath(nextPath);
                  }
                }}
              />
            )}
            {activeSection === 'categories' && (
              <AdminCategories onBlogsMutated={refreshPublishedBlogs} />
            )}
            {activeSection === 'authors' && (
              <AdminAuthors onBlogsMutated={refreshPublishedBlogs} />
            )}
            {activeSection === 'media' && <AdminMediaLibrary />}
            {activeSection === 'leads' && <AdminLeads />}
            {activeSection === 'settings' && <AdminSettings currentUser={adminUser} />}
          </AdminLayout>
        </Suspense>
      </ChunkErrorBoundary>
    );
  }

  const categorySlug = isBlogCategoryRoute
    ? normalizedPath.replace('/blogs/category/', '')
    : undefined;
  const blogSlug = isBlogDetailRoute
    ? normalizedPath.startsWith('/blogs/')
      ? normalizedPath.replace('/blogs/', '')
      : normalizedPath.replace('/blog/', '')
    : undefined;
  const courseDetailSlug = isCourseDetailRoute
    ? normalizedPath.replace('/courses/', '')
    : undefined;

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar
        onApplyClick={() => handleOpenApply()}
        onSearchClick={() => setSearchOpen(true)}
        onSelectCategory={(cat) => handleSelectCategory(cat)}
        onSelectUniversity={handleSelectUniversity}
        onSelectCourse={openCourseDetail}
        onNavigate={navigate}
      />

      {isCourseDetailRoute && courseDetailSlug ? (
        <main>
          <ChunkErrorBoundary>
            <Suspense fallback={<div className="pt-36 pb-24 text-center text-sm text-neutral-500">Loading course details...</div>}>
              <CourseDetailPage
                courseId={courseDetailSlug}
                onNavigate={navigate}
                onOpenApply={(course) => handleOpenApply(course)}
              />
            </Suspense>
          </ChunkErrorBoundary>
        </main>
      ) : isBlogsListRoute || isBlogCategoryRoute ? (
        <main>
          <ChunkErrorBoundary>
            <Suspense fallback={<div className="pt-36 pb-24 text-center text-sm text-neutral-500">Loading articles...</div>}>
              <BlogsPage
                initialCategorySlug={categorySlug || 'all'}
                onNavigate={navigate}
                onOpenApply={() => handleOpenApply()}
              />
            </Suspense>
          </ChunkErrorBoundary>
        </main>
      ) : isBlogDetailRoute && blogSlug ? (
        <main>
          <ChunkErrorBoundary>
            <Suspense fallback={<div className="pt-36 pb-24 text-center text-sm text-neutral-500">Loading article...</div>}>
              <BlogPostPage
                slug={blogSlug}
                onNavigate={navigate}
                onOpenApplyWithBlog={(title, slug) =>
                  handleOpenApply(undefined, undefined, { title, slug })
                }
              />
            </Suspense>
          </ChunkErrorBoundary>
        </main>
      ) : isNotFoundRoute ? (
        <main className="pt-36 pb-24 px-4 text-center max-w-xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#D95212]">404 Error</p>
          <h1 className="mt-2 font-serif font-semibold text-3xl sm:text-4xl text-neutral-950">
            Page Not Found
          </h1>
          <p className="mt-3 text-sm sm:text-base text-neutral-600">
            The page you requested does not exist or may have moved. Explore our UGC-entitled online degrees or read our latest career guides.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="px-6 py-2.5 bg-[#F26522] hover:bg-[#D95212] text-white text-sm font-semibold rounded-full transition-colors"
            >
              Back to Homepage
            </button>
            <button
              type="button"
              onClick={() => navigate('/blogs/')}
              className="px-6 py-2.5 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-900 text-sm font-semibold rounded-full transition-colors"
            >
              Visit Knowledge Hub
            </button>
          </div>
        </main>
      ) : (
        <main>
          <HeroSection
            onApplyClick={() => handleOpenApply()}
            onExploreCategory={handleSelectCategory}
          />

          <RankingsSection />

          <CoursesSection
            courses={COURSES}
            activeCategory={activeCategory}
            activeUniversity={activeUniversity}
            onCategoryChange={setActiveCategory}
            onClearUniversity={() => setActiveUniversity('ALL')}
            onSelectCourse={openCourseDetail}
            onApplyCourse={(course) => handleOpenApply(course)}
          />

          <SpecializationsSection
            specializations={SPECIALIZATIONS}
            onSelectSpecialization={handleSelectSpecialization}
          />

          <UniversitiesSection onSelectUniversity={handleSelectUniversity} />

          <CourseFinderBanner onOpenQuiz={() => setQuizOpen(true)} />

          <ImpactAndAdvantagesSection />

          <SampleCertificateSection onApplyClick={() => handleOpenApply()} />

          <PlacementSection onLearnMore={() => setPlacementModalOpen(true)} />

          <ImmersionsAndHighlightsSection
            onSelectImmersion={(moment) => setSelectedImmersion(moment)}
          />

          <AdmissionProcessSection />

          <FaqAndBlogsSection
            faqs={FAQS}
            blogs={publishedBlogs}
            onSelectBlogSlug={(slug) => navigate(`/blogs/${slug}/`)}
            onViewAllBlogs={() => navigate('/blogs/')}
          />
        </main>
      )}

      <CounsellorAndFooter
        onApplyClick={() => handleOpenApply()}
        onSelectCategory={(cat) => handleSelectCategory(cat)}
        onSelectUniversity={handleSelectUniversity}
        onScrollTo={scrollToSection}
        onOpenPlacement={() => setPlacementModalOpen(true)}
        onNavigate={navigate}
        leadSourceType={normalizedPath.startsWith('/blogs') ? 'blog' : 'website'}
        leadSourcePage={normalizedPath === '/' ? '/#help-center' : currentPath}
        leadSourceBlogSlug={blogSlug}
      />

      {/* Interactive Overlays */}
      {applyModalOpen && (
        <ApplicationModal
          isOpen={applyModalOpen}
          preselectedCourse={applyPreselectCourse}
          preselectedSpecialization={applyPreselectSpec}
          sourceType={applySourceType}
          sourceBlogTitle={applyBlogTitle}
          sourceBlogSlug={applyBlogSlug}
          onClose={() => setApplyModalOpen(false)}
        />
      )}

      {selectedCourseDetail && (
        <CourseDetailModal
          course={selectedCourseDetail}
          onClose={() => setSelectedCourseDetail(null)}
          onApply={(course) => {
            setSelectedCourseDetail(null);
            handleOpenApply(course);
          }}
        />
      )}

      {quizOpen && (
        <CourseFinderModal
          isOpen={quizOpen}
          onClose={() => setQuizOpen(false)}
          onSelectCourse={openCourseDetail}
          onApplyCourse={(course) => handleOpenApply(course)}
        />
      )}

      {searchOpen && (
        <SearchModal
          isOpen={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelectCourse={openCourseDetail}
          onSelectSpecialization={handleSelectSpecialization}
          onSelectBlog={(slug) => navigate(`/blogs/${slug}/`)}
          liveBlogs={publishedBlogs}
          blogsLoaded={blogsLoadedFromServer}
        />
      )}

      {selectedImmersion && (
        <ImmersionModal moment={selectedImmersion} onClose={() => setSelectedImmersion(null)} />
      )}

      {placementModalOpen && (
        <PlacementModal
          isOpen={placementModalOpen}
          onClose={() => setPlacementModalOpen(false)}
          onApplyClick={() => handleOpenApply()}
        />
      )}

      <FloatingChatWidgets />
    </div>
  );
}
