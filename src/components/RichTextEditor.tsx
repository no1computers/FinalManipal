import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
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
  chunkIndex: number;
  html: string;
  syncNonce: number;
  minHeightClass: string;
  placeholder?: string;
  registerChunkEl: (idx: number, el: HTMLDivElement | null) => void;
  onFocusChunk: (el: HTMLDivElement, idx: number) => void;
  onSelectionSnapshot: (el: HTMLDivElement, idx: number) => void;
  onChangeHtml: (nextHtml: string) => void;
}

function EditableHtmlChunk({
  chunkIndex,
  html,
  syncNonce,
  minHeightClass,
  placeholder,
  registerChunkEl,
  onFocusChunk,
  onSelectionSnapshot,
  onChangeHtml,
}: EditableHtmlChunkProps) {
  const chunkRef = useRef<HTMLDivElement>(null);
  const lastEmittedHtmlRef = useRef<string | null>(null);
  const lastAppliedSyncNonceRef = useRef<number>(-1);

  useEffect(() => {
    const el = chunkRef.current;
    registerChunkEl(chunkIndex, el);
    return () => registerChunkEl(chunkIndex, null);
  }, [chunkIndex, registerChunkEl]);

  useEffect(() => {
    const el = chunkRef.current;
    if (!el) return;
    const sanitized = sanitizeBlogHtml(html);
    const forceSync = lastAppliedSyncNonceRef.current !== syncNonce;
    if (forceSync || (sanitized !== lastEmittedHtmlRef.current && document.activeElement !== el)) {
      if (el.innerHTML !== sanitized) {
        el.innerHTML = sanitized;
      }
      lastEmittedHtmlRef.current = sanitized;
      lastAppliedSyncNonceRef.current = syncNonce;
    }
  }, [html, syncNonce]);

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const el = chunkRef.current;
    if (!el) return;

    const rawHtml = e.clipboardData?.getData('text/html') || '';
    const rawText = e.clipboardData?.getData('text/plain') || '';

    let cleanedHtml = rawHtml.trim() ? cleanPastedHtml(rawHtml) : '';
    if (cleanedHtml) {
      const probe = document.createElement('div');
      probe.innerHTML = cleanedHtml;
      const hasContent =
        Boolean(probe.querySelector('img, table, hr')) ||
        Boolean((probe.textContent || '').replace(/\u00a0/g, ' ').trim());
      if (!hasContent) {
        cleanedHtml = '';
      }
    }
    if (!cleanedHtml && rawText) {
      cleanedHtml = plainTextToHtml(rawText);
    }
    if (!cleanedHtml) return;

    el.focus({ preventScroll: true });
    const sel = window.getSelection();
    let range: Range;
    if (sel && sel.rangeCount > 0 && el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      range = sel.getRangeAt(0).cloneRange();
    } else {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }

    // If cursor is inside an existing <a> link and user pastes at the end of the link or pastes a block/multiline/phrase, escape outside <a>
    const enclosingAnchor =
      findEnclosingAnchor(range.startContainer, el) ||
      findEnclosingAnchor(range.endContainer, el);
    const hasBlockTags = /<(p|h[1-6]|ul|ol|li|blockquote|table|hr)\b/i.test(cleanedHtml);
    const plainLength = rawText.trim().length;
    const isAtAnchorEnd = Boolean(
      enclosingAnchor &&
        range.collapsed &&
        range.endContainer.nodeType === Node.TEXT_NODE &&
        range.endOffset >= (range.endContainer.textContent?.length ?? 0) &&
        (!enclosingAnchor.lastChild ||
          range.endContainer === enclosingAnchor.lastChild ||
          enclosingAnchor.lastChild.contains(range.endContainer))
    );
    if (enclosingAnchor && (isAtAnchorEnd || hasBlockTags || rawText.includes('\n') || plainLength >= 15)) {
      range.setStartAfter(enclosingAnchor);
      range.collapse(true);
      const nextSib = enclosingAnchor.nextSibling;
      const needsSpace =
        !nextSib ||
        nextSib.nodeType !== Node.TEXT_NODE ||
        !/^\s/.test(nextSib.textContent || '');
      if (needsSpace && !hasBlockTags) {
        const spaceNode = document.createTextNode(' ');
        range.insertNode(spaceNode);
        range.setStartAfter(spaceNode);
        range.collapse(true);
      }
    }

    // If pasting a single <p> inline inside an already populated block, unwrap <p> so it doesn't split unexpectedly
    let htmlToInsert = cleanedHtml;
    const pasteProbe = document.createElement('div');
    pasteProbe.innerHTML = cleanedHtml;
    if (
      pasteProbe.children.length === 1 &&
      pasteProbe.firstElementChild?.tagName === 'P' &&
      pasteProbe.childNodes.length === 1
    ) {
      let blockNode: Node | null = range.startContainer;
      while (blockNode && blockNode !== el) {
        if (
          blockNode.nodeType === Node.ELEMENT_NODE &&
          /^(P|H[2-5]|LI|BLOCKQUOTE|TD|TH)$/.test((blockNode as HTMLElement).tagName)
        ) {
          const existingBlockText = (blockNode.textContent || '').replace(/\u00a0/g, ' ').trim();
          if (existingBlockText.length > 0 && range.collapsed) {
            htmlToInsert = pasteProbe.firstElementChild.innerHTML;
          }
          break;
        }
        blockNode = blockNode.parentNode;
      }
    }

    range.deleteContents();
    const frag = range.createContextualFragment(htmlToInsert);
    const lastInserted = frag.lastChild;
    range.insertNode(frag);

    if (lastInserted) {
      const afterRange = document.createRange();
      afterRange.setStartAfter(lastInserted);
      afterRange.collapse(true);
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(afterRange);
      }
    }

    const cleaned = sanitizeBlogHtml(el.innerHTML);
    // If pre-existing legacy <font> or styled wrappers existed in DOM, normalize visible DOM once too
    if (el.querySelector('font, [class], [color], [face], [bgcolor]')) {
      el.innerHTML = cleaned;
    }
    lastEmittedHtmlRef.current = cleaned;
    onSelectionSnapshot(el, chunkIndex);
    onChangeHtml(cleaned);
  };

  return (
    <div
      ref={chunkRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onFocus={(e) => {
        onFocusChunk(e.currentTarget, chunkIndex);
        onSelectionSnapshot(e.currentTarget, chunkIndex);
      }}
      onPaste={handlePaste}
      onMouseUp={(e) => onSelectionSnapshot(e.currentTarget, chunkIndex)}
      onKeyUp={(e) => onSelectionSnapshot(e.currentTarget, chunkIndex)}
      onInput={(e) => {
        const cleaned = sanitizeBlogHtml(e.currentTarget.innerHTML);
        lastEmittedHtmlRef.current = cleaned;
        onChangeHtml(cleaned);
      }}
      className={`${minHeightClass} px-5 py-4 text-[15px] text-slate-800 leading-relaxed focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400
        [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_h2]:mt-5 [&_h2]:mb-2
        [&_h3]:font-serif [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 [&_h3]:mt-4 [&_h3]:mb-2
        [&_h4]:font-semibold [&_h4]:text-base [&_h4]:text-slate-900 [&_h4]:mt-3 [&_h4]:mb-1.5
        [&_p]:mb-3 [&_p]:text-slate-800 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_li]:text-slate-800
        [&_blockquote]:border-l-4 [&_blockquote]:border-[#DC2626] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_blockquote]:my-3
        [&_a]:text-[#DC2626] [&_a]:underline
        [&_table]:w-full [&_table]:border-collapse [&_th]:bg-slate-100 [&_th]:text-slate-900 [&_th]:p-2 [&_th]:border [&_td]:text-slate-800 [&_td]:p-2 [&_td]:border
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

function isEmptyContainerNode(node: ChildNode | null): boolean {
  if (!node) return true;
  if (node.nodeType === Node.TEXT_NODE) {
    return !(node.textContent || '').replace(/\u00a0/g, ' ').trim();
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return true;
  const el = node as HTMLElement;
  if (el.querySelector('img, table, hr, div[data-cms-block]')) return false;
  if (el.tagName === 'IMG' || el.tagName === 'HR' || el.tagName === 'TABLE') return false;
  const txt = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
  return txt.length === 0;
}

function trimEdgeEmptyShells(container: HTMLElement, side: 'trailing' | 'leading'): void {
  while (side === 'trailing' && container.lastChild && isEmptyContainerNode(container.lastChild)) {
    container.removeChild(container.lastChild);
  }
  while (side === 'leading' && container.firstChild && isEmptyContainerNode(container.firstChild)) {
    container.removeChild(container.firstChild);
  }
}

function splitChunkHtmlAtRange(
  chunkEl: HTMLDivElement,
  range: Range
): { beforeHtml: string; afterHtml: string } {
  const beforeRange = document.createRange();
  beforeRange.setStart(chunkEl, 0);
  beforeRange.setEnd(range.startContainer, range.startOffset);

  const afterRange = document.createRange();
  afterRange.setStart(range.endContainer, range.endOffset);
  afterRange.setEnd(chunkEl, chunkEl.childNodes.length);

  const beforeDiv = document.createElement('div');
  beforeDiv.appendChild(beforeRange.cloneContents());
  trimEdgeEmptyShells(beforeDiv, 'trailing');

  const afterDiv = document.createElement('div');
  afterDiv.appendChild(afterRange.cloneContents());
  trimEdgeEmptyShells(afterDiv, 'leading');

  return {
    beforeHtml: sanitizeBlogHtml(beforeDiv.innerHTML),
    afterHtml: sanitizeBlogHtml(afterDiv.innerHTML),
  };
}

function findEnclosingAnchor(node: Node | null, root: HTMLElement): HTMLAnchorElement | null {
  let curr: Node | null = node;
  while (curr && curr !== root) {
    if (curr.nodeType === Node.ELEMENT_NODE && (curr as HTMLElement).tagName === 'A') {
      return curr as HTMLAnchorElement;
    }
    curr = curr.parentNode;
  }
  return null;
}

function parseTopLevelNodes(html: string): ChildNode[] {
  const wrap = document.createElement('div');
  wrap.innerHTML = sanitizeBlogHtml(html);
  return Array.from(wrap.childNodes).filter((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      return Boolean((n.textContent || '').trim());
    }
    return true;
  });
}

function nodesToHtml(nodes: ChildNode[]): string {
  const wrap = document.createElement('div');
  for (const n of nodes) {
    wrap.appendChild(n);
  }
  return sanitizeBlogHtml(wrap.innerHTML);
}

function escapePlainText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return '';
  if (!normalized.includes('\n')) {
    return escapePlainText(normalized);
  }
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return '';
  if (paragraphs.length === 1 && !paragraphs[0].includes('\n')) {
    return `<p>${escapePlainText(paragraphs[0])}</p>`;
  }

  return paragraphs
    .map((para) => {
      const lines = para
        .split('\n')
        .map((line) => escapePlainText(line))
        .join('<br>');
      return `<p>${lines}</p>`;
    })
    .join('');
}

const PASTE_KEEP_TAGS = new Set([
  'H2',
  'H3',
  'H4',
  'H5',
  'P',
  'BR',
  'HR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'BLOCKQUOTE',
  'UL',
  'OL',
  'LI',
  'A',
  'IMG',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'TH',
  'TD',
  'CODE',
  'PRE',
]);

const PASTE_BLOCK_TAGS = new Set([
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'P',
  'DIV',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'TABLE',
  'THEAD',
  'TBODY',
  'TR',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'MAIN',
  'ASIDE',
  'PRE',
]);

function unwrapElement(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) {
    parent.insertBefore(el.firstChild, el);
  }
  parent.removeChild(el);
}

function cleanPastedHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawHtml, 'text/html');
    const body = doc.body;
    if (!body) return '';

    // 1. Strip non-content tags & comments (including MS Office XML/comments)
    const dropNodes: Node[] = [];
    const walker = doc.createTreeWalker(body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT);
    let curr: Node | null = walker.nextNode();
    while (curr) {
      if (curr.nodeType === Node.COMMENT_NODE) {
        dropNodes.push(curr);
      } else if (curr.nodeType === Node.ELEMENT_NODE) {
        const tag = (curr as Element).tagName.toUpperCase();
        if (
          tag === 'SCRIPT' ||
          tag === 'STYLE' ||
          tag === 'META' ||
          tag === 'LINK' ||
          tag === 'TITLE' ||
          tag === 'XML' ||
          tag === 'NOSCRIPT' ||
          tag === 'TEMPLATE' ||
          tag === 'OBJECT' ||
          tag === 'EMBED' ||
          tag === 'IFRAME' ||
          tag === 'SVG' ||
          tag.includes(':')
        ) {
          dropNodes.push(curr);
        }
      }
      curr = walker.nextNode();
    }
    for (const node of dropNodes) {
      node.parentNode?.removeChild(node);
    }

    // 2. Process elements bottom-up so unwrapping/replacing children never skips nodes
    const allElements = Array.from(body.querySelectorAll('*')).reverse();
    for (const el of allElements) {
      const tag = el.tagName.toUpperCase();
      const styleAttr = (el.getAttribute('style') || '').toLowerCase();
      const idAttr = (el.getAttribute('id') || '').toLowerCase();

      // Google Docs wraps entire pasted selections in <b id="docs-internal-guid-..." style="font-weight:normal;">
      if (
        (tag === 'B' || tag === 'STRONG') &&
        (idAttr.startsWith('docs-internal-guid-') ||
          /font-weight\s*:\s*(normal|[1-4]00)\b/.test(styleAttr))
      ) {
        unwrapElement(el);
        continue;
      }

      // Preserve semantic bold/italic expressed solely via CSS on <span> (Google Docs / Word)
      if (tag === 'SPAN') {
        const isBold =
          /font-weight\s*:\s*(bold|bolder|[6-9]00)\b/.test(styleAttr);
        const isItalic = /font-style\s*:\s*italic\b/.test(styleAttr);
        if (isBold || isItalic) {
          let inner: Node = doc.createDocumentFragment();
          while (el.firstChild) {
            inner.appendChild(el.firstChild);
          }
          if (isItalic) {
            const em = doc.createElement('em');
            em.appendChild(inner);
            inner = em;
          }
          if (isBold) {
            const strong = doc.createElement('strong');
            strong.appendChild(inner);
            inner = strong;
          }
          el.parentNode?.replaceChild(inner, el);
        } else {
          unwrapElement(el);
        }
        continue;
      }

      // Always unwrap legacy <font> and layout wrapper tags
      if (
        tag === 'FONT' ||
        tag === 'SECTION' ||
        tag === 'ARTICLE' ||
        tag === 'HEADER' ||
        tag === 'FOOTER' ||
        tag === 'ASIDE' ||
        tag === 'MAIN' ||
        tag === 'NAV' ||
        tag === 'FIGURE' ||
        tag === 'FIGCAPTION'
      ) {
        unwrapElement(el);
        continue;
      }

      // Normalize H1 -> H2 and H6 -> H4
      if (tag === 'H1' || tag === 'H6') {
        const replacement = doc.createElement(tag === 'H1' ? 'h2' : 'h4');
        while (el.firstChild) {
          replacement.appendChild(el.firstChild);
        }
        el.parentNode?.replaceChild(replacement, el);
        continue;
      }

      // Handle <div>: convert inline-only top-level div to <p>, otherwise unwrap
      if (tag === 'DIV') {
        const hasBlockChild = Array.from(el.children).some((child) =>
          PASTE_BLOCK_TAGS.has(child.tagName.toUpperCase())
        );
        const parentTag = el.parentElement?.tagName.toUpperCase() || '';
        const insideBlock =
          parentTag !== 'BODY' && PASTE_BLOCK_TAGS.has(parentTag);
        if (!hasBlockChild && !insideBlock && (el.textContent || '').trim()) {
          const p = doc.createElement('p');
          while (el.firstChild) {
            p.appendChild(el.firstChild);
          }
          el.parentNode?.replaceChild(p, el);
        } else {
          unwrapElement(el);
        }
        continue;
      }

      // Unwrap block-wrapping or unsafe <a> links
      if (tag === 'A') {
        const href = sanitizeSafeUrl(el.getAttribute('href') || '');
        const wrapsBlock = Array.from(el.querySelectorAll('*')).some((desc) =>
          PASTE_BLOCK_TAGS.has(desc.tagName.toUpperCase())
        );
        if (!href || wrapsBlock) {
          unwrapElement(el);
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name !== 'href' && name !== 'target' && name !== 'rel') {
            el.removeAttribute(attr.name);
          }
        }
        el.setAttribute('href', href);
        continue;
      }

      if (!PASTE_KEEP_TAGS.has(tag)) {
        unwrapElement(el);
        continue;
      }

      // Strip all foreign colors, fonts, classes, sizes, inline styles from kept elements
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (tag === 'IMG' && (name === 'src' || name === 'alt' || name === 'title')) {
          continue;
        }
        el.removeAttribute(attr.name);
      }
      if (tag === 'IMG') {
        const safeSrc = sanitizeSafeUrl(el.getAttribute('src') || '');
        if (!safeSrc) {
          el.parentNode?.removeChild(el);
        } else {
          el.setAttribute('src', safeSrc);
        }
      }
    }

    return sanitizeBlogHtml(body.innerHTML);
  } catch {
    return '';
  }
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
  const chunkElsRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const activeChunkElRef = useRef<HTMLDivElement | null>(null);
  const activeChunkIdxRef = useRef<number>(0);
  const savedRangeRef = useRef<Range | null>(null);
  const toolbarContainerRef = useRef<HTMLDivElement>(null);

  // Link modal/popover snapshot refs (preserved while typing inside URL input)
  const linkRangeSnapshotRef = useRef<Range | null>(null);
  const linkChunkIdxSnapshotRef = useRef<number>(0);
  const linkAnchorSnapshotRef = useRef<HTMLAnchorElement | null>(null);
  const linkSelectedTextSnapshotRef = useRef<string>('');
  const linkUrlInputRef = useRef<HTMLInputElement>(null);

  // Block insertion snapshot refs (preserved while Lead Capture modal or Media Picker is open)
  const insertRangeSnapshotRef = useRef<Range | null>(null);
  const insertChunkIdxSnapshotRef = useRef<number>(0);
  const insertHasCursorRef = useRef<boolean>(false);

  // Undo/redo stack for programmatic edits + typing
  const undoStackRef = useRef<string[]>([]);
  const redoStackRef = useRef<string[]>([]);
  const lastRecordedValueRef = useRef<string>(value);

  const [syncNonce, setSyncNonce] = useState(0);
  const [mode, setMode] = useState<'visual' | 'html' | 'preview'>('visual');
  const [fullscreen, setFullscreen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<ActiveMenuKey>(null);
  const [blockFormat, setBlockFormat] = useState('p');

  // Hyperlink popover state
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [linkTextInput, setLinkTextInput] = useState('');
  const [linkNewTab, setLinkNewTab] = useState(true);
  const [linkError, setLinkError] = useState('');
  const [linkSelectionPreview, setLinkSelectionPreview] = useState('');

  // Insert / Edit Lead Capture Form modal state
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLeadSegIdx, setEditingLeadSegIdx] = useState<number | null>(null);
  const [leadCursorHint, setLeadCursorHint] = useState('');
  const [formHeadline, setFormHeadline] = useState('');
  const [formSubtext, setFormSubtext] = useState('');
  const [formButtonText, setFormButtonText] = useState('');

  const bumpSync = useCallback(() => {
    setSyncNonce((n) => n + 1);
  }, []);

  const commitValue = useCallback(
    (nextHtml: string, options?: { syncDom?: boolean; recordHistory?: boolean }) => {
      const cleaned = sanitizeBlogHtml(nextHtml);
      if (options?.recordHistory !== false && cleaned !== lastRecordedValueRef.current) {
        undoStackRef.current.push(lastRecordedValueRef.current);
        if (undoStackRef.current.length > 60) {
          undoStackRef.current.shift();
        }
        redoStackRef.current = [];
        lastRecordedValueRef.current = cleaned;
      }
      onChange(cleaned);
      if (options?.syncDom) {
        bumpSync();
      }
    },
    [onChange, bumpSync]
  );

  // Sync external document load into history baseline
  useEffect(() => {
    if (value !== lastRecordedValueRef.current) {
      lastRecordedValueRef.current = value;
    }
  }, [value]);

  const registerChunkEl = useCallback((idx: number, el: HTMLDivElement | null) => {
    if (el) {
      chunkElsRef.current.set(idx, el);
      if (idx === activeChunkIdxRef.current || !activeChunkElRef.current) {
        activeChunkElRef.current = el;
      }
    } else {
      chunkElsRef.current.delete(idx);
    }
  }, []);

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

  const saveSelectionInChunk = useCallback((el: HTMLDivElement | null, chunkIdx: number) => {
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
  }, []);

  // Track live selection changes reliably (keyboard selections, mouse drags ending outside box, etc.)
  useEffect(() => {
    if (mode !== 'visual') return;
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      for (const [idx, el] of chunkElsRef.current.entries()) {
        if (el && document.body.contains(el) && el.contains(range.commonAncestorContainer)) {
          activeChunkElRef.current = el;
          activeChunkIdxRef.current = idx;
          savedRangeRef.current = range.cloneRange();
          try {
            const fmt = (document.queryCommandValue('formatBlock') || 'p')
              .toLowerCase()
              .replace(/[<>]/g, '');
            if (['p', 'h2', 'h3', 'h4', 'blockquote'].includes(fmt)) {
              setBlockFormat(fmt);
            }
          } catch {
            // Ignore queryCommandValue edge errors
          }
          break;
        }
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, [mode]);

  // Close open dropdown menu on outside click, and close popovers/modals on Escape
  useEffect(() => {
    if (!openMenu && !linkPopoverOpen && !leadModalOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (
        openMenu &&
        toolbarContainerRef.current &&
        !toolbarContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setLinkPopoverOpen(false);
        setLeadModalOpen(false);
        setEditingLeadSegIdx(null);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, linkPopoverOpen, leadModalOpen]);

  const commitChunkChange = useCallback(
    (segIdx: number, nextChunkHtml: string, syncDom = false) => {
      const updated = contentSegments.map((seg, idx) =>
        idx === segIdx ? { ...seg, html: nextChunkHtml } : seg
      );
      commitValue(serializeSegments(updated), { syncDom });
    },
    [contentSegments, commitValue]
  );

  const captureActiveSelectionSnapshot = useCallback((): {
    el: HTMLDivElement | null;
    idx: number;
    range: Range | null;
  } => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const liveRange = sel.getRangeAt(0);
      for (const [idx, el] of chunkElsRef.current.entries()) {
        if (el && document.body.contains(el) && el.contains(liveRange.commonAncestorContainer)) {
          const cloned = liveRange.cloneRange();
          savedRangeRef.current = cloned;
          activeChunkElRef.current = el;
          activeChunkIdxRef.current = idx;
          return { el, idx, range: cloned };
        }
      }
    }

    const storedRange = savedRangeRef.current;
    const storedIdx = activeChunkIdxRef.current;
    const storedEl = chunkElsRef.current.get(storedIdx) ?? activeChunkElRef.current;
    if (
      storedEl &&
      document.body.contains(storedEl) &&
      storedRange &&
      storedEl.contains(storedRange.commonAncestorContainer)
    ) {
      return { el: storedEl, idx: storedIdx, range: storedRange.cloneRange() };
    }

    const fallbackIdx = chunkElsRef.current.has(storedIdx)
      ? storedIdx
      : (Array.from(chunkElsRef.current.keys()).pop() ?? 0);
    const fallbackEl = chunkElsRef.current.get(fallbackIdx) ?? null;
    return { el: fallbackEl, idx: fallbackIdx, range: null };
  }, []);

  const restoreRangeIntoChunk = (el: HTMLDivElement, range: Range | null): boolean => {
    el.focus({ preventScroll: true });
    if (!range || !el.contains(range.commonAncestorContainer)) {
      return false;
    }
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    sel.addRange(range);
    return true;
  };

  const handleUndo = () => {
    setOpenMenu(null);
    if (undoStackRef.current.length > 0) {
      const prev = undoStackRef.current.pop()!;
      redoStackRef.current.push(value);
      lastRecordedValueRef.current = prev;
      onChange(prev);
      bumpSync();
      return;
    }
    exec('undo');
  };

  const handleRedo = () => {
    setOpenMenu(null);
    if (redoStackRef.current.length > 0) {
      const next = redoStackRef.current.pop()!;
      undoStackRef.current.push(value);
      lastRecordedValueRef.current = next;
      onChange(next);
      bumpSync();
      return;
    }
    exec('redo');
  };

  const exec = (cmd: string, arg?: string) => {
    setOpenMenu(null);
    if (mode !== 'visual') setMode('visual');
    const snap = captureActiveSelectionSnapshot();
    window.setTimeout(() => {
      const targetEl =
        (snap.el && document.body.contains(snap.el) ? snap.el : null) ||
        chunkElsRef.current.get(snap.idx) ||
        chunkElsRef.current.get(0) ||
        null;
      const targetIdx = snap.idx;
      if (targetEl && document.body.contains(targetEl)) {
        restoreRangeIntoChunk(targetEl, snap.range);
        document.execCommand(cmd, false, arg);
        saveSelectionInChunk(targetEl, targetIdx);
        commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML));
      }
    }, 0);
  };

  // Insert inline/table/image snippet at exact saved cursor Range (never jumps to start)
  const insertHtmlAtCursor = (
    snippet: string,
    overrideSnapshot?: { el: HTMLDivElement | null; idx: number; range: Range | null }
  ) => {
    setOpenMenu(null);
    if (mode === 'html') {
      commitValue(`${value}\n${snippet}`, { syncDom: true });
      return;
    }
    if (mode === 'preview') setMode('visual');

    const snap = overrideSnapshot ?? captureActiveSelectionSnapshot();
    window.setTimeout(() => {
      const targetEl =
        (snap.el && document.body.contains(snap.el) ? snap.el : null) ||
        chunkElsRef.current.get(snap.idx) ||
        null;
      const targetIdx = snap.idx;

      if (targetEl && document.body.contains(targetEl)) {
        const restored = restoreRangeIntoChunk(targetEl, snap.range);
        let inserted = false;

        if (restored) {
          try {
            inserted = document.execCommand('insertHTML', false, snippet);
          } catch {
            inserted = false;
          }
          if (!inserted && snap.range) {
            try {
              const range = snap.range;
              range.deleteContents();
              const frag = range.createContextualFragment(snippet);
              const lastNode = frag.lastChild;
              range.insertNode(frag);
              if (lastNode) {
                range.setStartAfter(lastNode);
                range.collapse(true);
                const sel = window.getSelection();
                sel?.removeAllRanges();
                sel?.addRange(range);
              }
              inserted = true;
            } catch {
              inserted = false;
            }
          }
        }

        if (!inserted) {
          targetEl.innerHTML = `${targetEl.innerHTML}${snippet}`;
        }
        saveSelectionInChunk(targetEl, targetIdx);
        commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML), true);
      } else {
        commitValue(`${value}${snippet}`, { syncDom: true });
      }
    }, 0);
  };

  // Deterministic block-level shortcode insertion (lead-form / apply-cta) at exact cursor line
  const insertCmsBlockAtCursor = (
    blockTagHtml: string,
    snapshot?: { idx: number; range: Range | null }
  ) => {
    setOpenMenu(null);
    if (mode === 'html') {
      commitValue(`${value}\n${blockTagHtml}\n<p></p>`, { syncDom: true });
      return;
    }
    if (mode === 'preview') setMode('visual');

    const targetIdx = snapshot ? snapshot.idx : activeChunkIdxRef.current;
    const range = snapshot ? snapshot.range : savedRangeRef.current;
    const targetEl = chunkElsRef.current.get(targetIdx) ?? null;

    if (
      targetEl &&
      document.body.contains(targetEl) &&
      range &&
      targetEl.contains(range.commonAncestorContainer)
    ) {
      const { beforeHtml, afterHtml } = splitChunkHtmlAtRange(targetEl, range);
      const beforeChunk = beforeHtml ? `${beforeHtml}` : '';
      const afterChunk = afterHtml || '<p><br></p>';

      const nextSegments: BlogContentSegment[] = [];
      contentSegments.forEach((seg, idx) => {
        if (idx !== targetIdx) {
          nextSegments.push(seg);
          return;
        }
        if (beforeChunk) {
          nextSegments.push({ type: 'html', html: beforeChunk });
        }
        nextSegments.push({ type: 'html', html: blockTagHtml });
        nextSegments.push({ type: 'html', html: afterChunk });
      });

      const nextFullHtml = serializeSegments(nextSegments);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      savedRangeRef.current = null;
      const nextAfterChunkIdx = beforeChunk ? targetIdx + 2 : targetIdx + 1;
      activeChunkIdxRef.current = nextAfterChunkIdx;
      commitValue(nextFullHtml, { syncDom: true });
      return;
    }

    // No cursor snapshot available (user hasn't clicked inside editor body yet): append cleanly after existing content
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    savedRangeRef.current = null;
    commitValue(`${value}${blockTagHtml}<p><br></p>`, { syncDom: true });
  };

  const handleInsertLink = () => {
    setOpenMenu(null);
    setLinkError('');

    const snap = captureActiveSelectionSnapshot();
    linkChunkIdxSnapshotRef.current = snap.idx;
    linkRangeSnapshotRef.current = snap.range;

    let detectedAnchor: HTMLAnchorElement | null = null;
    let selectedText = '';

    if (snap.el && snap.range && snap.el.contains(snap.range.commonAncestorContainer)) {
      detectedAnchor = findEnclosingAnchor(snap.range.commonAncestorContainer, snap.el);
      selectedText = snap.range.toString();
      if (!selectedText && detectedAnchor) {
        selectedText = detectedAnchor.textContent || '';
      }
    }

    linkAnchorSnapshotRef.current = detectedAnchor;
    linkSelectedTextSnapshotRef.current = selectedText;
    setLinkSelectionPreview(selectedText.trim());

    if (detectedAnchor) {
      const existingHref = detectedAnchor.getAttribute('href') || 'https://';
      setLinkUrlInput(existingHref);
      setLinkTextInput(detectedAnchor.textContent || '');
      setLinkNewTab(detectedAnchor.getAttribute('target') === '_blank');
    } else {
      setLinkUrlInput('https://');
      setLinkTextInput(selectedText);
      setLinkNewTab(true);
    }

    setLinkPopoverOpen(true);
    window.setTimeout(() => {
      linkUrlInputRef.current?.focus();
      linkUrlInputRef.current?.select();
    }, 10);
  };

  const handleConfirmLink = () => {
    const rawUrl = linkUrlInput.trim();
    const safeUrl = sanitizeSafeUrl(
      rawUrl && !/^([a-z]+:|\/|#)/i.test(rawUrl) && rawUrl.includes('.')
        ? `https://${rawUrl}`
        : rawUrl
    );
    if (!safeUrl) {
      setLinkError('Enter a valid https://, http://, or /path URL.');
      return;
    }

    const customText = linkTextInput.trim();

    if (mode === 'html') {
      setLinkPopoverOpen(false);
      setLinkError('');
      const escapedHref = escapeHtmlAttr(safeUrl);
      const attrs = linkNewTab ? ` target="_blank" rel="noopener noreferrer"` : '';
      const anchorText = customText || safeUrl;
      const escapedText = anchorText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      insertHtmlAtCursor(`<a href="${escapedHref}"${attrs}>${escapedText}</a>`);
      return;
    }

    const targetIdx = linkChunkIdxSnapshotRef.current;
    const targetEl =
      chunkElsRef.current.get(targetIdx) ?? chunkElsRef.current.get(0) ?? null;
    const savedRange = linkRangeSnapshotRef.current;
    const existingAnchor = linkAnchorSnapshotRef.current;

    setLinkPopoverOpen(false);
    setLinkError('');

    if (!targetEl || !document.body.contains(targetEl)) {
      const escapedHref = escapeHtmlAttr(safeUrl);
      const attrs = linkNewTab ? ` target="_blank" rel="noopener noreferrer"` : '';
      const anchorText = customText || safeUrl;
      commitValue(`${value}<p><a href="${escapedHref}"${attrs}>${anchorText}</a></p>`, {
        syncDom: true,
      });
      return;
    }

    // 1. Editing an existing <a> link
    if (existingAnchor && targetEl.contains(existingAnchor)) {
      existingAnchor.setAttribute('href', safeUrl);
      if (linkNewTab) {
        existingAnchor.setAttribute('target', '_blank');
        existingAnchor.setAttribute('rel', 'noopener noreferrer');
      } else {
        existingAnchor.removeAttribute('target');
        existingAnchor.removeAttribute('rel');
      }
      if (customText && customText !== (existingAnchor.textContent || '').trim()) {
        existingAnchor.textContent = customText;
      }
      commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML), true);
      linkRangeSnapshotRef.current = null;
      linkAnchorSnapshotRef.current = null;
      return;
    }

    // 2. Wrap exact selected text OR insert at exact caret inside targetEl
    if (savedRange && targetEl.contains(savedRange.commonAncestorContainer)) {
      const anchor = document.createElement('a');
      anchor.setAttribute('href', safeUrl);
      if (linkNewTab) {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      }

      if (!savedRange.collapsed) {
        const textUnchanged =
          !customText ||
          customText === linkSelectedTextSnapshotRef.current.trim();
        if (textUnchanged) {
          anchor.appendChild(savedRange.extractContents());
        } else {
          savedRange.deleteContents();
          anchor.textContent = customText;
        }
        savedRange.insertNode(anchor);
      } else {
        anchor.textContent = customText || safeUrl;
        savedRange.insertNode(anchor);
      }

      // Insert separating space after newly inserted <a> so typing/pasting never continues inside the red link
      const nextSib = anchor.nextSibling;
      let cursorAnchor: Node = anchor;
      if (
        !nextSib ||
        nextSib.nodeType !== Node.TEXT_NODE ||
        !/^\s/.test(nextSib.textContent || '')
      ) {
        const spaceNode = document.createTextNode(' ');
        anchor.parentNode?.insertBefore(spaceNode, nextSib);
        cursorAnchor = spaceNode;
      }

      const afterRange = document.createRange();
      afterRange.setStartAfter(cursorAnchor);
      afterRange.collapse(true);
      savedRangeRef.current = afterRange;
      activeChunkIdxRef.current = targetIdx;

      const sel = window.getSelection();
      if (sel) {
        targetEl.focus({ preventScroll: true });
        sel.removeAllRanges();
        sel.addRange(afterRange);
      }

      commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML), true);
      linkRangeSnapshotRef.current = null;
      linkAnchorSnapshotRef.current = null;
      return;
    }

    // 3. Fallback when editor was never focused: append a clean paragraph at END (NEVER prepend to title)
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.setAttribute('href', safeUrl);
    if (linkNewTab) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
    a.textContent = customText || safeUrl;
    p.appendChild(a);
    targetEl.appendChild(p);
    commitChunkChange(targetIdx, sanitizeBlogHtml(targetEl.innerHTML), true);
    linkRangeSnapshotRef.current = null;
    linkAnchorSnapshotRef.current = null;
  };

  const handleInsertTable = () => {
    const snap = captureActiveSelectionSnapshot();
    insertHtmlAtCursor(
      '<table><thead><tr><th>Parameter</th><th>Details</th></tr></thead><tbody><tr><td>Duration</td><td>2 Years (4 Semesters)</td></tr><tr><td>Recognition</td><td>UGC-Entitled &amp; NAAC Accredited</td></tr></tbody></table><p><br></p>',
      snap
    );
  };

  const handleInsertImage = () => {
    setOpenMenu(null);
    const snap = captureActiveSelectionSnapshot();
    onOpenMediaPicker((url, alt) => {
      const safeSrc = sanitizeSafeUrl(url);
      if (!safeSrc) return;
      const escapedSrc = escapeHtmlAttr(safeSrc);
      const safeAlt = escapeHtmlAttr(alt || 'Online Manipal article image');
      insertHtmlAtCursor(`<p><img src="${escapedSrc}" alt="${safeAlt}" /></p>`, snap);
    });
  };

  const handleInsertFaqBlock = () => {
    setOpenMenu(null);
    if (onInsertFaqSection) {
      onInsertFaqSection();
    } else {
      insertHtmlAtCursor(
        '<h2>Frequently Asked Questions</h2><h3>Is Online Manipal UGC-entitled?</h3><p>Yes, degrees from MAHE, Manipal University Jaipur, and Sikkim Manipal University are UGC-entitled.</p><p><br></p>'
      );
    }
  };

  const handleInsertApplyCta = () => {
    const snap = captureActiveSelectionSnapshot();
    insertCmsBlockAtCursor(
      '<div data-cms-block="apply-cta" data-cta-text="Apply Now"></div>',
      { idx: snap.idx, range: snap.range }
    );
  };

  const openLeadCaptureModal = () => {
    setOpenMenu(null);
    const snap = captureActiveSelectionSnapshot();
    insertChunkIdxSnapshotRef.current = snap.idx;
    insertRangeSnapshotRef.current = snap.range;
    const hasCursor = Boolean(
      snap.el && snap.range && snap.el.contains(snap.range.commonAncestorContainer)
    );
    insertHasCursorRef.current = hasCursor;

    setEditingLeadSegIdx(null);
    setLeadCursorHint(
      hasCursor
        ? 'Will be inserted right at your cursor position in the article.'
        : 'Tip: Click inside a paragraph first to place this form between sections (currently no cursor active — will insert at end).'
    );
    setFormHeadline('');
    setFormSubtext('');
    setFormButtonText('');
    setLeadModalOpen(true);
  };

  const openEditLeadCaptureModal = (segIdx: number, seg: BlogContentSegment) => {
    setOpenMenu(null);
    setEditingLeadSegIdx(segIdx);
    setLeadCursorHint('');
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

    if (editingLeadSegIdx !== null) {
      const updatedSegments = contentSegments.map((seg, idx) =>
        idx === editingLeadSegIdx ? { ...seg, rawTag: tagHtml } : seg
      );
      commitValue(serializeSegments(updatedSegments), { syncDom: true });
    } else {
      insertCmsBlockAtCursor(tagHtml, {
        idx: insertChunkIdxSnapshotRef.current,
        range: insertRangeSnapshotRef.current,
      });
    }

    onLeadFormCreated?.({
      headline: finalHeadline,
      subtext: finalSubtext,
      buttonText: finalButtonText,
    });

    setLeadModalOpen(false);
    setEditingLeadSegIdx(null);
  };

  const handleRemoveBlockSegment = (targetSegIdx: number) => {
    const nextSegments = contentSegments.filter((_, idx) => idx !== targetSegIdx);
    commitValue(serializeSegments(nextSegments), { syncDom: true });
  };

  // Allow moving an embedded form or CTA block up/down one paragraph block at a time
  const handleMoveBlockSegment = (targetSegIdx: number, direction: 'up' | 'down') => {
    const next = [...contentSegments];
    const blockSeg = next[targetSegIdx];
    if (!blockSeg || blockSeg.type === 'html') return;

    if (direction === 'up') {
      if (targetSegIdx === 0) return;
      const prevSeg = next[targetSegIdx - 1];
      if (prevSeg.type !== 'html') {
        next[targetSegIdx - 1] = blockSeg;
        next[targetSegIdx] = prevSeg;
        commitValue(serializeSegments(next), { syncDom: true });
        return;
      }
      const prevNodes = parseTopLevelNodes(prevSeg.html || '');
      if (prevNodes.length <= 1) {
        // Swap with the whole previous HTML chunk
        const nextSeg = next[targetSegIdx + 1];
        if (nextSeg && nextSeg.type === 'html') {
          next[targetSegIdx + 1] = {
            type: 'html',
            html: `${prevSeg.html || ''}${nextSeg.html || ''}`,
          };
          next.splice(targetSegIdx - 1, 1);
        } else {
          next[targetSegIdx - 1] = blockSeg;
          next[targetSegIdx] = prevSeg;
        }
      } else {
        const movedNode = prevNodes.pop()!;
        const movedHtml = nodesToHtml([movedNode]);
        next[targetSegIdx - 1] = { type: 'html', html: nodesToHtml(prevNodes) };
        const afterSeg = next[targetSegIdx + 1];
        if (afterSeg && afterSeg.type === 'html') {
          next[targetSegIdx + 1] = {
            type: 'html',
            html: `${movedHtml}${afterSeg.html || ''}`,
          };
        } else {
          next.splice(targetSegIdx + 1, 0, { type: 'html', html: movedHtml });
        }
      }
      commitValue(serializeSegments(next), { syncDom: true });
      return;
    }

    // Move down
    if (targetSegIdx >= next.length - 1) return;
    const afterSeg = next[targetSegIdx + 1];
    if (afterSeg.type !== 'html') {
      next[targetSegIdx + 1] = blockSeg;
      next[targetSegIdx] = afterSeg;
      commitValue(serializeSegments(next), { syncDom: true });
      return;
    }
    const afterNodes = parseTopLevelNodes(afterSeg.html || '');
    if (afterNodes.length === 0) return;
    if (afterNodes.length === 1) {
      const prevSeg = next[targetSegIdx - 1];
      if (prevSeg && prevSeg.type === 'html') {
        next[targetSegIdx - 1] = {
          type: 'html',
          html: `${prevSeg.html || ''}${afterSeg.html || ''}`,
        };
        next.splice(targetSegIdx + 1, 1);
      } else {
        next[targetSegIdx + 1] = blockSeg;
        next[targetSegIdx] = afterSeg;
      }
    } else {
      const movedNode = afterNodes.shift()!;
      const movedHtml = nodesToHtml([movedNode]);
      next[targetSegIdx + 1] = { type: 'html', html: nodesToHtml(afterNodes) };
      const prevSeg = next[targetSegIdx - 1];
      if (prevSeg && prevSeg.type === 'html') {
        next[targetSegIdx - 1] = {
          type: 'html',
          html: `${prevSeg.html || ''}${movedHtml}`,
        };
      } else {
        next.splice(targetSegIdx, 0, { type: 'html', html: movedHtml });
      }
    }
    commitValue(serializeSegments(next), { syncDom: true });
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
            commitValue('<p></p>', { syncDom: true });
            setOpenMenu(null);
          },
        },
      ],
    },
    {
      key: 'edit',
      label: 'Edit',
      actions: [
        { label: 'Undo', onClick: handleUndo },
        { label: 'Redo', onClick: handleRedo },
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
            bumpSync();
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
            const nextMode = mode === 'html' ? 'visual' : 'html';
            setMode(nextMode);
            if (nextMode === 'visual') bumpSync();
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
      {/* Toolbar wrapper (outside-click checks this ref; all buttons preventDefault onMouseDown to keep editor selection intact) */}
      <div ref={toolbarContainerRef}>
        {/* Menu Bar */}
        <div className="bg-white border-b border-slate-200 px-3 py-1.5 flex items-center justify-between gap-2 relative">
          <div className="flex items-center flex-wrap gap-0.5 text-[13px] text-slate-700">
            {menuBarItems.map((menu) => (
              <div key={menu.key} className="relative">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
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
                        onMouseDown={(e) => e.preventDefault()}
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
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleUndo} title="Undo" className="p-1.5 rounded hover:bg-slate-100">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleRedo} title="Redo" className="p-1.5 rounded hover:bg-slate-100">
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <select
            aria-label="Block format"
            value={blockFormat}
            onChange={(e) => {
              const tag = e.target.value;
              setBlockFormat(tag);
              exec('formatBlock', `<${tag}>`);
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

          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('bold')} title="Bold" className="p-1.5 rounded hover:bg-slate-100">
            <Bold className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('italic')} title="Italic" className="p-1.5 rounded hover:bg-slate-100">
            <Italic className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('underline')} title="Underline" className="p-1.5 rounded hover:bg-slate-100">
            <Underline className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('strikeThrough')} title="Strikethrough" className="p-1.5 rounded hover:bg-slate-100">
            <Strikethrough className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('removeFormat')} title="Clear Inline Color & Formatting" className="p-1.5 rounded hover:bg-slate-100">
            <RemoveFormatting className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('hiliteColor', '#FEF3C7')} title="Highlight" className="p-1.5 rounded hover:bg-slate-100">
            <Highlighter className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyLeft')} title="Align Left" className="p-1.5 rounded hover:bg-slate-100">
            <AlignLeft className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyCenter')} title="Align Center" className="p-1.5 rounded hover:bg-slate-100">
            <AlignCenter className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyRight')} title="Align Right" className="p-1.5 rounded hover:bg-slate-100">
            <AlignRight className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('justifyFull')} title="Justify" className="p-1.5 rounded hover:bg-slate-100">
            <AlignJustify className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 mx-1" />

          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')} title="Bullet List" className="p-1.5 rounded hover:bg-slate-100">
            <List className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')} title="Numbered List" className="p-1.5 rounded hover:bg-slate-100">
            <ListOrdered className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('outdent')} title="Decrease Indent" className="p-1.5 rounded hover:bg-slate-100">
            <Outdent className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('indent')} title="Increase Indent" className="p-1.5 rounded hover:bg-slate-100">
            <Indent className="w-4 h-4" />
          </button>
        </div>

        {/* Formatting Row 2 */}
        <div className="bg-white border-b border-slate-200 px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 text-slate-700">
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertLink} title="Insert or Edit Link" className="p-1.5 rounded hover:bg-slate-100">
            <Link2 className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('unlink')} title="Remove Link" className="p-1.5 rounded hover:bg-slate-100">
            <Unlink className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertImage} title="Insert Image" className="p-1.5 rounded hover:bg-slate-100">
            <ImageIcon className="w-4 h-4" />
          </button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertTable} title="Insert Table" className="p-1.5 rounded hover:bg-slate-100">
            <TableIcon className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-200 mx-0.5" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleInsertFaqBlock}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-800"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
            <span>FAQ Block</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openLeadCaptureModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-100 text-xs font-medium text-slate-800"
          >
            <FileText className="w-3.5 h-3.5 text-slate-600" />
            <span>Lead Form</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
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
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const nextMode = mode === 'html' ? 'visual' : 'html';
              setMode(nextMode);
              if (nextMode === 'visual') bumpSync();
            }}
            title="HTML Source Code"
            className={`p-1.5 rounded ${mode === 'html' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
          >
            <Code2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setFullscreen((f) => !f)}
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="p-1.5 rounded hover:bg-slate-100"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const nextMode = mode === 'preview' ? 'visual' : 'preview';
              setMode(nextMode);
              if (nextMode === 'visual') bumpSync();
            }}
            title="Preview Content"
            className={`p-1.5 rounded ${mode === 'preview' ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => exec('removeFormat')}
            title="Clear Formatting"
            className="p-1.5 rounded hover:bg-slate-100"
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
        </div>
      </div>

      {linkPopoverOpen && (
        <div className="bg-slate-50 border-b border-slate-200 px-3 py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              {linkAnchorSnapshotRef.current
                ? 'Editing link:'
                : linkSelectionPreview
                  ? `Selected text: "${linkSelectionPreview.slice(0, 80)}${linkSelectionPreview.length > 80 ? '...' : ''}"`
                  : 'Inserting link at cursor position:'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={linkUrlInputRef}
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
              placeholder="URL (e.g. https://deb.ugc.ac.in/ or /#courses)"
              className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
            />
            <input
              type="text"
              value={linkTextInput}
              onChange={(e) => setLinkTextInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirmLink();
                } else if (e.key === 'Escape') {
                  setLinkPopoverOpen(false);
                }
              }}
              placeholder="Link anchor text (optional)"
              className="flex-1 min-w-[160px] px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
            />
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 px-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={linkNewTab}
                onChange={(e) => setLinkNewTab(e.target.checked)}
                className="accent-[#DC2626] w-3.5 h-3.5"
              />
              <span>New tab</span>
            </label>
            <button
              type="button"
              onClick={handleConfirmLink}
              className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
            >
              {linkAnchorSnapshotRef.current ? 'Update Link' : 'Apply Link'}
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
          </div>
          {linkError && <div className="text-xs text-red-600">{linkError}</div>}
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
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Embedded Lead Capture Form #{leadIdx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={segIdx === 0}
                          onClick={() => handleMoveBlockSegment(segIdx, 'up')}
                          title="Move form up one paragraph"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950 disabled:opacity-35"
                        >
                          <ArrowUp className="w-3 h-3" aria-hidden="true" />
                          <span>Move Up</span>
                        </button>
                        <button
                          type="button"
                          disabled={segIdx >= contentSegments.length - 1}
                          onClick={() => handleMoveBlockSegment(segIdx, 'down')}
                          title="Move form down one paragraph"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950 disabled:opacity-35"
                        >
                          <ArrowDown className="w-3 h-3" aria-hidden="true" />
                          <span>Move Down</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditLeadCaptureModal(segIdx, seg)}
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
                  <div className="rounded-xl bg-red-50 border border-dashed border-[#DC2626] p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-[#DC2626]">
                        Embedded Apply CTA Banner
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">
                        Button: {seg.ctaText || 'Apply Now'}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={segIdx === 0}
                        onClick={() => handleMoveBlockSegment(segIdx, 'up')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950 disabled:opacity-35"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Up</span>
                      </button>
                      <button
                        type="button"
                        disabled={segIdx >= contentSegments.length - 1}
                        onClick={() => handleMoveBlockSegment(segIdx, 'down')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-950 disabled:opacity-35"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Down</span>
                      </button>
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
                </div>
              );
            }

            const isFirstOnlyChunk = !hasEmbeddedBlocks && segIdx === 0;
            const isTrailingChunk = segIdx === contentSegments.length - 1;
            return (
              <EditableHtmlChunk
                key={`editor-html-${segIdx}`}
                chunkIndex={segIdx}
                html={seg.html || ''}
                syncNonce={syncNonce}
                registerChunkEl={registerChunkEl}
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
                onFocusChunk={(el, idx) => saveSelectionInChunk(el, idx)}
                onSelectionSnapshot={(el, idx) => saveSelectionInChunk(el, idx)}
                onChangeHtml={(nextHtml) => commitChunkChange(segIdx, nextHtml, false)}
              />
            );
          })}
        </div>
      ) : mode === 'html' ? (
        <textarea
          value={value}
          onChange={(e) => commitValue(e.target.value, { recordHistory: true })}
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

      {/* Insert / Edit Lead Capture Form Modal */}
      {leadModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLeadModalOpen(false);
              setEditingLeadSegIdx(null);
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
                {editingLeadSegIdx !== null ? 'Edit Lead Capture Form' : 'Insert Lead Capture Form'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setLeadModalOpen(false);
                  setEditingLeadSegIdx(null);
                }}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {leadCursorHint && (
              <p className="mt-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                {leadCursorHint}
              </p>
            )}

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
                    setEditingLeadSegIdx(null);
                  }}
                  className="px-5 py-2 rounded-lg bg-[#F1F3F5] hover:bg-slate-200 text-sm font-semibold text-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#0066FF] hover:bg-[#0052CC] text-sm font-semibold text-white transition-colors shadow-xs"
                >
                  {editingLeadSegIdx !== null ? 'Update Form' : 'Insert Form'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
