import { ArrowRight, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANDMARK_CASES } from '../data/legalData';

const selections = [
  { id: 'case-008', question: 'Who inherits under customary law?', paper: 'bg-[#e4dcfa]', tilt: '-rotate-2' },
  { id: 'case-009', question: 'When can a party replace its candidate?', paper: 'bg-[#ccece2]', tilt: 'rotate-2' },
  { id: 'case-010', question: 'What gives a court jurisdiction?', paper: 'bg-[#f9e5ad]', tilt: '-rotate-1' },
];

export function LandmarkCaseShelf() {
  return (
    <section id="landmark-cases" aria-labelledby="landmark-title" className="scroll-mt-16 bg-[#faf9f5] py-10 text-[#211e1a] sm:py-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <h2 id="landmark-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Landmark cases</h2>
        <p className="mt-2 max-w-prose text-base leading-relaxed text-stone-600">Explore three questions that reached Nigeria’s appellate courts.</p>
        <ul className="lawpex-scrollbar-hide -mx-5 mt-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 py-2 sm:-mx-8 sm:px-8 sm:scroll-px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:px-0">
          {selections.map(({ id, question, paper, tilt }) => {
            const report = LANDMARK_CASES.find(item => item.id === id);
            if (!report) return null;
            return (
              <li key={id} className="w-[80%] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none">
                <Link to={`/case-law/case/${id}`} aria-label={`${question} Read ${report.title}`}
                  className={`lawpex-focus-ring group flex h-full flex-col overflow-hidden rounded-2xl p-5 pb-0 ${paper}`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[1.35rem] font-semibold leading-tight tracking-tight">{question}</h3>
                    <ArrowRight aria-hidden="true" className="mt-1 size-5 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
                  </div>
                  <p className="mb-7 mt-2 text-sm leading-snug text-stone-700">{report.title}</p>
                  <div aria-hidden="true" className={`mx-1 mt-auto h-40 origin-bottom overflow-hidden rounded-t-sm bg-[#fffefa] px-4 pt-4 text-[#272d2b] shadow-md ${tilt}`}>
                    <div className="flex items-center justify-between border-b border-stone-300 pb-2 text-xs font-bold">
                      <span className="flex items-center gap-1.5"><Scale className="size-4" /> LAWPEX</span>
                      <span className="font-normal">{report.year}</span>
                    </div>
                    <p className="mt-3 text-xs font-medium">{report.court}</p>
                    <p className="mt-1 font-serif text-base font-bold">{report.citation}</p>
                    <p className="mt-2 font-serif text-sm leading-relaxed text-stone-600">{report.factsSummary}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
