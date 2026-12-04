import { ModuleHeader } from './ModuleHeader';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ReaderHighlightMenu } from './ReaderHighlightMenu';
import { indexPage, markedLine, type LineMark, type SavedPassage } from './readerPassages';
import { ArrowLeft, ChevronUp, NotebookPen, Settings2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LegalPageText } from './LegalPageText';
import { useSourceLegalLayout } from '../lib/sourceLegalLayout';
import {
  Bookmark,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Menu,
  Minus,
  Plus,
  Printer,
  Search,
  Share2,
  X,
} from 'lucide-react';

export interface LegalDocumentReaderProps {
  standalone?: boolean;
  documentText: string;
  title?: string;
  documentLabel?: string;
  documentId?: string;
  backPath?: string;
  documentPath?: string;
  pageCount?: number;
  initialSectionId?: string;
}

interface ConstitutionPage {
  pageNumber: number;
  text: string;
}

interface ConstitutionSection {
  id: string;
  number: string;
  heading: string;
  pageNumber: number;
  lineIndex: number;
  chapter: string;
  part?: string;
}

interface ConstitutionChapter {
  id: string;
  label: string;
  title: string;
  pageNumber: number;
  lineIndex: number;
  parts: Array<{ label: string; title: string; sections: ConstitutionSection[] }>;
}

interface ConstitutionSchedule {
  id: string;
  label: string;
  title: string;
  pageNumber: number;
  lineIndex: number;
}

type ReadingTheme = 'light' | 'sepia' | 'dark';

const uiFont = 'Inter, ui-sans-serif, system-ui, sans-serif';
const chapterPattern = /^CHAPTER\s+([IVXLCDM]+)$/i;
const partPattern = /^PART\s+([IVXLCDM]+)$/i;
const sectionPattern = /^(\d{1,3}[A-Z]?)\.\s*(?:—\s*)?(.+)$/;
const orderHeadingPattern = /^(?:ORDER|ORDERS|ORUER|ORDLR)\s*([0-9IVXLCDM]+)\b(?!\s*(?:RULE|RÚLE))\s*(?:[—-]\s*)?(.*)$/i;
const schedulePattern = /^(?:(?:PART|APPENDIX)\s+[IVXLCDM]+\s+)?(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH)\s+SCHEDULE\b(.*)$/i;

const slugify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const romanToNumber = (value: string) => {
  const numerals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  return value
    .toUpperCase()
    .split('')
    .reduceRight(
      (state, char) => {
        const number = numerals[char] ?? 0;
        return number < state.previous
          ? { total: state.total - number, previous: state.previous }
          : { total: state.total + number, previous: number };
      },
      { total: 0, previous: 0 },
    ).total;
};

const normalizeOrderToken = (value: string) => (/^\d+$/.test(value) ? value : String(romanToNumber(value)));

