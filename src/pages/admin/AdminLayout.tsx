import React, { useState } from 'react';
import {
  ExternalLink,
  Eye,
  FilePlus2,
  FileText,
  FolderTree,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { ManipalLogo } from '../../components/BrandElements';
import { useDocumentSeo } from '../../hooks/useDocumentSeo';
import type { AdminUserPublic } from '../../types/cms';

export type AdminSection =
  | 'dashboard'
  | 'blogs'
  | 'editor'
  | 'categories'
  | 'authors'
  | 'media'
  | 'leads'
  | 'settings';

interface AdminLayoutProps {
  user: AdminUserPublic;
  activeSection: AdminSection;
  isEditingBlog?: boolean;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  path: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', path: '/admin/', Icon: LayoutDashboard },
  { id: 'blogs', label: 'All Blogs', path: '/admin/blogs', Icon: FileText },
  { id: 'editor', label: 'New Blog', path: '/admin/blog-editor', Icon: FilePlus2 },
  { id: 'categories', label: 'Categories', path: '/admin/categories', Icon: FolderTree },
  { id: 'authors', label: 'Authors', path: '/admin/authors', Icon: Users },
  { id: 'media', label: 'Media Library', path: '/admin/media', Icon: ImageIcon },
  { id: 'leads', label: 'Leads', path: '/admin/leads', Icon: Inbox },
  { id: 'settings', label: 'Settings', path: '/admin/settings', Icon: Settings },
];

const SECTION_TITLES: Record<AdminSection, string> = {
  dashboard: 'Dashboard',
  blogs: 'All Blogs',
  editor: 'New Blog',
  categories: 'Categories',
  authors: 'Authors',
  media: 'Media Library',
  leads: 'Supabase Leads',
  settings: 'Settings',
};

export function AdminLayout({
  user,
  activeSection,
  isEditingBlog = false,
  onNavigate,
  onLogout,
  children,
}: AdminLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useDocumentSeo({
    title: 'Online Manipal CMS & Lead Admin',
    description: 'Internal editorial and lead management console.',
    robots: 'noindex,nofollow',
  });

  const isEditor = activeSection === 'editor';
  const headerTitle =
    isEditor && isEditingBlog ? 'Edit Blog' : SECTION_TITLES[activeSection];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex items-center">
          <ManipalLogo compact />
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="text-xs font-semibold text-slate-900 truncate">{user.name}</div>
        <div className="text-[11px] text-slate-500 flex items-center justify-between gap-2 mt-0.5">
          <span className="truncate">{user.email}</span>
          <span className="px-1.5 py-0.5 rounded bg-red-50 text-[#DC2626] font-semibold uppercase text-[10px]">
            {user.role}
          </span>
        </div>
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, path, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onNavigate(path);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#DC2626] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 space-y-1">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          <ExternalLink className="w-4 h-4 shrink-0" />
          <span>View Website</span>
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Global CMS Top Header matching reference screenshot */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-800 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            {isEditor ? (
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                {headerTitle}
              </h1>
            ) : (
              <div className="text-lg sm:text-xl font-bold text-slate-900 truncate">
                {headerTitle}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-800 transition-colors"
            >
              <Eye className="w-4 h-4 text-slate-700" aria-hidden="true" />
              <span>View Site</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/admin/blog-editor')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Blog</span>
            </button>
          </div>
        </header>

        <main
          className={
            isEditor
              ? 'flex-1 w-full'
              : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
