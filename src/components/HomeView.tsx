import React, { useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeCaseSearchText } from '../lib/caseSearch';
import { CardIllustration } from './LibraryCard';
import { HeroSearch } from './HeroSearch';
import { LandmarkCaseShelf } from './LandmarkCaseShelf';
import { TestimonialsSection } from './ui/testimonial-v2';
import { LANDMARK_CASES } from '../data/legalData';
import { usePublishedCases } from '../lib/publishedCases';

interface HomeViewProps {
  setActiveTab: (tab: string) => void;
  onOpenSearch: (query?: string) => void;
  onOpenCase: (caseId: string) => void;
  onOpenViewer: (item: any) => void;
}

const MODULES = [
  {
    id: 'case-law', title: 'Case Laws', illustration: 'workspace-reports', color: 'bg-sky-50',
    description: 'Structured reports with facts, issues, ratio and principles.',
  },
  {
    id: 'areas-of-law', title: 'Forms and Precedents', illustration: 'workspace-forms', color: 'bg-emerald-50',
    description: 'Search practice areas and open drafting forms, samples and precedents.',
  },
  {
    id: 'court-rules', title: 'Court Rules', illustration: 'workspace-rules', color: 'bg-amber-50',
    description: 'Magistrate, High Court, NICN, Federal High Court, CA and Supreme Court rules.',
  },
  {
    id: 'laws', title: 'Nigerian Laws & Statutes', illustration: 'workspace-statutes', color: 'bg-stone-100',
    description: 'Federal laws and the laws of the 36 states and the FCT.',
  },
  { id: 'appeals', title: 'Appeals', illustration: 'appeal-steps', color: 'bg-sky-50', description: 'Rights of appeal, leave, timelines and appeal drafts across the court ladder.' },
  { id: 'drafts', title: 'Draft Library', illustration: 'draft', color: 'bg-emerald-50', description: 'Court processes and agreements prepared for editing.' },
  { id: 'affidavits', title: 'Sample Agreements and Affidavits', illustration: 'affidavit', color: 'bg-amber-50', description: 'Agreement samples and sworn depositions with statutory basis.' },
  { id: 'practicals', title: 'Different Courtroom Procedures', illustration: 'procedure', color: 'bg-stone-100', description: 'Courtroom steps and what counsel says in court.' },
  { id: 'learn-litigation-ai', title: 'Learn Litigation with AI Tools', illustration: 'learning', color: 'bg-sky-50', description: 'Prompt-led lessons for research, drafting and advocacy.' },
  { id: 'articles', title: 'Legal Articles', illustration: 'articles', color: 'bg-emerald-50', description: 'Practice notes and commentary for Nigerian practitioners.' },
];

const FAQS = [
  {
    q: 'What is LAWPEX?',
    a: 'LAWPEX brings Nigerian case reports, statutes, court rules and drafting resources together for lawyers preparing for court.',
  },
  {
    q: 'Where do the library materials come from?',
    a: 'The library draws on legal textbooks, Nigerian court judgments, statutes and court rules.',
  },
  {
    q: 'Which jurisdictions does it cover?',
    a: 'The product is organised around Nigerian federal law, appellate courts, federal specialist courts, the 36 states and the Federal Capital Territory.',
  },
  {
    q: 'Can I export materials?',
    a: 'Yes. Many resources include copy-to-Word and .doc download actions so drafts, principles and rules can move directly into working documents.',
  },
  {
    q: 'How do I find a case by citation?',
    a: 'Enter the citation in the homepage search field. An exact citation opens the case report. You can also search by party name and choose a match.',
  },
  {
    q: 'Where can I read the full judgment?',
    a: 'Open a case report and select Whole case. Where a ratio includes a source reference, select Open source passage to jump to the cited page.',
  },
  {
    q: 'Can I attach documents to a draft?',
    a: 'Yes. The draft wizard accepts PDF, DOCX, TXT and Markdown files. You can attach up to eight supporting documents, up to 10 MB each.',
  },
];

