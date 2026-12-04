import { ModuleHeader } from '../ModuleHeader';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronRight, ArrowLeft } from 'lucide-react';
import {
  COURT_RULE_CATEGORIES,
  CourtRuleBook,
  CourtRuleCategoryId,
  categoryById,
  editionLabel,
  ruleBookById,
  ruleBooksInCategory,
  searchRuleBook,
} from '../../data/courtRules';
import { stateSlug } from '../../data/nigeria';
import { LibraryCard } from '../LibraryCard';
import { DocumentActions } from '../DocumentActions';
import { OfficialPdfReader } from '../OfficialPdfReader';
import { LegalDocumentReader } from '../ConstitutionReader';
import { buildWordSection } from '../../lib/copyToWord';

interface CourtRulesViewProps {
  /** Court category taken from the URL (`/court-rules/:categoryId`). */
  categoryId?: string;
  /** Rule book taken from the URL (`/court-rules/:categoryId/:bookId`). */
  bookId?: string;
}

const COURT_ART: Record<CourtRuleCategoryId, [illustration: string, tone: string]> = {
  magistrate: ['magistrate', 'bg-[#edf2ec]'],
  'high-court': ['high-court', 'bg-[#f8efdb]'],
  'national-industrial-court': ['industrial-court', 'bg-[#e6eff3]'],
  'federal-high-court': ['federal-high-court', 'bg-[#efeae1]'],
  'court-of-appeal': ['appeal-steps', 'bg-[#f3ece6]'],
  'supreme-court': ['supreme-scales', 'bg-[#e1efe6]'],
};

export const CourtRulesView: React.FC<CourtRulesViewProps> = ({ categoryId, bookId }) => {
  const category = categoryId ? categoryById(categoryId) : undefined;
  const book = bookId ? ruleBookById(bookId) : undefined;

  if (book && category) {
    return <RuleBookPage book={book} categoryLabel={category.label} />;
  }
  if (category) return <CategoryPage categoryId={category.id} />;
  return <CategoryDirectory />;
};

// ---------------------------------------------------------------------------
// Level 1 — the six categories of rule book
// ---------------------------------------------------------------------------

const CategoryDirectory: React.FC = () => (
  <div className="bg-white text-neutral-900 min-h-screen pb-8">
    <ModuleHeader title="Court Rules" />
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="mb-6 pt-5 sm:mb-8 sm:pt-7">
        <p className="text-xs sm:text-sm text-neutral-700 max-w-3xl mt-1 leading-relaxed">
          The rules of every court you will appear in. Open a court and use the search banner to go
          straight to a rule, an Order, or an area of court process.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {COURT_RULE_CATEGORIES.map((category) => {
          const [illustration, tone] = COURT_ART[category.id];
          const books = ruleBooksInCategory(category.id);
          return (
            <LibraryCard key={category.id} to={`/court-rules/${category.id}`}
              title={category.label} description={category.description}
              count={category.isStateBased ? `${books.length} jurisdictions` : `${books[0]?.orders.length ?? 0} Orders`}
              illustration={illustration} tone={tone} />
          );
        })}
      </div>
    </div>
  </div>
);

// ---------------------------------------------------------------------------
// Level 2 — the courts inside a category
// ---------------------------------------------------------------------------