const parsePages = (documentText: string): ConstitutionPage[] =>
  documentText
    .split(/(?=^## Page \d+\s*$)/m)
    .map((chunk) => {
      const match = chunk.match(/^## Page (\d+)(?:\s*\n([\s\S]*))?$/);
      return { pageNumber: Number(match?.[1] ?? 0), text: match ? (match[2] ?? '') : chunk };
    })
    .filter((page) => page.pageNumber > 0);

const isArrangementPage = (text: string) => /ARRANGEMENT\s+OF\s+(?:RULES|SECTIONS)|ARRANGEMENT\s+OF\s+ORDERS/i.test(text);

const nextNonEmptyLine = (lines: string[], index: number) => {
  for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
    const value = lines[cursor].trim();
    if (value) return value;
  }
  return '';
};

const buildStructure = (pages: ConstitutionPage[], documentId: string) => {
  const chapters: ConstitutionChapter[] = [];
  const schedules: ConstitutionSchedule[] = [];
  const sections = new Map<string, ConstitutionSection>();
  let currentChapter: ConstitutionChapter | undefined;
  let currentPart: { label: string; title: string; sections: ConstitutionSection[] } | undefined;
  const rulesBodyPage = documentId.startsWith('rules-')
    ? pages.find((page) => /^\s*S\.?\s*I\.?\s*No\.?\s*\d+\s+of\s+\d+/im.test(page.text))?.pageNumber
    : undefined;

  for (const page of pages) {
    const arrangementPage = isArrangementPage(page.text);
    const lines = page.text.split(/\r?\n/);
    lines.forEach((rawLine, index) => {
      const line = rawLine.trim();
      if (!line) return;

      const scheduleMatch = line.match(schedulePattern);
      if (scheduleMatch) {
        const id = `${documentId}-${slugify(scheduleMatch[1])}-schedule`;
        const scheduleTitle = scheduleMatch[2]?.trim().replace(/^[—:-]\s*/, '') || nextNonEmptyLine(lines, index);
        const existingSchedule = schedules.find((schedule) => schedule.id === id);
        if (existingSchedule && page.pageNumber > existingSchedule.pageNumber) {
          existingSchedule.title = scheduleTitle;
          existingSchedule.pageNumber = page.pageNumber;
          existingSchedule.lineIndex = index;
        }
        if (!schedules.some((schedule) => schedule.id === id)) {
          schedules.push({
            id,
            label: `${scheduleMatch[1]} Schedule`,
            title: scheduleTitle,
            pageNumber: page.pageNumber,
            lineIndex: index,
          });
        }
        return;
      }

      const chapterMatch = line.match(chapterPattern);
      const orderMatch = line.match(orderHeadingPattern);
      const headingMatch = chapterMatch || orderMatch;
      if (headingMatch) {
        if (orderMatch && (arrangementPage || (rulesBodyPage && page.pageNumber < rulesBodyPage))) return;
        const orderTitle = orderMatch?.[2]?.trim().replace(/^[—:-]\s*/, '') ?? '';
        const heading = chapterMatch ? headingMatch[0].trim() : `ORDER ${normalizeOrderToken(orderMatch![1])}`;
        const chapterId = `${documentId}-${slugify(heading)}`;
        if (!chapters.some((chapter) => chapter.id === chapterId)) {
          currentChapter = {
            id: chapterId,
            label: chapterMatch ? `Chapter ${chapterMatch[1]}` : heading,
            title: chapterMatch ? nextNonEmptyLine(lines, index) : orderTitle,
            pageNumber: page.pageNumber,
            lineIndex: index,
            parts: [],
          };
          chapters.push(currentChapter);
        } else {
          currentChapter = chapters.find((chapter) => chapter.id === chapterId);
        }
        currentPart = undefined;
        return;
      }

      if (!currentChapter) return;

      const partMatch = line.match(partPattern);
      if (partMatch) {
        const partLabel = `Part ${partMatch[1]}`;
        currentPart = currentChapter.parts.find((part) => part.label === partLabel);
        if (!currentPart) {
          currentPart = { label: partLabel, title: nextNonEmptyLine(lines, index), sections: [] };
          currentChapter.parts.push(currentPart);
        }
        return;
      }

      const sectionMatch = line.match(sectionPattern);
      if (!sectionMatch) return;
      const number = sectionMatch[1];
      const id = `${documentId}-section-${slugify(number)}`;
      if (sections.has(id)) return;
      const section = {
        id,
        number,
        heading: sectionMatch[2].trim(),
        pageNumber: page.pageNumber,
        lineIndex: index,
        chapter: currentChapter.label,
        part: currentPart?.label,
      };
      sections.set(id, section);
      if (currentPart) currentPart.sections.push(section);
      else {
        const unassignedPart = currentChapter.parts.find((part) => part.label === 'General');
        const part = unassignedPart ?? { label: 'General', title: '', sections: [] };
        if (!unassignedPart) currentChapter.parts.push(part);
        part.sections.push(section);
      }
    });
  }

  chapters.sort((left, right) => left.pageNumber - right.pageNumber || left.lineIndex - right.lineIndex);
  schedules.sort((left, right) => left.pageNumber - right.pageNumber || left.lineIndex - right.lineIndex);

  return { chapters, schedules, sections: [...sections.values()] };
};

const getSectionIdFromHash = () => {
  if (typeof window === 'undefined') return '';
  return window.location.hash.replace(/^#/, '');
};

const Reader: React.FC<LegalDocumentReaderProps> = ({
  standalone = false,
  documentText,
  title = 'THE CONSTITUTION OF THE FEDERAL REPUBLIC OF NIGERIA 1999',
  documentLabel = 'Official source text',
  documentId = 'constitution',
  backPath = '/nigerian-laws/federation',
  documentPath,
  pageCount,
  initialSectionId,
}) => {
  const isConstitutionDocument = documentId === 'constitution' || documentId === 'const-1999';
  const sourceLayout = useSourceLegalLayout(documentPath);
  const pages = useMemo(
    () => parsePages(documentText).filter((page) => !isConstitutionDocument || (page.pageNumber > 5 && page.text.trim().length > 0)),
    [documentText, isConstitutionDocument],
  );
  const structure = useMemo(() => buildStructure(pages, documentId), [documentId, pages]);
  const isRulesDocument = documentId.startsWith('rules-');
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<ReadingTheme>('light');
  const [fontScale, setFontScale] = useState(1);
  const [panel, setPanel] = useState<'contents' | 'saved' | 'settings' | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const findRef = useRef<HTMLDivElement>(null);
  const [showResults, setShowResults] = useState(false);
  const [showRunningTitle, setShowRunningTitle] = useState(false);

  useEffect(() => {
    const heading = rootRef.current?.closest('main')?.querySelector('.lawpex-module-hero h1');
    if (!heading || !toolbarRef.current) return;
    const top = parseFloat(getComputedStyle(toolbarRef.current).top) || 0;
    const observer = new IntersectionObserver(([entry]) => {
      setShowRunningTitle(entry.boundingClientRect.bottom <= top);
    }, { rootMargin: `-${top}px 0px 0px` });
    observer.observe(heading);
    return () => observer.disconnect();
  }, [documentId]);
  const [activeHit, setActiveHit] = useState(-1);
  const noteToFocus = useRef<string | null>(null);
  const [notice, setNotice] = useState('');
  const [passages, setPassages] = useState<SavedPassage[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const passageKey = `lawpex-reader-highlights:${documentId}`;
  const [expandedChapters, setExpandedChapters] = useState<string[]>(structure.chapters.slice(0, 1).map((chapter) => chapter.id));
  const startPage = isConstitutionDocument ? (pages[0]?.pageNumber ?? 1) : 1;
  const [activePage, setActivePage] = useState(startPage);
  const [jumpPage, setJumpPage] = useState(String(startPage));
  const [copied, setCopied] = useState(false);

  const initialVisiblePages = useMemo(
    () => new Set(pages.filter((page) => Math.abs(page.pageNumber - startPage) <= 1).map((page) => page.pageNumber)),
    [pages, startPage],
  );
  const [visiblePages, setVisiblePages] = useState<Set<number>>(initialVisiblePages);
  const pageRefs = useRef<Record<number, HTMLElement | null>>({});
  const anchorByPageLine = useMemo(() => {
    const anchors = new Map<string, { id: string; kind: 'chapter' | 'schedule' | 'section' }>();
    structure.chapters.forEach((chapter) => anchors.set(`${chapter.pageNumber}:${chapter.lineIndex}`, { id: chapter.id, kind: 'chapter' }));
    structure.schedules.forEach((schedule) => anchors.set(`${schedule.pageNumber}:${schedule.lineIndex}`, { id: schedule.id, kind: 'schedule' }));
    structure.sections.forEach((section) => anchors.set(`${section.pageNumber}:${section.lineIndex}`, { id: section.id, kind: 'section' }));
    return anchors;
  }, [structure]);

  useEffect(() => {
    setVisiblePages(initialVisiblePages);
  }, [initialVisiblePages]);

  const goToPage = (pageNumber: number, anchorId?: string) => {
    setActivePage(pageNumber);
    setPanel(null);
    setShowResults(false);
    setVisiblePages((current) => {
      const next = new Set(current);
      pages
        .filter((page) => Math.abs(page.pageNumber - pageNumber) <= 1)
        .forEach((page) => next.add(page.pageNumber));
      return next;
    });
    window.setTimeout(() => {
      const page = pageRefs.current[pageNumber];
      const target = (anchorId?.startsWith('[') ? page?.querySelector(anchorId) : anchorId && document.getElementById(anchorId)) || page;
      target?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }, 50);
  };

  const goToChapter = (chapter: ConstitutionChapter) => {
    window.history.replaceState(null, '', `#${chapter.id}`);
    goToPage(chapter.pageNumber, chapter.id);
    setExpandedChapters((current) => current.includes(chapter.id) ? current : [...current, chapter.id]);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((left, right) => Math.abs(left.boundingClientRect.top) - Math.abs(right.boundingClientRect.top))[0];
        if (!visibleEntry) return;

        const pageNumber = Number(visibleEntry.target.getAttribute('data-page-number'));
        if (!pageNumber) return;
        setVisiblePages((current) => {
          const next = new Set(current);
          pages
            .filter((page) => Math.abs(page.pageNumber - pageNumber) <= 1)
            .forEach((page) => next.add(page.pageNumber));
          return next;
        });
      },
      { rootMargin: '520px 0px', threshold: 0.01 },
    );

    Object.values(pageRefs.current).forEach((page) => {
      if (page) observer.observe(page);
    });

    return () => observer.disconnect();
  }, [pages]);

  useEffect(() => {
    try {
      const scale = Number(localStorage.getItem('constitution-font-scale'));
      if (scale >= 0.9 && scale <= 1.6) setFontScale(scale);
      const storedTheme = localStorage.getItem('constitution-theme');
      if (storedTheme === 'light' || storedTheme === 'sepia' || storedTheme === 'dark') setTheme(storedTheme);
    } catch { /* Browser preferences are optional. */ }
  }, []);

  useEffect(() => {
    const target = initialSectionId || getSectionIdFromHash();
    if (target) {
      const section = structure.sections.find((item) => item.id === target || item.id === `${documentId}-${target}`);
      const chapter = structure.chapters.find((item) => item.id === target || item.id === `${documentId}-${target}`);
      const schedule = structure.schedules.find((item) => item.id === target || item.id === `${documentId}-${target}`);
      const page = pages.find(item => target === `${documentId}-page-${item.pageNumber}`);
      if (page) window.setTimeout(() => goToPage(page.pageNumber), 0);
      else if (section) window.setTimeout(() => goToPage(section.pageNumber, section.id), 0);
      else if (chapter) window.setTimeout(() => goToChapter(chapter), 0);
      else if (schedule) window.setTimeout(() => goToSchedule(schedule), 0);
    }
  }, [documentId, initialSectionId, structure.sections, structure.chapters, structure.schedules, sourceLayout]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(passageKey) || '[]');
      const places = JSON.parse(localStorage.getItem('constitution-bookmarks') || '[]');
      if (Array.isArray(saved)) setPassages(saved.filter(item => item && typeof item.quote === 'string' && item.ranges?.length));
      if (Array.isArray(places)) setBookmarks(places.filter(item => typeof item === 'string'));
    } catch { /* Reading is available with storage disabled. */ }
  }, [passageKey]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!panel || !dialog) return;
    dialog.showModal();
    if (panel === 'saved' && noteToFocus.current) {
      dialog.querySelector<HTMLTextAreaElement>(`[data-note-id="${CSS.escape(noteToFocus.current)}"]`)?.focus();
      noteToFocus.current = null;
    }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = overflow; };
  }, [panel]);

  useEffect(() => {
    if (!showResults) return;
    const outside = (event: PointerEvent) => {
      if (!findRef.current?.contains(event.target as Node)) setShowResults(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [showResults]);

  useEffect(() => {
    let frame = 0;
    const trackPage = () => {
      frame = 0;
      const boundary = (toolbarRef.current?.getBoundingClientRect().bottom ?? 64) + 24;
      const last = pages.at(-1);
      const lastPageTop = last && pageRefs.current[last.pageNumber]?.getBoundingClientRect().top;
      if (last && lastPageTop !== undefined && lastPageTop < window.innerHeight &&
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        setActivePage(last.pageNumber);
        return;
      }
      let low = 0, high = pages.length - 1;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        const top = pageRefs.current[pages[mid].pageNumber]?.getBoundingClientRect().top;
        if (top !== undefined && top <= boundary) low = mid;
        else high = mid - 1;
      }
      if (pages[low]) setActivePage(pages[low].pageNumber);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(trackPage); };
    const resize = new ResizeObserver(schedule);
    if (rootRef.current) resize.observe(rootRef.current);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => { resize.disconnect(); cancelAnimationFrame(frame); window.removeEventListener('scroll', schedule); };
  }, [pages]);

  useEffect(() => {
    const prepare = () => flushSync(() => setVisiblePages(new Set(pages.map(page => page.pageNumber))));
    window.addEventListener('beforeprint', prepare);
    return () => window.removeEventListener('beforeprint', prepare);
  }, [pages]);

  const goToSection = (section: ConstitutionSection) => {
    window.history.replaceState(null, '', `#${section.id}`);
    goToPage(section.pageNumber, section.id);
  };

  const goToSchedule = (schedule: ConstitutionSchedule) => {
    window.history.replaceState(null, '', `#${schedule.id}`);
    goToPage(schedule.pageNumber, schedule.id);
  };

  const places = useMemo(() => bookmarks.flatMap(id => {
    const section = structure.sections.find(item => item.id === id);
    if (section) return [{ id, page: section.pageNumber, label: section.heading }];
    const page = pages.find(item => id === `${documentId}-page-${item.pageNumber}`);
    return page ? [{ id, page: page.pageNumber, label: '' }] : [];
  }), [bookmarks, documentId, pages, structure]);
  const pageId = `${documentId}-page-${activePage}`;
  const bookmarked = places.some(place => place.id === pageId);
  const changeBookmark = (id: string) => {
    try {
      const old: string[] = JSON.parse(localStorage.getItem('constitution-bookmarks') || '[]');
      const next = old.includes(id) ? old.filter(item => item !== id) : [...old, id];
      localStorage.setItem('constitution-bookmarks', JSON.stringify(next));
      setBookmarks(next);
    } catch { setNotice('Unable to save this bookmark on this device.'); }
  };
  const savePassages = (update: (current: SavedPassage[]) => SavedPassage[]) => {
    try {
      const current: SavedPassage[] = JSON.parse(localStorage.getItem(passageKey) || '[]');
      const next = update(current);
      localStorage.setItem(passageKey, JSON.stringify(next));
      setPassages(next);
      return true;
    } catch {
      setNotice('Unable to save the highlight on this device.');
      return false;
    }
  };
  const copyPage = async () => {
    const page = pages.find(item => item.pageNumber === activePage);
    if (!page) return;
    try {
      await navigator.clipboard.writeText(page.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { setNotice('Copy is unavailable in this browser.'); }
  };
  const shareReader = async () => {
    const url = new URL(window.location.href);
    url.hash = pageId;
    try {
      if (navigator.share) await navigator.share({ title, url: url.href });
      else { await navigator.clipboard.writeText(url.href); setNotice('Page link copied.'); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setNotice('Sharing is unavailable in this browser.');
    }
  };

  const indexedPages = useMemo(() => pages.map(page => ({ ...indexPage(page.text), page: page.pageNumber })), [pages]);
  const search = useMemo(() => {
    const term = query.trim();
    const hits: { page: number; start: number }[] = [];
    const results: { page: number; first: number; snippet: string }[] = [];
    const marks = new Map<string, LineMark[]>();
    if (!term) return { hits, results, marks };
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped.split(/\s+/).join('\\s+'), 'gi');
    for (const { page, text, starts, lengths } of indexedPages) {
      let line = 0;
      let first = true;
      for (const found of text.matchAll(pattern)) {
        const start = found.index!;
        const end = start + found[0].length;
        const match = hits.length;
        if (first) results.push({ page, first: match, snippet: text.slice(Math.max(0, start - 48), end + 68) });
        first = false;
        hits.push({ page, start });
        while (line + 1 < starts.length && starts[line + 1] <= start) line++;
        for (let i = line; i < starts.length && starts[i] < end; i++) {
          const from = Math.max(0, start - starts[i]);
          const to = Math.min(end, starts[i] + lengths[i]) - starts[i];
          if (to <= from) continue;
          const key = `${page}:${i}`;
          const list = marks.get(key) || [];
          list.push({ from, to, match }); marks.set(key, list);
        }
      }
    }
    return { hits, results, marks };
  }, [indexedPages, query]);
  const marks = useMemo(() => {
    const next = new Map(search.marks);
    for (const passage of passages) for (const range of passage.ranges) {
      const key = `${range.page}:${range.line}`;
      next.set(key, [...(next.get(key) || []), { from: range.from, to: range.to, saved: passage.id, color: passage.color }]);
    }
    return next;
  }, [passages, search]);
  const visitMatch = (index: number) => {
    if (!search.hits.length) return;
    const target = (index + search.hits.length) % search.hits.length;
    setActiveHit(target);
    goToPage(search.hits[target].page, `[data-reader-match="${target}"]`);
  };
  const themeClass = theme === 'dark' ? 'bg-neutral-900 text-neutral-100' : theme === 'sepia' ? 'bg-[#fbf5e9] text-[#30271d]' : 'bg-white text-neutral-950';
  const contents = (
            <nav aria-label={`${title} table of contents`} className="mt-3 space-y-1">
              <button type="button" onClick={() => goToPage(startPage)} className="w-full rounded px-2 py-2 text-left text-sm font-bold hover:bg-emerald-50">{isConstitutionDocument ? 'Preamble' : 'Document start'}</button>
              {isRulesDocument && structure.chapters.length > 0 && (
                <div className="border-y border-emerald-900/15 py-3">
                  <p className="px-2 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-900">Orders</p>
                  <div className="space-y-0.5">
                    {structure.chapters.map((chapter) => {
                      const expanded = expandedChapters.includes(chapter.id);
                      return (
                        <div key={chapter.id}>
                          <button type="button" onClick={() => goToChapter(chapter)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm font-black hover:bg-emerald-50" title={`Go to ${chapter.label}`}>
                            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                            <span>{chapter.label}</span>
                          </button>
                          {expanded && <div className="ml-3 border-l border-emerald-900/20 pl-2">
                            <button type="button" onClick={() => goToPage(chapter.pageNumber, chapter.id)} className="w-full px-2 py-1.5 text-left text-xs text-neutral-600 hover:text-emerald-800">{chapter.title || chapter.label}</button>
                            {chapter.parts.map((part) => <div key={`${chapter.id}-${part.label}`}>
                              {part.title && <p className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-800">{part.label} - {part.title}</p>}
                              {part.sections.map((section) => <button key={section.id} type="button" onClick={() => goToSection(section)} className="block w-full truncate px-2 py-1.5 text-left text-xs text-neutral-600 hover:text-emerald-800">{section.number}. {section.heading}</button>)}
                            </div>)}
                          </div>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {!isRulesDocument && structure.schedules.length > 0 && (
                <div className="border-y border-emerald-900/15 py-3">
                  <p className="px-2 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-900">Schedules</p>
                  <div className="space-y-0.5">
                    {structure.schedules.map((schedule) => (
                      <button key={schedule.id} type="button" onClick={() => goToSchedule(schedule)} className="block w-full whitespace-normal break-words rounded px-2 py-1.5 text-left text-xs font-semibold text-neutral-700 hover:bg-emerald-50 hover:text-emerald-900" title={`${schedule.label}${schedule.title ? ` - ${schedule.title}` : ''}`}>
                        {schedule.label}{schedule.title ? ` - ${schedule.title}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!isRulesDocument && structure.chapters.map((chapter) => {
                const expanded = expandedChapters.includes(chapter.id);
                return (
                  <div key={chapter.id}>
                    <button type="button" onClick={() => goToChapter(chapter)} className="flex w-full items-center gap-2 rounded px-2 py-2 text-left text-sm font-black hover:bg-emerald-50">
                      {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      <span>{chapter.label}</span>
                    </button>
                    {expanded && <div className="ml-3 border-l border-emerald-900/20 pl-2">
                      <button type="button" onClick={() => goToPage(chapter.pageNumber)} className="w-full px-2 py-1.5 text-left text-xs text-neutral-600 hover:text-emerald-800">{chapter.title}</button>
                      {chapter.parts.map((part) => <div key={`${chapter.id}-${part.label}`}>
                        {part.title && <p className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-800">{part.label} - {part.title}</p>}
                        {part.sections.map((section) => <button key={section.id} type="button" onClick={() => goToSection(section)} className="block w-full truncate px-2 py-1.5 text-left text-xs text-neutral-600 hover:text-emerald-800">{section.number}. {section.heading}</button>)}
                      </div>)}
                    </div>}
                  </div>
                );
              })}
              {isRulesDocument && structure.schedules.length > 0 && (
                <div className="border-y border-emerald-900/15 py-3">
                  <p className="px-2 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-900">Schedules</p>
                  <div className="space-y-0.5">
                    {structure.schedules.map((schedule) => (
                      <button key={schedule.id} type="button" onClick={() => goToSchedule(schedule)} className="block w-full whitespace-normal break-words rounded px-2 py-1.5 text-left text-xs font-semibold text-neutral-700 hover:bg-emerald-50 hover:text-emerald-900" title={`${schedule.label}${schedule.title ? ` - ${schedule.title}` : ''}`}>
                        {schedule.label}{schedule.title ? ` - ${schedule.title}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </nav>
  );
  const panelTitle = panel === 'contents' ? 'Contents' : panel === 'saved' ? 'Your notebook' : 'Reading settings';
  const openPanel = (next: typeof panel) => {
    setNotice('');
    setJumpPage(String(activePage));
    setShowResults(false);
    setPanel(next);
  };
  function savePreference(key: string, value: string) {
    try { localStorage.setItem(key, value); }
    catch { setNotice('This preference applies for this visit.'); }
  }
  function changeSize(delta: number) {
    const next = Math.max(0.9, Math.min(1.6, Math.round((fontScale + delta) * 10) / 10));
    setFontScale(next);
    savePreference('constitution-font-scale', String(next));
  }
  return (
    <section ref={rootRef}
      data-long-text-reader={pages.length > 1 || pages.some(page => page.text.length >= 6000) ? '' : undefined}
      className={`lawpex-reader lawpex-no-reveal min-h-[100dvh] ${standalone ? '' : '-mx-4 sm:mx-0'} ${themeClass}`} style={{ fontFamily: uiFont }}>
      {standalone && <>
        <ModuleHeader title={title} />
        <div className="reader-intro">
          <div className="reader-width">
            <Link to={backPath} className="reader-back print:hidden"><ArrowLeft size={16} /> Back to library</Link>
            <p>{documentLabel}</p>
          </div>
        </div>
      </>}
      <div ref={toolbarRef} className="reader-toolbar print:hidden">
        <div className="reader-width reader-tools">
          <button type="button" className="reader-icon reader-contents-button" aria-label="Contents" title="Contents" onClick={() => openPanel('contents')}><Menu /></button>
          <div className="reader-running-title">
            {showRunningTitle && <strong title={title}>{title}</strong>}
            <button type="button" className="reader-page-link" aria-label={`Go to page. Current page ${activePage}`} onClick={() => openPanel('contents')}>Page {activePage} of {pageCount ?? pages.at(-1)?.pageNumber} <ChevronDown size={12} /></button>
          </div>
          <div className="reader-buttons">
            <button type="button" className="reader-icon" aria-label="Open notebook" title="Highlights and bookmarks" onClick={() => openPanel('saved')}><NotebookPen /></button>
            <button type="button" className="reader-icon" aria-label="Reading settings" title="Reading settings" onClick={() => openPanel('settings')}><Settings2 /></button>
          </div>
          <div ref={findRef} className="reader-find" onKeyDown={event => {
            if (event.key === 'Escape') setShowResults(false);
          }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setShowResults(false); }}>
            <Search size={17} aria-hidden="true" />
            <input placeholder="Search this document" aria-label={`Search ${title}`} value={query}
              onFocus={() => setShowResults(true)}
              onChange={event => { setQuery(event.target.value); setActiveHit(-1); setShowResults(true); }}
              onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); visitMatch(activeHit + (event.shiftKey && activeHit >= 0 ? -1 : 1)); } }} />
            {query.trim() && <>
              <small aria-live="polite">{activeHit >= 0 ? `${activeHit + 1}/` : ''}{search.hits.length}</small>
              <button type="button" disabled={!search.hits.length} aria-label="Previous match" onClick={() => visitMatch(activeHit < 0 ? search.hits.length - 1 : activeHit - 1)}><ChevronUp /></button>
              <button type="button" disabled={!search.hits.length} aria-label="Next match" onClick={() => visitMatch(activeHit + 1)}><ChevronDown /></button>
              <button type="button" aria-label="Clear search" onClick={() => { setQuery(''); setActiveHit(-1); findRef.current?.querySelector('input')?.focus(); }}><X /></button>
            </>}
            {showResults && query.trim() && <div className="reader-results">
              <p role="status">{search.hits.length ? `${search.hits.length} ${search.hits.length === 1 ? 'match' : 'matches'} · ${search.results.length} ${search.results.length === 1 ? 'page' : 'pages'}` : 'No matches in this document.'}</p>
              {search.results.map(result => <button type="button" key={result.page} onClick={() => visitMatch(result.first)}>
                <strong>PDF page {result.page}</strong>{' '}<span>{result.snippet}</span>
              </button>)}
            </div>}
          </div>
        </div>
      </div>
      {!panel && <ReaderHighlightMenu reader={rootRef} toolbar={toolbarRef} passages={passages} save={savePassages}
        openNote={id => { noteToFocus.current = id; openPanel('saved'); }} />}

      <dialog ref={dialogRef} className="reader-dialog" aria-labelledby="reader-panel-title"
        onCancel={() => setPanel(null)} onClick={event => { if (event.target === event.currentTarget) setPanel(null); }}>
        <div className="reader-sheet">
          <div className="reader-sheet-head">
            <h2 id="reader-panel-title">{panelTitle}</h2>
            <button type="button" className="reader-icon" onClick={() => setPanel(null)} aria-label={`Close ${panelTitle.toLowerCase()}`}><X /></button>
          </div>
          {panel === 'contents' && <>
            <form className="reader-jump" onSubmit={event => {
              event.preventDefault();
              const page = pages.find(item => item.pageNumber === Number(jumpPage));
              if (page) goToPage(page.pageNumber);
              else setNotice('Choose a page included in this document.');
            }}>
              <label htmlFor="reader-jump-page">Go to page</label>
              <input id="reader-jump-page" type="number" min={startPage} max={pages.at(-1)?.pageNumber} required value={jumpPage} onChange={event => setJumpPage(event.target.value)} />
              <button type="submit">Go</button>
            </form>
            {contents}
          </>}
          {panel === 'saved' && <>
            <h3>Bookmarks</h3>
            <button type="button" className="reader-action" aria-pressed={bookmarked} onClick={() => changeBookmark(pageId)}>
              <Bookmark size={16} />{bookmarked ? 'Remove bookmark' : 'Bookmark this page'} · {activePage}
            </button>
            {places.map(place => <div className="reader-saved-row" key={place.id}>
              <button type="button" onClick={() => goToPage(place.page, place.id)}>Page {place.page}{place.label && ` · ${place.label}`}</button>
              <button type="button" className="reader-icon" aria-label={`Remove bookmark on page ${place.page}`} onClick={() => changeBookmark(place.id)}><Trash2 /></button>
            </div>)}
            <h3>Highlights</h3>
            {!passages.length && <p>Select a passage in the document, then choose a highlight colour. Tap a saved highlight to edit it.</p>}
            {passages.map(passage => <div key={passage.id} className="reader-entry">
              <div className="reader-saved-row">
                <button type="button" onClick={() => goToPage(passage.ranges[0].page, `[data-reader-line="${passage.ranges[0].line}"]`)}>
                  <small>Page {passage.ranges[0].page}</small><q>{passage.quote}</q>
                </button>
                <button type="button" className="reader-icon" aria-label="Delete highlight" onClick={() => savePassages(current => current.filter(item => item.id !== passage.id))}><Trash2 /></button>
              </div>
              <textarea data-note-id={passage.id} aria-label="Note on this highlight" placeholder="Add a note…" rows={2} value={passage.note} onChange={event => savePassages(current => current.map(item => item.id === passage.id ? { ...item, note: event.target.value } : item))} />
            </div>)}
          </>}
          {panel === 'settings' && <>
            <h3>Text size</h3>
            <div className="reader-actions">
              <button type="button" aria-label="Decrease text size" disabled={fontScale <= 0.9} onClick={() => changeSize(-0.1)}><Minus size={16} /></button>
              <span>{Math.round(fontScale * 100)}%</span>
              <button type="button" aria-label="Increase text size" disabled={fontScale >= 1.6} onClick={() => changeSize(0.1)}><Plus size={16} /></button>
            </div>
            <h3>Reading theme</h3>
            <div className="reader-actions">{(['light','sepia','dark'] as const).map(tone =>
              <button key={tone} type="button" aria-pressed={tone === theme} onClick={() => { setTheme(tone); savePreference('constitution-theme', tone); }}>{tone}</button>)}</div>
            <h3>Document tools</h3>
            <div className="reader-actions">
              <button type="button" onClick={copyPage}><Copy size={16} />{copied ? 'Copied' : 'Copy page'}</button>
              <button type="button" onClick={shareReader}><Share2 size={16} />Share page</button>
              <button type="button" onClick={() => { setPanel(null); requestAnimationFrame(() => window.print()); }}><Printer size={16} />Print</button>
              {documentPath && <a href={documentPath} target="_blank" rel="noreferrer"><FileText size={16} />Source PDF <ExternalLink size={12} /></a>}
            </div>
          </>}
          {notice && <p role="status">{notice}</p>}
        </div>
      </dialog>

      <div className="reader-width reader-layout">
        <aside className="reader-side print:hidden">
          <h2>Contents</h2>
          {contents}
        </aside>
        <section className="min-w-0 pb-6">
          {pages.map((page) => {
            const isVisible = visiblePages.has(page.pageNumber);
            return (
              <article
                key={page.pageNumber}
                ref={(element) => { pageRefs.current[page.pageNumber] = element; }}
                id={`${documentId}-page-${page.pageNumber}`}
                data-page-number={page.pageNumber}
                className={`reader-page min-w-0 py-5 sm:py-8 ${isVisible ? '' : 'min-h-[30rem] sm:min-h-[42rem]'}`}
              >
                <div className="mb-4 text-xs font-medium opacity-75">
                  <span className="sr-only">Source document text · </span>
                  <span>PDF page {page.pageNumber}{pageCount ? ` of ${pageCount}` : ''}</span>
                </div>
                {!page.text.trim() ? (
                  <p className="text-sm">This page has no extracted text.{documentPath && <> <a className="underline" href={`${documentPath}#page=${page.pageNumber}`} target="_blank" rel="noreferrer">View the source PDF</a></>}</p>
                ) : isVisible ? (
                  <LegalPageText renderLine={(line, text) => markedLine(line, text, marks.get(`${page.pageNumber}:${line}`), activeHit)} text={page.text} pageNumber={page.pageNumber} fontScale={fontScale} anchorByPageLine={anchorByPageLine} sourceLayout={sourceLayout?.pages[String(page.pageNumber)]} />
                ) : (
                  <div aria-hidden="true" className="h-72 animate-pulse rounded bg-emerald-950/[0.03] sm:h-[30rem]" />
                )}
              </article>
            );
          })}
        </section>
      </div>
    </section>
  );
};

export const LegalDocumentReader: React.FC<LegalDocumentReaderProps> = props => <Reader key={props.documentId || 'constitution'} {...props} />;

export const ConstitutionReader = LegalDocumentReader;