const FaqItem: React.FC<{ q: string; a: string }> = ({ q, a }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-[#181411]/10 py-5 last:border-b-0">
      <button
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="lawpex-focus-ring flex w-full items-center justify-between gap-4 rounded-lg text-left"
      >
        <span className="text-sm font-black text-[#181411]">{q}</span>
        <ChevronDown className={`h-4 w-4 text-[#8a5f05] ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <p className="mt-3 max-w-3xl text-sm leading-7 text-neutral-700">{a}</p>}
    </div>
  );
};

export const HomeView: React.FC<HomeViewProps> = ({ setActiveTab, onOpenSearch, onOpenCase, onOpenViewer }) => {
  const [expanded, setExpanded] = useState(false);
  const [moreFaqs, setMoreFaqs] = useState(false);
  const { cases: publishedCases } = usePublishedCases();
  const caseLaws = React.useMemo(() => [...LANDMARK_CASES, ...publishedCases], [publishedCases]);
  const latestCases = [...caseLaws].sort((a, b) => b.year - a.year).slice(0, 5);
  const primaryCase = latestCases[0];
  const secondaryCases = latestCases.slice(1);

  return (
    <div className="lawpex-home overflow-hidden bg-[#fffdf6]">
      <HeroSearch
        cases={caseLaws}
        onSearch={(query) => {
          const needle = normalizeCaseSearchText(query ?? '');
          const directCase = needle && caseLaws.find((item) =>
            [item.title, item.citation, item.id, `${item.title} ${item.citation}`].some((value) => normalizeCaseSearchText(value) === needle),
          );
          if (directCase) {
            onOpenCase(directCase.id);
            return;
          }
          onOpenSearch(query);
        }}
      />

      <section aria-labelledby="workspace-title" className="bg-white py-7 text-[#181411] sm:py-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:flex lg:items-start lg:gap-16 lg:px-12">
          <div className="lg:w-1/3">
            <h2 id="workspace-title" className="mt-1 max-w-lg text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              One legal issue. Every tool you need to move it forward.
            </h2>
            <button
              onClick={() => onOpenSearch()}
              className="lawpex-focus-ring mt-1 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-semibold hover:underline"
            >
              Open Universal Legal Search <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="mt-3 min-w-0 flex-1 lg:mt-0">
            <ul id="workspace-tools" className="flex flex-col gap-2">
              {MODULES.slice(0, expanded ? MODULES.length : 4).map(({ id, title, description, illustration, color }) => (
                <li key={id}>
                  <button
                    onClick={() => setActiveTab(id)}
                    className={`lawpex-focus-ring group flex w-full items-start gap-3 rounded-lg px-4 py-3 text-left sm:py-4 ${color}`}
                  >
                    <CardIllustration name={illustration} className="w-[clamp(4.8rem,21vw,6.75rem)] shrink-0 self-center" />
                    <span className="min-w-0">
                      <span className="block text-[1.065rem] font-medium leading-snug group-hover:underline">{title}</span>
                      <span className="mt-0.5 block text-[0.9375rem] leading-snug text-stone-700">{description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" aria-expanded={expanded} aria-controls="workspace-tools" onClick={() => setExpanded(!expanded)}
              className="lawpex-focus-ring mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold hover:underline">
              {expanded ? 'View less' : 'View more'}<ChevronDown aria-hidden="true" className={`size-4 ${expanded ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </section>

      <section className="border-b border-[#181411]/10 bg-[#eaf7fc] py-16 text-[#181411] lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-14">
          <div>
            <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">Latest Case Laws</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-neutral-700">
              Open a judgment for principles of law, ratio decidendi and full text, then carry the
              relevant note directly into drafting.
            </p>

            {primaryCase && (
              <button
                onClick={() => onOpenViewer(primaryCase)}
                data-lawpex-reveal="module-card"
                className="lawpex-focus-ring mt-8 w-full rounded-lg border border-[#181411]/15 bg-[#f7c915] p-5 text-left text-[#181411] hover:-translate-y-1 hover:bg-[#ffda35]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#6e4b04]">
                      {primaryCase.court} / {primaryCase.year}
                    </p>
                    <h3 className="mt-2 text-xl font-bold leading-snug">{primaryCase.title}</h3>
                    <p className="mt-2 text-xs font-bold text-[#5d4308]">{primaryCase.citation}</p>
                  </div>
                  <BadgeCheck className="h-5 w-5 shrink-0" />
                </div>
              </button>
            )}
          </div>

          <div className="border-t border-[#181411]/15">
            {secondaryCases.map((item, index) => (
              <button
                key={item.id}
                onClick={() => onOpenViewer(item)}
                data-lawpex-reveal="module-card"
                className="group block w-full border-b border-[#181411]/15 bg-white/35 px-1 py-5 text-left hover:bg-white/75 sm:px-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-sky-700">
                      {String(index + 2).padStart(2, '0')} / {item.court} / {item.year}
                    </p>
                    <h3 className="mt-1 text-base font-bold text-[#181411] group-hover:text-sky-900">{item.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-neutral-600">{item.citation}</p>
                  </div>
                  {item.isLandmark && (
                    <span className="inline-flex w-fit items-center gap-1 rounded-md bg-[#f7c915] px-2 py-1 text-[10px] font-bold uppercase text-[#181411]">
                      <BadgeCheck className="h-3 w-3" />
                      Landmark
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
          </div>
        </div>
      </section>

      <TestimonialsSection />

      <LandmarkCaseShelf />

      <section id="about" aria-labelledby="about-heading" className="scroll-mt-16 bg-[#eaf3ee] py-8 text-[#182b25] sm:py-12">
        <div className="mx-auto grid max-w-7xl items-center gap-5 px-5 sm:px-8 md:grid-cols-2 md:gap-12 lg:px-12">
          <div>
            <h2 id="about-heading" className="text-3xl font-bold tracking-tight sm:text-4xl">About LAWPEX</h2>
            <p className="mt-3 max-w-md text-base leading-relaxed">LAWPEX brings Nigerian case reports, court rules and drafting tools together for lawyers preparing for court.</p>
            <Link to="/about" className="lawpex-focus-ring mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#f7c915] px-5 text-sm font-bold text-[#181411] hover:bg-yellow-300">
              Read more <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <img src="/media/about-chambers.webp" alt="Two lawyers reviewing a case report together in chambers" loading="lazy" width="1200" height="800"
            className="aspect-[2/1] w-full rounded-2xl object-cover" />
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="bg-white py-8 sm:py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 sm:px-8 lg:grid-cols-[0.72fr_1.28fr] lg:px-12">
        <div>
          <h2 id="faq-heading" className="mt-3 max-w-md text-3xl font-bold leading-tight text-[#181411]">
            FAQ
          </h2>
        </div>
        <div className="border-t border-[#181411]/15">
          <div id="faq-questions">
            {FAQS.slice(0, moreFaqs ? FAQS.length : 4).map(faq => <FaqItem key={faq.q} {...faq} />)}
          </div>
          <button type="button" aria-expanded={moreFaqs} aria-controls="faq-questions" onClick={() => setMoreFaqs(!moreFaqs)}
            className="lawpex-focus-ring mx-auto mt-4 flex min-h-11 items-center gap-2 rounded-full bg-[#f7c915] px-6 text-sm font-semibold text-[#181411] hover:bg-yellow-300">
            {moreFaqs ? 'View less' : 'View more'}<ChevronDown aria-hidden="true" className={`size-4 ${moreFaqs ? 'rotate-180' : ''}`} />
          </button>
        </div>
        </div>
      </section>
    </div>
  );
};
