import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Gavel,
  GraduationCap,
  Landmark,
  Newspaper,
  Search,
  ShieldCheck,
  Scale,
  Video,
  X,
} from 'lucide-react';
import {
  AREAS_OF_LAW,
  COMPLIANCE_GUIDES,
  LEGAL_ARTICLES,
  LEGAL_DRAFTS_DATA,
  LEARNING_COURSES,
  LANDMARK_CASES,
  NIGERIAN_LAWS_DATA,
} from '../data/legalData';
import { useNavigate } from 'react-router-dom';
import { normalizeCaseSearchText } from '../lib/caseSearch';
import { FEDERAL_LAWS, STATE_LAW_BOOKS } from '../data/lawsLibrary';
import { usePublishedCases } from '../lib/publishedCases';
import type { CaseLaw } from '../types';
import { APPEAL_LADDERS, APPEAL_RIGHTS } from '../data/appeals';
import { AFFIDAVITS } from '../data/affidavits';
import { COURT_RULE_BOOKS } from '../data/courtRules';
import { COURTROOM_PROCEDURES } from '../data/procedures';
import { AI_LITIGATION_LESSONS } from '../data/litigationAI';

interface UniversalSearchModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
  onSelectItem: (item: any) => void;
}

type SearchKind =
  | 'all'
  | 'cases'
  | 'laws'
  | 'rules'
  | 'drafts'
  | 'appeals'
  | 'affidavits'
  | 'videos'
  | 'articles'
  | 'learning'
  | 'compliance'
  | 'areas';

interface SearchRecord {
  id: string;
  kind: Exclude<SearchKind, 'all'>;
  title: string;
  subtitle: string;
  body: string;
  priority: number;
  path?: string;
  item: any;
}

const FILTERS: { id: SearchKind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'cases', label: 'Cases' },
  { id: 'laws', label: 'Laws' },
  { id: 'rules', label: 'Rules' },
  { id: 'drafts', label: 'Drafts' },
  { id: 'appeals', label: 'Appeals' },
  { id: 'affidavits', label: 'Affidavits' },
  { id: 'videos', label: 'Videos' },
  { id: 'articles', label: 'Articles' },
  { id: 'learning', label: 'Learning' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'areas', label: 'Areas' },
];

const ICONS: Record<Exclude<SearchKind, 'all'>, React.ElementType> = {
  cases: Scale,
  laws: BookOpen,
  rules: Gavel,
  drafts: FileText,
  appeals: Landmark,
  affidavits: ShieldCheck,
  videos: Video,
  articles: Newspaper,
  learning: GraduationCap,
  compliance: ShieldCheck,
  areas: BookOpen,
};

const caseRecord = (item: CaseLaw): SearchRecord => ({
  id: item.id,
  kind: 'cases' as const,
  title: item.title,
  subtitle: `${item.citation} · ${item.court}`,
  path: `/case-law/case/${item.id}`,
  body: [
    item.subject,
    item.areaOfLaw,
    ...(item.catchwords ?? []),
    ...(item.authoritiesCited ?? []),
    ...(item.statutesConsidered ?? []),
    item.factsSummary,
    item.decisionSummary,
    ...item.keyPrinciples,
    ...item.ratioDecidendi,
  ].join(' '),
  priority: item.court === 'Supreme Court of Nigeria' ? 10 : 7,
  item,
});

