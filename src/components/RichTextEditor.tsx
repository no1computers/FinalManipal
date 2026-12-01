import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eye,
  FileText,
  HelpCircle,
  Highlighter,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Outdent,
  Pencil,
  Redo2,
  RemoveFormatting,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { GlobalAdmissionForm } from './GlobalAdmissionForm';
import { sanitizeBlogHtml, sanitizeSafeUrl } from '../utils/sanitizeHtml';
import {
  escapeHtmlAttr,
  splitBlogContentSegments,
  type BlogContentSegment,
} from '../utils/seoHelpers';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onOpenMediaPicker: (onSelectUrl: (url: string, alt?: string) => void) => void;
  onInsertFaqSection?: () => void;
  sourceBlogTitle?: string;
  sourceBlogSlug?: string;
  onLeadFormCreated?: (config: {
    headline: string;
    subtext: string;
    buttonText: string;
  }) => void;
}

type ActiveMenuKey = 'file' | 'edit' | 'view' | 'insert' | 'format' | 'tools' | 'table' | null;

interface EditableHtmlChunkProps {
  html: string;
  minHeightClass: string;
  placeholder?: string;
  onFocusChunk: (el: HTMLDivElement) => void;
  onSelectionSnapshot: (el: HTMLDivElement) => void;
  onChangeHtml: (nextHtml: string) => void;
}

function EditableHtmlChunk({
  html,
  minHeightClass,
  placeholder,
  onFocusChunk,
  onSelectionSnapshot,
  onChangeHtml,
}: EditableHtmlChunkProps) {
  const chunkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = chunkRef.current;
    if (!el) return;
    const sanitized = sanitizeBlogHtml(html);
    if (document.activeElement !== el && el.innerHTML !== sanitized) {
      el.innerHTML = sanitized;
    }
  }, [html]);

  return (
    <div
      ref={chunkRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onFocus={(e) => {
        onFocusChunk(e.currentTarget);
        onSelectionSnapshot(e.currentTarget);
      }}
      onMouseUp={(e) => onSelectionSnapshot(e.currentTarget)}
      onKeyUp={(e) => onSelectionSnapshot(e.currentTarget)}
      onInput={(e) => {
        onChangeHtml(sanitizeBlogHtml(e.currentTarget.innerHTML));
      }}
      className={`${minHeightClass} px-5 py-4 text-[15px] text-slate-800 leading-relaxed focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400
        [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2
        [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2
        [&_h4]:font-semibold [&_h4]:text-base [&_h4]:mt-3 [&_h4]:mb-1.5
        [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3
        [&_blockquote]:border-l-4 [&_blockquote]:border-[#DC2626] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-3
        [&_a]:text-[#DC2626] [&_a]:underline
        [&_table]:w-full [&_table]:border-collapse [&_th]:bg-slate-100 [&_th]:p-2 [&_th]:border [&_td]:p-2 [&_td]:border
        [&_img]:rounded-xl [&_img]:max-h-72 [&_img]:my-3`}
    />
  );
}

function serializeSegments(segments: BlogContentSegment[]): string {
  return segments
    .map((seg) => {
      if (seg.type === 'html') return seg.html || '';
      return seg.rawTag || '';
    })
    .join('');
}