const CategoryPage: React.FC<{ categoryId: CourtRuleCategoryId }> = ({ categoryId }) => {
  const category = categoryById(categoryId)!;
  const books = ruleBooksInCategory(categoryId);
  const [query, setQuery] = useState('');

  // A single-court category has nothing to pick from — go straight to its rules.
  if (!category.isStateBased && books.length === 1) {
    return <RuleBookPage book={books[0]} categoryLabel={category.label} backPath="/court-rules" />;
  }

  const needle = query.trim().toLowerCase();
  const visible = books.filter((book) => {
    const alias = book.state === 'Federal Capital Territory' ? 'FCT' : '';
    return [book.state, book.courtName, alias].some((term) => term?.toLowerCase().includes(needle));
  });

  return (
    <div className="min-h-screen bg-white pb-12 text-neutral-900">
      <ModuleHeader title={categoryId === 'high-court' ? 'High Court Rules' : category.label} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link to="/court-rules" className="lawpex-focus-ring mt-3 inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-[#305c52] hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> All court rules
        </Link>
        <p className="mt-1 max-w-3xl text-pretty text-sm leading-relaxed text-stone-700 sm:text-base">
          {category.description}
        </p>
        <div className="relative my-5 max-w-xl">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[#43675d]" />
          <input
            type="search"
            aria-label="Find a state or the FCT"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a state or the FCT"
            className="min-h-12 w-full rounded-full bg-[#f1f5f2] py-3 pl-12 pr-5 text-base text-stone-900 placeholder:text-stone-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#265b50]"
          />
        </div>

        <ul aria-label="Court rule books by jurisdiction" className="grid grid-cols-1 gap-2 min-[550px]:grid-cols-2 min-[900px]:grid-cols-3 xl:grid-cols-4">
          {visible.map((book) => (
            <li key={book.id}>
              <Link
                to={`/court-rules/${categoryId}/${book.id}`}
                className="lawpex-focus-ring group flex h-full items-center gap-3 rounded-xl bg-[#f7f7f2] px-3 py-3 text-[#183b34] transition-colors hover:bg-[#e8f0e9] sm:p-4"
              >
                {book.state && (
                  <svg aria-hidden="true" viewBox="0 0 64 64" className="size-14 shrink-0">
                    <use href={`/illustrations/state-outlines.svg#${stateSlug(book.state)}`} />
                  </svg>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold leading-tight">{book.state}</h2>
                  <p className="mt-1 text-sm leading-snug text-stone-600">{book.courtName}</p>
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-[#517367]" />
              </Link>
            </li>
          ))}
        </ul>
        {visible.length === 0 && (
          <p role="status" className="py-2 text-sm text-stone-600">No jurisdiction matches “{query}”.</p>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Level 3 — one rule book, with the rule/order/process search banner
// ---------------------------------------------------------------------------

const RuleBookPage: React.FC<{
  book: CourtRuleBook;
  categoryLabel: string;
  backPath?: string;
}> = ({
  book,
  categoryLabel,
  backPath = `/court-rules/${book.category}`,
}) => {
  const [query, setQuery] = useState('');
  const [loadedDocumentText, setLoadedDocumentText] = useState(book.documentText ?? '');
  const [documentLoading, setDocumentLoading] = useState(Boolean(book.documentTextLoader && !book.documentText));
  const hits = useMemo(() => searchRuleBook(book, query), [book, query]);

  useEffect(() => {
    let cancelled = false;
    if (book.documentText) {
      setLoadedDocumentText(book.documentText);
      setDocumentLoading(false);
      return () => { cancelled = true; };
    }
    if (!book.documentTextLoader) {
      setLoadedDocumentText('');
      setDocumentLoading(false);
      return () => { cancelled = true; };
    }

    setDocumentLoading(true);
    book.documentTextLoader()
      .then((text) => {
        if (!cancelled) setLoadedDocumentText(text);
      })
      .catch(() => {
        if (!cancelled) setLoadedDocumentText('');
      })
      .finally(() => {
        if (!cancelled) setDocumentLoading(false);
      });

    return () => { cancelled = true; };
  }, [book]);

  const processAreas = useMemo(
    () => Array.from(new Set(book.orders.map((order) => order.processArea))),
    [book],
  );

  const totalRules = book.orders.reduce((count, order) => count + order.rules.length, 0);

  return (
    <div className="bg-white text-neutral-900 min-h-screen pb-8">
      <ModuleHeader title={book.courtName} />
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 pt-5 sm:mb-8 sm:pt-7">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-yellow-700 hover:text-yellow-800 uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {categoryLabel}
          </Link>
          <p className="text-[11px] text-yellow-700 font-mono mt-1">{editionLabel(book)}</p>
          {!documentLoading && !loadedDocumentText && (
            <p className="text-xs sm:text-sm text-neutral-700 max-w-3xl mt-2 leading-relaxed">
              {book.summary}
            </p>
          )}
        </div>

        {documentLoading ? (
          <div className="mb-8 flex min-h-32 items-center justify-center border border-emerald-900/10 bg-[#f3f7ef] px-5 text-sm font-semibold text-emerald-950">
            Loading the searchable source text…
          </div>
        ) : loadedDocumentText ? (
          <div className="mb-8">
            <Link to={`/documents/${book.id}`} className="mb-3 inline-flex items-center gap-1 text-xs font-black uppercase tracking-wide text-yellow-800 hover:text-yellow-950">
              Open dedicated reader <ChevronRight className="h-3.5 w-3.5" />
            </Link>
            <LegalDocumentReader
              title={editionLabel(book)}
              documentId={`rules-${book.id}`}
              documentText={loadedDocumentText}
              documentPath={book.documentPath}
              pageCount={book.documentPages}
            />
          </div>
        ) : book.documentPath ? (
          <div className="mb-8">
            <OfficialPdfReader
              title={editionLabel(book)}
              documentPath={book.documentPath}
              pageCount={book.documentPages}
            />
          </div>
        ) : null}

        {!documentLoading && !loadedDocumentText && (
          <>
            <div className="bg-yellow-100 border border-yellow-400/70 rounded-2xl p-6 sm:p-8 mb-8 shadow-xl">
              <p className="text-[11px] font-bold uppercase tracking-wider text-yellow-700">
                Research aid
              </p>
              <h2 className="mt-1 text-xl font-black font-serif text-neutral-900 sm:text-2xl">
                Searchable rule digest
              </h2>
              <p className="mt-1 max-w-3xl text-xs leading-relaxed text-neutral-600 sm:text-sm">
                Search the structured working digest by rule, Order or area of court process.
              </p>

              <div className="mt-6 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-yellow-700" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search rule / order / area of court process e.g. 'Order 25', 'rule 2', 'summary judgment', 'service'..."
                  className="w-full bg-white text-xs sm:text-sm pl-11 pr-4 py-3.5 rounded-xl border border-neutral-200 text-neutral-900 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {processAreas.map((area) => (
                  <button
                    key={area}
                    onClick={() => setQuery(area)}
                    className="bg-white border border-neutral-200 hover:border-yellow-500/80 text-neutral-700 text-[11px] px-2.5 py-1 rounded-lg transition"
                  >
                    {area}
                  </button>
                ))}
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="bg-yellow-400 text-neutral-950 font-bold text-[11px] px-2.5 py-1 rounded-lg"
                  >
                    Clear search
                  </button>
                )}
              </div>

              <p className="text-[11px] text-neutral-500 mt-4">
                Showing {hits.length} of {totalRules} rules across {book.orders.length} Orders.
                {book.state && ' Order numbering varies between editions — confirm against the edition currently gazetted in your state before filing.'}
              </p>
            </div>

            {hits.length === 0 ? (
              <p className="text-sm text-neutral-600">
                No rule in {book.courtName} matches “{query}”.
              </p>
            ) : (
              <div className="space-y-4">
                {hits.map(({ order, rule }) => (
                  <div
                    key={`${order.orderNumber}-${rule.ruleNumber}-${rule.title}`}
                    className="bg-yellow-100 border border-neutral-200 hover:border-yellow-500/80 p-6 rounded-2xl transition shadow-lg space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-yellow-400/20 text-yellow-700 font-bold text-[10px] px-2 py-0.5 rounded border border-yellow-400/60">
                            Order {order.orderNumber} Rule {rule.ruleNumber}
                          </span>
                          <span className="bg-yellow-200 text-neutral-700 text-[10px] px-2 py-0.5 rounded">
                            {order.processArea}
                          </span>
                        </div>
                        <h3 className="text-base font-bold font-serif text-neutral-900 mt-1.5">{rule.title}</h3>
                        <p className="text-xs text-yellow-700 font-medium">{order.title}</p>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-xl border border-neutral-200 text-xs text-neutral-700 leading-relaxed">
                      {rule.content}
                    </div>

                    <DocumentActions
                      html={buildWordSection(
                        `Order ${order.orderNumber} Rule ${rule.ruleNumber} — ${rule.title}`,
                        `${book.courtName} — ${editionLabel(book)}`,
                        [rule.content],
                      )}
                      filename={`${book.courtName} Order ${order.orderNumber} Rule ${rule.ruleNumber}`}
                      hint="Copy this rule to MS Word for your written address."
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