const sectionedLaws = new Map(NIGERIAN_LAWS_DATA.map(law => [law.id, law]));
const linkedLawIds = new Set(FEDERAL_LAWS.map(law => law.fullTextId || law.id));
const buildResourceIndex = (): SearchRecord[] => [
  ...FEDERAL_LAWS.map(law => ({
    id: law.id, kind: 'laws' as const, title: law.title, subtitle: `${law.citation} · ${law.category}`,
    body: [law.description, law.shortTitle, ...(sectionedLaws.get(law.fullTextId || law.id)?.sections ?? []).map(s => `${s.heading} ${s.content}`)].join(' '),
    priority: 8, path: `/nigerian-laws/federation/${law.id}`, item: law,
  })),
  ...NIGERIAN_LAWS_DATA.filter(law => !linkedLawIds.has(law.id)).map(law => ({
    id: law.id, kind: 'laws' as const, title: law.title, subtitle: law.citation,
    body: [law.shortTitle, law.description, ...law.sections.map(s => `${s.heading} ${s.content}`)].join(' '),
    priority: 8, item: { ...law, content: law.sections.map(s => `${s.heading}\n${s.content}`).join('\n\n') },
  })),
  ...STATE_LAW_BOOKS.flatMap(book => book.laws.map(law => ({
    id: `${book.slug}-${law.id}`, kind: 'laws' as const, title: law.title, subtitle: book.citation,
    body: [law.subject, law.description, ...law.keyProvisions.map(p => `${p.heading} ${p.content}`)].join(' '),
    priority: 6, item: { ...law, content: [law.description, ...law.keyProvisions.map(p => `${p.heading}\n${p.content}`)].join('\n\n') },
  }))),
  ...COURT_RULE_BOOKS.flatMap((book) =>
    book.orders.flatMap((order) =>
      order.rules.map((rule) => ({
        id: `${book.id}-${order.orderNumber}-${rule.ruleNumber}`,
        kind: 'rules' as const,
        title: `${book.courtName}: Order ${order.orderNumber} Rule ${rule.ruleNumber}`,
        subtitle: `${rule.title} · ${order.title}`,
        body: `${rule.title} ${rule.content} ${book.summary}`,
        priority: 8,
        item: {
          title: rule.title,
          orderTitle: order.title,
          content: rule.content,
          description: `${book.courtName}, Order ${order.orderNumber} Rule ${rule.ruleNumber}`,
        },
      })),
    ),
  ),
  ...LEGAL_DRAFTS_DATA.map((item) => ({
    id: item.id,
    kind: 'drafts' as const,
    title: item.title,
    subtitle: `${item.category} · ${item.areaOfLaw}`,
    body: `${item.description} ${item.sampleText} ${item.variables.join(' ')}`,
    priority: item.isCustomizableWithAI ? 8 : 5,
    item,
  })),
  ...APPEAL_RIGHTS.map((item) => ({
    id: item.id,
    kind: 'appeals' as const,
    title: item.title,
    subtitle: item.constitutionalBasis,
    body: `${item.summary} ${item.whenItApplies.join(' ')} ${item.practiceNotes.join(' ')}`,
    priority: 8,
    item: { title: item.title, description: item.summary, content: item.whenItApplies.join('\n') },
  })),
  ...APPEAL_LADDERS.map((item) => ({
    id: item.id,
    kind: 'appeals' as const,
    title: item.title,
    subtitle: `${item.fromCourt} to ${item.toCourt}`,
    body: `${item.summary} ${item.requirements.join(' ')} ${item.drafts.map((d) => d.sampleText).join(' ')}`,
    priority: 7,
    item: { title: item.title, description: item.summary, content: item.requirements.join('\n') },
  })),
  ...AFFIDAVITS.map((item) => ({
    id: item.id,
    kind: 'affidavits' as const,
    title: item.title,
    subtitle: `${item.category} · ${item.deponent}`,
    body: `${item.description} ${item.whenToUse} ${item.sampleText} ${item.keywords.join(' ')}`,
    priority: 7,
    item: { ...item, sampleText: item.sampleText },
  })),
  ...COURTROOM_PROCEDURES.map((item) => ({
    id: item.id,
    kind: 'videos' as const,
    title: item.title,
    subtitle: `${item.track} · ${item.typicalDuration}`,
    body: `${item.summary} ${item.governingRules.join(' ')} ${item.stages.flatMap((s) => s.steps).join(' ')}`,
    priority: 6,
    item: { title: item.title, description: item.summary, content: item.stages.map((s) => `${s.heading}\n${s.steps.join('\n')}`).join('\n\n') },
  })),
  ...LEGAL_ARTICLES.map((item) => ({
    id: item.id,
    kind: 'articles' as const,
    title: item.title,
    subtitle: `${item.category} · ${item.author}`,
    body: `${item.excerpt} ${item.fullContent} ${item.tags.join(' ')}`,
    priority: 5,
    item: { title: item.title, description: item.excerpt, content: item.fullContent },
  })),
  ...AI_LITIGATION_LESSONS.map((item) => ({
    id: item.id,
    kind: 'learning' as const,
    title: item.title,
    subtitle: `${item.stage} · ${item.level} · ${item.durationMinutes} min`,
    body: `${item.objective} ${item.whatTheAiDoes} ${item.body} ${item.prompts.map((p) => p.prompt).join(' ')}`,
    priority: 6,
    item: { title: item.title, description: item.objective, content: item.body },
  })),
  ...LEARNING_COURSES.map((item) => ({
    id: item.id,
    kind: 'learning' as const,
    title: item.title,
    subtitle: `${item.level} · ${item.durationHours} hours`,
    body: `${item.description} ${item.topics.join(' ')}`,
    priority: 5,
    item: { title: item.title, description: item.description, content: item.topics.join('\n') },
  })),
  ...COMPLIANCE_GUIDES.map((item) => ({
    id: item.id,
    kind: 'compliance' as const,
    title: item.title,
    subtitle: `${item.sector} · ${item.regulatoryBody}`,
    body: `${item.overview} ${item.checklist.join(' ')} ${item.keyComplianceItems.map((i) => `${i.requirement} ${i.penalty}`).join(' ')}`,
    priority: 6,
    item: { title: item.title, description: item.overview, content: item.checklist.join('\n') },
  })),
  ...AREAS_OF_LAW.map((item) => ({
    id: item.id,
    kind: 'areas' as const,
    path: `/areas-of-law/${item.id}`,
    title: item.title,
    subtitle: `${item.draftCount}+ drafts · ${item.caseCount}+ cases`,
    body: `${item.description} ${item.popularTopics.join(' ')} ${item.applicableStatutes.join(' ')} ${item.principlesOfLaw.join(' ')}`,
    priority: 7,
    item: { title: item.title, description: item.description, content: item.checklists.join('\n') },
  })),
];