export function RichTextEditor({
  value,
  onChange,
  onOpenMediaPicker,
  onInsertFaqSection,
  sourceBlogTitle,
  sourceBlogSlug,
  onLeadFormCreated,
}: RichTextEditorProps) {
  const activeChunkElRef = useRef<HTMLDivElement | null>(null);
  const activeChunkIdxRef = useRef<number>(0);
  const savedRangeRef = useRef<Range | null>(null);

  const [mode, setMode] = useState<'visual' | 'html' | 'preview'>('visual');
  const [fullscreen, setFullscreen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<ActiveMenuKey>(null);
  const [blockFormat, setBlockFormat] = useState('p');
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [linkError, setLinkError] = useState('');

  // Insert / Edit Lead Capture Form modal state (matches Screenshot 1)
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLeadIndex, setEditingLeadIndex] = useState<number | null>(null);
  const [formHeadline, setFormHeadline] = useState('');
  const [formSubtext, setFormSubtext] = useState('');
  const [formButtonText, setFormButtonText] = useState('');

  const wordCount = useMemo(() => {
    const plain = value
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .trim();
    return plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  }, [value]);

  const contentSegments = useMemo(() => {
    const parsed = splitBlogContentSegments(sanitizeBlogHtml(value));
    if (parsed.length === 0) {
      return [{ type: 'html' as const, html: '' }];
    }
    return parsed;
  }, [value]);

  // Precompute sequential lead-form index for each segment
  const formIndexBySegmentIdx = useMemo(() => {
    const map = new Map<number, number>();
    let count = 0;
    contentSegments.forEach((seg, segIdx) => {
      if (seg.type === 'form') {
        map.set(segIdx, count);
        count += 1;
      }
    });
    return map;
  }, [contentSegments]);

  const saveSelectionInChunk = (el: HTMLDivElement | null, chunkIdx: number) => {
    activeChunkIdxRef.current = chunkIdx;
    if (!el) return;
    activeChunkElRef.current = el;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (el.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  };

  const commitChunkChange = (segIdx: number, nextChunkHtml: string) => {
    const updated = contentSegments.map((seg, idx) =>
      idx === segIdx ? { ...seg, html: nextChunkHtml } : seg
    );
    onChange(sanitizeBlogHtml(serializeSegments(updated)));
  };

  const exec = (cmd: string, arg?: string) => {
    setOpenMenu(null);
    if (mode !== 'visual') setMode('visual');
    window.setTimeout(() => {
      const targetEl = activeChunkElRef.current;
      const targetIdx = activeChunkIdxRef.current;
      if (targetEl && document.body.contains(targetEl)) {
        targetEl.focus();
        document.execCommand(cmd, false, arg);
        commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML));
      }
    }, 0);
  };

  const insertHtmlSnippet = (snippet: string, restoreSavedSelection = false) => {
    setOpenMenu(null);
    if (mode === 'html') {
      onChange(`${value}\n${snippet}`);
      return;
    }
    if (mode === 'preview') setMode('visual');
    window.setTimeout(() => {
      const targetEl = activeChunkElRef.current;
      const targetIdx = activeChunkIdxRef.current;
      if (targetEl && document.body.contains(targetEl)) {
        targetEl.focus();
        if (restoreSavedSelection && savedRangeRef.current) {
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(savedRangeRef.current);
          }
          savedRangeRef.current = null;
        }
        const inserted = document.execCommand('insertHTML', false, snippet);
        if (!inserted) {
          targetEl.innerHTML = `${targetEl.innerHTML}${snippet}`;
        }
        const nextChunkHtml = sanitizeBlogHtml(targetEl.innerHTML);
        const updated = contentSegments.map((seg, idx) =>
          idx === targetIdx ? { ...seg, html: nextChunkHtml } : seg
        );
        onChange(sanitizeBlogHtml(serializeSegments(updated)));
      } else {
        onChange(sanitizeBlogHtml(`${value}${snippet}`));
      }
    }, 0);
  };

  const handleInsertLink = () => {
    setOpenMenu(null);
    setLinkError('');
    setLinkUrlInput('https://');
    setLinkPopoverOpen((prev) => !prev);
  };

  const handleConfirmLink = () => {
    const safeUrl = sanitizeSafeUrl(linkUrlInput);
    if (!safeUrl) {
      setLinkError('Enter a valid https://, http://, or /path URL.');
      return;
    }
    setLinkPopoverOpen(false);
    setLinkError('');
    if (mode === 'html') {
      const escapedHref = safeUrl.replace(/"/g, '&quot;');
      insertHtmlSnippet(`<a href="${escapedHref}">Link text</a>`);
    } else {
      exec('createLink', safeUrl);
    }
  };

  const handleInsertTable = () => {
    insertHtmlSnippet(
      '<table><thead><tr><th>Parameter</th><th>Details</th></tr></thead><tbody><tr><td>Duration</td><td>2 Years (4 Semesters)</td></tr><tr><td>Recognition</td><td>UGC-Entitled &amp; NAAC Accredited</td></tr></tbody></table><p></p>'
    );
  };

  const handleInsertImage = () => {
    setOpenMenu(null);
    onOpenMediaPicker((url, alt) => {
      const safeSrc = sanitizeSafeUrl(url);
      if (!safeSrc) return;
      const escapedSrc = safeSrc.replace(/"/g, '&quot;');
      const safeAlt = (alt || 'Online Manipal article image')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
      insertHtmlSnippet(`<p><img src="${escapedSrc}" alt="${safeAlt}" /></p>`);
    });
  };

  const handleInsertFaqBlock = () => {
    setOpenMenu(null);
    if (onInsertFaqSection) {
      onInsertFaqSection();
    } else {
      insertHtmlSnippet(
        '<h2>Frequently Asked Questions</h2><h3>Is Online Manipal UGC-entitled?</h3><p>Yes, degrees from MAHE, Manipal University Jaipur, and Sikkim Manipal University are UGC-entitled.</p><p></p>'
      );
    }
  };

  const handleInsertApplyCta = () => {
    insertHtmlSnippet('<div data-cms-block="apply-cta" data-cta-text="Apply Now"></div><p></p>');
  };

  const openLeadCaptureModal = () => {
    setOpenMenu(null);
    if (activeChunkElRef.current) {
      saveSelectionInChunk(activeChunkElRef.current, activeChunkIdxRef.current);
    }
    setEditingLeadIndex(null);
    setFormHeadline('');
    setFormSubtext('');
    setFormButtonText('');
    setLeadModalOpen(true);
  };

  const openEditLeadCaptureModal = (leadIdx: number, seg: BlogContentSegment) => {
    setOpenMenu(null);
    setEditingLeadIndex(leadIdx);
    setFormHeadline(seg.formHeadline || '');
    setFormSubtext(seg.hasCustomSubtext ? seg.formSubtext || '' : '');
    setFormButtonText(seg.ctaText || '');
    setLeadModalOpen(true);
  };

  const handleConfirmLeadForm = (e: React.FormEvent) => {
    e.preventDefault();
    const typedHeadline = formHeadline.trim();
    const typedSubtext = formSubtext.trim();
    const typedButton = formButtonText.trim();

    const finalHeadline = typedHeadline || 'Get Free Counseling';
    const finalSubtext =
      typedSubtext || (!typedHeadline ? 'Fill the form and our team will call you back' : '');
    const finalButtonText = typedButton || 'Apply Now';

    const tagHtml = `<div data-cms-block="lead-form" data-form-headline="${escapeHtmlAttr(
      finalHeadline
    )}" data-form-subtext="${escapeHtmlAttr(finalSubtext)}" data-cta-text="${escapeHtmlAttr(
      finalButtonText
    )}"></div>`;

    if (editingLeadIndex !== null) {
      let seen = 0;
      const updated = value.replace(
        /<div[^>]*data-cms-block=["']lead-form["'][^>]*><\/div>/gi,
        (match) => {
          const isTarget = seen === editingLeadIndex;
          seen += 1;
          return isTarget ? tagHtml : match;
        }
      );
      onChange(sanitizeBlogHtml(updated));
    } else {
      insertHtmlSnippet(`${tagHtml}<p></p>`, true);
    }

    onLeadFormCreated?.({
      headline: finalHeadline,
      subtext: finalSubtext,
      buttonText: finalButtonText,
    });

    setLeadModalOpen(false);
    setEditingLeadIndex(null);
  };

  const handleRemoveBlockSegment = (targetSegIdx: number) => {
    const nextSegments = contentSegments.filter((_, idx) => idx !== targetSegIdx);
    onChange(sanitizeBlogHtml(serializeSegments(nextSegments)));
  };

  const menuBarItems: Array<{
    key: Exclude<ActiveMenuKey, null>;
    label: string;
    actions: Array<{ label: string; onClick: () => void }>;
  }> = [
    {
      key: 'file',
      label: 'File',
      actions: [
        {
          label: 'Preview Article',
          onClick: () => {
            setMode(mode === 'preview' ? 'visual' : 'preview');
            setOpenMenu(null);
          },
        },
        {
          label: 'Clear Document',
          onClick: () => {
            onChange('<p></p>');
            setOpenMenu(null);
          },
        },
      ],
    },
    {
      key: 'edit',
      label: 'Edit',
      actions: [
        { label: 'Undo', onClick: () => exec('undo') },
        { label: 'Redo', onClick: () => exec('redo') },
        { label: 'Select All', onClick: () => exec('selectAll') },
      ],
    },
    {
      key: 'view',
      label: 'View',
      actions: [
        {
          label: 'Visual Editor',
          onClick: () => {
            setMode('visual');
            setOpenMenu(null);
          },
        },
        {
          label: 'HTML Source Code',
          onClick: () => {
            setMode('html');
            setOpenMenu(null);
          },
        },
        {
          label: 'Live Content Preview',
          onClick: () => {
            setMode('preview');
            setOpenMenu(null);
          },
        },
        {
          label: fullscreen ? 'Exit Fullscreen' : 'Fullscreen',
          onClick: () => {
            setFullscreen((f) => !f);
            setOpenMenu(null);
          },
        },
      ],
    },
    {
      key: 'insert',
      label: 'Insert',
      actions: [
        { label: 'Image from Media Library', onClick: handleInsertImage },
        { label: 'Hyperlink', onClick: handleInsertLink },
        { label: 'Comparison Table', onClick: handleInsertTable },
        { label: 'Lead Capture Form', onClick: openLeadCaptureModal },
        { label: 'Apply Now CTA Banner', onClick: handleInsertApplyCta },
        { label: 'FAQ Block', onClick: handleInsertFaqBlock },
      ],
    },
    {
      key: 'format',
      label: 'Format',
      actions: [
        { label: 'Bold', onClick: () => exec('bold') },
        { label: 'Italic', onClick: () => exec('italic') },
        { label: 'Underline', onClick: () => exec('underline') },
        { label: 'Strikethrough', onClick: () => exec('strikeThrough') },
        { label: 'Clear Formatting', onClick: () => exec('removeFormat') },
      ],
    },
    {
      key: 'tools',
      label: 'Tools',
      actions: [
        {
          label: 'HTML Source Mode',
          onClick: () => {
            setMode(mode === 'html' ? 'visual' : 'html');
            setOpenMenu(null);
          },
        },
        {
          label: 'Keyboard Shortcuts',
          onClick: () => {
            setHelpOpen((h) => !h);
            setOpenMenu(null);
          },
        },
      ],
    },
    {
      key: 'table',
      label: 'Table',
      actions: [{ label: 'Insert 2×3 Details Table', onClick: handleInsertTable }],
    },
  ];

  const hasEmbeddedBlocks = contentSegments.some((s) => s.type !== 'html');

  return (
    <div
      onKeyDown={(e) => {
        if (e.altKey && e.key === '0') {
          e.preventDefault();
          setHelpOpen((h) => !h);
        }
      }}
      className={`border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col ${
        fullscreen ? 'fixed inset-4 z-50 shadow-2xl' : ''
      }`}
    >
      {/* Menu Bar */}
      <div className="bg-white border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2 relative">
        <div className="flex items-center flex-wrap gap-0.5 text-[13px] text-slate-700">
          {menuBarItems.map((menu) => (
            <div key={menu.key} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === menu.key ? null : menu.key)}
                className={`px-2.5 py-1 rounded hover:bg-slate-100 transition-colors ${
                  openMenu === menu.key ? 'bg-slate-100 text-slate-950 font-medium' : ''
                }`}
              >
                {menu.label}
              </button>
              {openMenu === menu.key && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-40">
                  {menu.actions.map((act) => (
                    <button
                      key={act.label}
                      type="button"
                      onClick={act.onClick}
                      className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Formatting Row 1 */}
      <div className="bg-white border-b border-slate-200 px-2.5 py-1.5 flex flex-wrap items-center gap-1 text-slate-700">
        <button type="button" onClick={() => exec('undo')} title="Undo" className="p-1.5 rounded hover:bg-slate-100">
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('redo')} title="Redo" className="p-1.5 rounded hover:bg-slate-100">
          <Redo2 className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-1" />

        <select
          aria-label="Block format"
          value={blockFormat}
          onChange={(e) => {
            const tag = e.target.value;
            setBlockFormat(tag);
            exec('formatBlock', tag);
          }}
          className="px-2.5 py-1 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-md focus:outline-none"
        >
          <option value="p">Paragraph</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="blockquote">Blockquote</option>
        </select>

        <span className="w-px h-5 bg-slate-200 mx-1" />

        <button type="button" onClick={() => exec('bold')} title="Bold" className="p-1.5 rounded hover:bg-slate-100">
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('italic')} title="Italic" className="p-1.5 rounded hover:bg-slate-100">
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('underline')} title="Underline" className="p-1.5 rounded hover:bg-slate-100">
          <Underline className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('strikeThrough')} title="Strikethrough" className="p-1.5 rounded hover:bg-slate-100">
          <Strikethrough className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-1" />

        <button type="button" onClick={() => exec('foreColor', '#0F172A')} title="Text Color" className="p-1.5 rounded hover:bg-slate-100 font-bold text-xs underline decoration-slate-900">
          A
        </button>
        <button type="button" onClick={() => exec('hiliteColor', '#FEF3C7')} title="Highlight" className="p-1.5 rounded hover:bg-slate-100">
          <Highlighter className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-1" />

        <button type="button" onClick={() => exec('justifyLeft')} title="Align Left" className="p-1.5 rounded hover:bg-slate-100">
          <AlignLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyCenter')} title="Align Center" className="p-1.5 rounded hover:bg-slate-100">
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyRight')} title="Align Right" className="p-1.5 rounded hover:bg-slate-100">
          <AlignRight className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('justifyFull')} title="Justify" className="p-1.5 rounded hover:bg-slate-100">
          <AlignJustify className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-1" />

        <button type="button" onClick={() => exec('insertUnorderedList')} title="Bullet List" className="p-1.5 rounded hover:bg-slate-100">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('insertOrderedList')} title="Numbered List" className="p-1.5 rounded hover:bg-slate-100">
          <ListOrdered className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('outdent')} title="Decrease Indent" className="p-1.5 rounded hover:bg-slate-100">
          <Outdent className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('indent')} title="Increase Indent" className="p-1.5 rounded hover:bg-slate-100">
          <Indent className="w-4 h-4" />
        </button>
      </div>

      {/* Formatting Row 2 */}
      <div className="bg-white border-b border-slate-200 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 text-slate-700">
        <button type="button" onClick={handleInsertLink} title="Insert Link" className="p-1.5 rounded hover:bg-slate-100">
          <Link2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => exec('unlink')} title="Remove Link" className="p-1.5 rounded hover:bg-slate-100">
          <Unlink className="w-4 h-4" />
        </button>
        <button type="button" onClick={handleInsertImage} title="Insert Image" className="p-1.5 rounded hover:bg-slate-100">
          <ImageIcon className="w-4 h-4" />
        </button>
        <button type="button" onClick={handleInsertTable} title="Insert Table" className="p-1.5 rounded hover:bg-slate-100">
          <TableIcon className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-slate-200 mx-0.5" />

        <button
          type="button"
          onClick={handleInsertFaqBlock}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-800"
        >
          <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
          <span>FAQ Block</span>
        </button>
        <button
          type="button"
          onClick={openLeadCaptureModal}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-800"
        >
          <FileText className="w-3.5 h-3.5 text-slate-600" />
          <span>Lead Form</span>
        </button>
        <button
          type="button"
          onClick={handleInsertApplyCta}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-red-50 text-xs font-medium text-[#DC2626]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Apply CTA</span>
        </button>
      </div>

      {/* Formatting Row 3 */}
      <div className="bg-white border-b border-slate-200 px-2.5 py-1.5 flex items-center gap-1 text-slate-700">
        <button
          type="button"
          onClick={() => setMode(mode === 'html' ? 'visual' : 'html')}
          title="HTML Source Code"
          className={`p-1.5 rounded ${mode === 'html' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
        >
          <Code2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setFullscreen((f) => !f)}
          title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          className="p-1.5 rounded hover:bg-slate-100"
        >
          {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === 'preview' ? 'visual' : 'preview')}
          title="Preview Content"
          className={`p-1.5 rounded ${mode === 'preview' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
        >
          <Eye className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('removeFormat')}
          title="Clear Formatting"
          className="p-1.5 rounded hover:bg-slate-100"
        >
          <RemoveFormatting className="w-4 h-4" />
        </button>
      </div>

      {linkPopoverOpen && (
        <div className="bg-slate-50 border-b border-slate-200 px-3 py-2.5 flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={linkUrlInput}
            onChange={(e) => {
              setLinkUrlInput(e.target.value);
              setLinkError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleConfirmLink();
              } else if (e.key === 'Escape') {
                setLinkPopoverOpen(false);
              }
            }}
            placeholder="https://... or /#courses"
            className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
          />
          <button
            type="button"
            onClick={handleConfirmLink}
            className="px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
          >
            Insert Link
          </button>
          <button
            type="button"
            onClick={() => {
              setLinkPopoverOpen(false);
              setLinkError('');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
          >
            Cancel
          </button>
          {linkError && <span className="text-xs text-red-600 w-full">{linkError}</span>}
        </div>
      )}

      {helpOpen && (
        <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 text-xs text-slate-600 flex items-center justify-between">
          <span>Shortcuts: Ctrl/Cmd+B Bold · Ctrl/Cmd+I Italic · Ctrl/Cmd+Z Undo · Use Heading 2/3 for auto TOC</span>
          <button type="button" onClick={() => setHelpOpen(false)} className="text-[#DC2626] font-semibold">
            Close
          </button>
        </div>
      )}

      {/* Editor Surface */}
      {mode === 'visual' ? (
        <div
          className={`flex-1 flex flex-col ${
            fullscreen ? 'min-h-0 overflow-y-auto' : 'min-h-[380px]'
          }`}
        >
          {contentSegments.map((seg, segIdx) => {
            if (seg.type === 'form') {
              const leadIdx = formIndexBySegmentIdx.get(segIdx) ?? 0;
              return (
                <div key={`editor-form-${segIdx}`} className="px-5 py-3">
                  <div className="relative group">
                    <div className="flex items-center justify-end gap-3 mb-1.5">
                      <button
                        type="button"
                        onClick={() => openEditLeadCaptureModal(leadIdx, seg)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF] hover:underline"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>Edit Form</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveBlockSegment(segIdx)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <GlobalAdmissionForm
                      variant="cms-apply-card"
                      sourceType="blog"
                      formName={`cms_inline_lead_form_${leadIdx + 1}`}
                      sourcePage={sourceBlogSlug ? `/blogs/${sourceBlogSlug}/` : '/blogs/'}
                      sourceBlogTitle={sourceBlogTitle || undefined}
                      sourceBlogSlug={sourceBlogSlug || undefined}
                      cardHeading={seg.formHeadline || 'Get Free Counseling'}
                      cardSubtitle={
                        seg.hasCustomSubtext
                          ? seg.formSubtext
                          : 'Fill the form and our team will call you back'
                      }
                      submitLabel={seg.ctaText || 'Apply Now'}
                    />
                  </div>
                </div>
              );
            }

            if (seg.type === 'cta') {
              return (
                <div key={`editor-cta-${segIdx}`} className="px-5 py-3">
                  <div className="rounded-xl bg-red-50 border border-dashed border-[#DC2626] p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-[#DC2626]">
                        Embedded Apply CTA Banner
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        Button: {seg.ctaText || 'Apply Now'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockSegment(segIdx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            }

            const isFirstOnlyChunk = !hasEmbeddedBlocks && segIdx === 0;
            const isTrailingChunk = segIdx === contentSegments.length - 1;
            return (
              <EditableHtmlChunk
                key={`editor-html-${segIdx}`}
                html={seg.html || ''}
                minHeightClass={
                  isFirstOnlyChunk
                    ? 'min-h-[360px]'
                    : isTrailingChunk
                      ? 'min-h-[100px]'
                      : 'min-h-[48px]'
                }
                placeholder={
                  isFirstOnlyChunk
                    ? 'Start writing your blog post...'
                    : isTrailingChunk
                      ? 'Continue writing below...'
                      : undefined
                }
                onFocusChunk={(el) => saveSelectionInChunk(el, segIdx)}
                onSelectionSnapshot={(el) => saveSelectionInChunk(el, segIdx)}
                onChangeHtml={(nextHtml) => commitChunkChange(segIdx, nextHtml)}
              />
            );
          })}
        </div>
      ) : mode === 'html' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={18}
          className="w-full flex-1 p-4 font-mono text-xs text-slate-800 bg-slate-50 focus:outline-none"
          placeholder="<h2>Section Heading</h2><p>Write article content...</p>"
        />
      ) : (
        <div className="flex-1 min-h-[380px] p-5 space-y-6">
          {contentSegments.map((seg, idx) => {
            if (seg.type === 'form') {
              return (
                <div key={`prev-form-${idx}`} className="my-4">
                  <GlobalAdmissionForm
                    variant="cms-apply-card"
                    sourceType="blog"
                    formName={`cms_preview_lead_form_${idx}`}
                    sourcePage={sourceBlogSlug ? `/blogs/${sourceBlogSlug}/` : '/blogs/'}
                    sourceBlogTitle={sourceBlogTitle || undefined}
                    sourceBlogSlug={sourceBlogSlug || undefined}
                    cardHeading={seg.formHeadline || 'Get Free Counseling'}
                    cardSubtitle={
                      seg.hasCustomSubtext
                        ? seg.formSubtext
                        : 'Fill the form and our team will call you back'
                    }
                    submitLabel={seg.ctaText || 'Apply Now'}
                  />
                </div>
              );
            }
            if (seg.type === 'cta') {
              return (
                <div
                  key={`prev-cta-${idx}`}
                  className="my-4 rounded-xl bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-4"
                >
                  <span className="text-sm font-semibold text-slate-900">Apply Now CTA Banner</span>
                  <span className="px-4 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-bold">
                    {seg.ctaText || 'Apply Now'}
                  </span>
                </div>
              );
            }
            return (
              <div
                key={`prev-html-${idx}`}
                className="prose prose-slate max-w-none [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_a]:text-[#DC2626] [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: seg.html || '' }}
              />
            );
          })}
        </div>
      )}

      {/* Footer status bar */}
      <div className="bg-white border-t border-slate-200 px-3 py-1.5 flex items-center justify-between text-xs text-slate-500">
        <button
          type="button"
          onClick={() => setHelpOpen((h) => !h)}
          className="hover:text-slate-800 transition-colors"
        >
          Press Alt+0 for help
        </button>
        <span className="tabular-nums font-medium">{wordCount} words</span>
      </div>

      {/* Insert Lead Capture Form Modal (matches Screenshot 1) */}
      {leadModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLeadModalOpen(false);
              setEditingLeadIndex(null);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="insert-lead-form-title"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-[520px] w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 id="insert-lead-form-title" className="text-xl font-bold text-slate-900">
                Insert Lead Capture Form
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setLeadModalOpen(false);
                  setEditingLeadIndex(null);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmLeadForm} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="cms-lead-form-headline"
                  className="block text-sm font-medium text-slate-500 mb-1.5"
                >
                  Form Headline
                </label>
                <input
                  id="cms-lead-form-headline"
                  type="text"
                  autoFocus
                  value={formHeadline}
                  onChange={(e) => setFormHeadline(e.target.value)}
                  placeholder="Get Free Counseling"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-lead-form-subtext"
                  className="block text-sm font-medium text-slate-500 mb-1.5"
                >
                  Subtext (Optional)
                </label>
                <input
                  id="cms-lead-form-subtext"
                  type="text"
                  value={formSubtext}
                  onChange={(e) => setFormSubtext(e.target.value)}
                  placeholder="Fill the form and our team will call you back"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="cms-lead-form-button"
                  className="block text-sm font-medium text-slate-500 mb-1.5"
                >
                  Button Text
                </label>
                <input
                  id="cms-lead-form-button"
                  type="text"
                  value={formButtonText}
                  onChange={(e) => setFormButtonText(e.target.value)}
                  placeholder="Apply Now"
                  className="w-full px-3.5 py-2.5 text-[15px] text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-500 focus:outline-none focus:border-[#0066FF] focus:ring-2 focus:ring-[#0066FF]/25"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setLeadModalOpen(false);
                    setEditingLeadIndex(null);
                  }}
                  className="px-5 py-2 rounded-lg bg-[#F1F3F5] hover:bg-slate-200 text-sm font-semibold text-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#0066FF] hover:bg-[#0052CC] text-sm font-semibold text-white transition-colors shadow-xs"
                >
                  {editingLeadIndex !== null ? 'Update Form' : 'Insert Form'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