// Keep display text separate from normalized search fields. Static resources
// are indexed once when the lazy search module is first opened.
const prepare = (record: SearchRecord) => ({
  record,
  title: ' ' + normalizeCaseSearchText(record.title) + ' ',
  subtitle: ' ' + normalizeCaseSearchText(record.subtitle) + ' ',
  body: ' ' + normalizeCaseSearchText(record.body) + ' ',
});
const staticIndex = [...LANDMARK_CASES.map(caseRecord), ...buildResourceIndex()].map(prepare);
const stopWords = new Set(['a', 'an', 'and', 'for', 'in', 'of', 'on', 'the', 'to', 'v']);
const PAGE_SIZE = 24;

function relevance(entry: ReturnType<typeof prepare>, phrase: string, terms: string[]) {
  const { title, subtitle, body, record } = entry;
  let score = record.priority;
  for (const term of terms) {
    const numberedReference = /^(?:order|rule|section) \d+[a-z]?$/.test(term);
    const word = numberedReference || /^\d+$/.test(term) ? ` ${term} ` : ` ${term}`;
    if (record.kind === 'rules' && /^(order|rule) /.test(term) && !title.includes(word)) return 0;
    if (title.includes(word)) score += 18;
    else if (subtitle.includes(word)) score += 10;
    else if (body.includes(word)) score += 2;
    else return 0;
  }
  if (title.trim() === phrase) return score + 200;
  if (title.includes(` ${phrase} `)) return score + 80;
  if (subtitle.includes(` ${phrase} `)) return score + 50;
  return score;
}

export const UniversalSearchModal: React.FC<UniversalSearchModalProps> = ({
  isOpen, initialQuery = '', onClose, onSelectItem,
}) => {
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [filterType, setFilterType] = useState<SearchKind>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { cases: publishedCases } = usePublishedCases();
  const index = useMemo(() => [...staticIndex, ...publishedCases.map(caseRecord).map(prepare)], [publishedCases]);
  const needle = normalizeCaseSearchText(query);
  const matches = useMemo(() => {
    if (!needle) return index;
    const words = needle.match(/\b(?:order|rule|section) \d+[a-z]?\b|\S+/g) ?? [];
    const keywords = words.filter(term => !stopWords.has(term));
    const terms = [...new Set(keywords.length ? keywords : words)];
    return index.map(entry => ({ entry, score: relevance(entry, needle, terms) }))
      .filter(hit => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(hit => hit.entry);
  }, [index, needle]);
  const counts = useMemo(() => {
    const totals: Partial<Record<SearchKind, number>> = { all: matches.length };
    for (const { record } of matches) totals[record.kind] = (totals[record.kind] ?? 0) + 1;
    return totals;
  }, [matches]);
  const results = useMemo(() => filterType === 'all' ? matches : matches.filter(hit => hit.record.kind === filterType), [filterType, matches]);

  useEffect(() => {
    if (!isOpen) return;
    const element = dialog.current;
    element?.showModal();
    element?.querySelector('input')?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element?.close(); document.body.style.overflow = overflow; };
  }, [isOpen]);
  function resetList() {
    setLimit(PAGE_SIZE);
    if (list.current) list.current.scrollTop = 0;
  }
  function openResult(record: SearchRecord) {
    onClose();
    if (record.path) navigate(record.path);
    else onSelectItem(record.item);
  }
  if (!isOpen) return null;

  return (
    <dialog ref={dialog} role="dialog" aria-modal="true" aria-label="Universal legal search"
      onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}
      className="fixed inset-0 m-auto h-dvh max-h-dvh w-full max-w-none bg-white p-0 text-stone-950 backdrop:bg-stone-950/55 sm:h-[min(45rem,88dvh)] sm:w-[min(52rem,94vw)] sm:rounded-2xl sm:shadow-xl">
      <div className="flex h-full flex-col">
        <header className="shrink-0 px-4 pt-3 sm:px-6 sm:pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Search the library</h2>
            <button type="button" onClick={onClose} aria-label="Close search" className="lawpex-focus-ring grid size-11 place-items-center rounded-full hover:bg-stone-100"><X className="size-5" /></button>
          </div>
          <div className="mt-2 flex min-h-12 items-center gap-3 rounded-xl bg-stone-100 px-3 focus-within:ring-2 focus-within:ring-amber-500">
            <Search aria-hidden="true" className="size-5 shrink-0 text-stone-600" />
            <input type="text" inputMode="search" aria-label="Search all LAWPEX resources" placeholder="Case, citation, law or keyword"
              value={query} onChange={event => { setQuery(event.target.value); resetList(); }}
              onKeyDown={event => {
                if (event.nativeEvent.isComposing || !results.length) return;
                if (event.key === 'Enter') openResult(results[0].record);
                if (event.key === 'ArrowDown') { event.preventDefault(); list.current?.querySelector<HTMLButtonElement>('[data-search-result]')?.focus(); }
              }}
              className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
            {query && <button aria-label="Clear query" onClick={() => { setQuery(''); resetList(); dialog.current?.querySelector('input')?.focus(); }}
              className="lawpex-focus-ring grid size-11 place-items-center rounded-full"><X className="size-4" /></button>}
          </div>
        </header>
        <div role="group" aria-label="Filter search results" className="lawpex-scrollbar-hide mt-2 flex shrink-0 gap-1 overflow-x-auto border-b border-stone-200 px-4 sm:flex-wrap sm:px-6">
          {FILTERS.map(filter => (
            <button key={filter.id} aria-pressed={filterType === filter.id} onClick={() => { setFilterType(filter.id); resetList(); }}
              className="lawpex-focus-ring min-h-11 shrink-0 border-b-2 border-transparent px-2 text-[0.85rem] font-medium text-stone-600 aria-pressed:border-amber-500 aria-pressed:text-stone-950">
              {filter.label} <span className="tabular-nums text-stone-500">{counts[filter.id] ?? 0}</span>
            </button>
          ))}
        </div>
        <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
          <p role="status" className="py-3 text-sm text-stone-600">
            {results.length.toLocaleString()} {results.length === 1 ? 'result' : 'results'}
          </p>
          {results.length === 0 && <div className="py-6"><h3 className="font-semibold">No matches</h3><p className="mt-1 text-sm text-stone-600">Try a shorter query or choose another category.</p></div>}
          <ul className="divide-y divide-stone-200">
            {results.slice(0, limit).map(({ record }) => {
              const Icon = ICONS[record.kind];
              return (
                <li key={`${record.kind}-${record.id}`}>
                  <button data-search-result onClick={() => openResult(record)}
                    className="lawpex-focus-ring group flex w-full items-start gap-3 rounded-sm py-3 text-left hover:bg-stone-50">
                    <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-stone-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold leading-snug group-hover:underline">{record.title}</span>
                      <span data-search-subtitle className="mt-1 block break-words text-[0.85rem] leading-snug text-stone-600">{record.subtitle}</span>
                    </span>
                    <ArrowRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-stone-500" />
                  </button>
                </li>
              );
            })}
          </ul>
          {limit < results.length && <button onClick={() => setLimit(limit + PAGE_SIZE)} className="lawpex-focus-ring mt-3 min-h-11 rounded-lg bg-stone-100 px-4 text-sm font-semibold">Show more results</button>}
        </div>
      </div>
    </dialog>
  );
};
