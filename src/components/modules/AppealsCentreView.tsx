import { ModuleHeader } from '../ModuleHeader';
import { useState } from 'react';
import { ArrowRight, ChevronDown, Clock } from 'lucide-react';
import { APPEAL_LADDERS, APPEAL_RIGHTS } from '../../data/appeals';
import { DocumentActions } from '../DocumentActions';
import { buildWordDraft, buildWordList, buildWordSection } from '../../lib/copyToWord';

interface AppealsCentreViewProps {
  setActiveTab: (tab: string) => void;
}

const topicGroups = [
  { label: 'Right to appeal', topics: APPEAL_RIGHTS },
  { label: 'Appeal routes and drafts', topics: APPEAL_LADDERS },
];

function GuidanceList({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h3 className="font-semibold text-[#173f38]">{title}</h3>
      <ul className="mt-2 list-disc space-y-2 pl-5 marker:text-[#608675]">
        {items.map(item => <li key={item} className="pl-1">{item}</li>)}
      </ul>
    </section>
  );
}

export function AppealsCentreView({ setActiveTab }: AppealsCentreViewProps) {
  const [selectedId, setSelectedId] = useState(APPEAL_RIGHTS[0].id);
  const right = APPEAL_RIGHTS.find(item => item.id === selectedId);
  const ladder = APPEAL_LADDERS.find(item => item.id === selectedId);
  const topic = right ?? ladder;
  if (!topic) return null;

  return (
    <div className="min-h-screen bg-[#fffefa] text-[#26332e]">
      <ModuleHeader title="Appeals" />
      <div className="mx-auto max-w-6xl px-5 pb-12 sm:px-8 lg:px-12">
        <p className="max-w-prose pt-5 text-sm leading-relaxed text-stone-700 sm:pt-7">Rights of appeal, filing time limits and sample court processes.</p>

        <div className="pt-5 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12 lg:pt-7">
          <nav aria-label="Appeal topics" className="mb-6 lg:sticky lg:top-20 lg:mb-0 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">
            <label className="block lg:hidden">
              <span className="text-sm font-semibold">Choose a topic</span>
              <select className="lawpex-focus-ring mt-1 block min-h-11 w-full rounded-lg bg-[#eaf0e9] px-3 text-base"
                value={selectedId} onChange={event => setSelectedId(event.target.value)}>
                {topicGroups.map(group => (
                  <optgroup key={group.label} label={group.label}>
                    {group.topics.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="hidden space-y-5 lg:block">
              {topicGroups.map(group => (
                <div key={group.label}>
                  <h2 className="mb-1 px-3 text-sm font-bold text-[#173f38]">{group.label}</h2>
                  {group.topics.map(item => (
                    <button key={item.id} type="button" aria-current={item.id === selectedId ? 'true' : undefined}
                      onClick={() => setSelectedId(item.id)}
                      className="lawpex-focus-ring block w-full rounded-md px-3 py-2 text-left text-sm leading-snug hover:bg-[#eff3ec] aria-current:bg-[#e2ede4] aria-current:font-semibold">
                      {item.title}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </nav>

          <article key={selectedId} aria-labelledby="appeal-title" className="min-w-0 max-w-[70ch] space-y-5 text-[1rem] leading-[1.6]">
            <header>
              <h2 id="appeal-title" className="font-serif text-[1.65rem] font-bold leading-tight tracking-tight text-[#173f38] sm:text-[2rem]">{topic.title}</h2>
              <p className="mt-1.5 text-sm font-medium text-[#597065]">{right?.constitutionalBasis ?? `${ladder?.fromCourt} → ${ladder?.toCourt}`}</p>
              <p className="mt-3">{topic.summary}</p>
            </header>

            {ladder?.note && <p className="font-medium text-[#384d43]">{ladder.note}</p>}

            <section className="rounded-lg bg-[#f5efdc] px-4 py-3">
              <h3 className="flex items-center gap-2 font-semibold"><Clock aria-hidden="true" className="size-4" />Time limit</h3>
              <p className="mt-1">{topic.timeframe}</p>
            </section>

            {right && (
              <>
                <GuidanceList title="When it applies" items={right.whenItApplies} />
                <GuidanceList title="Practice notes" items={right.practiceNotes} />
                <DocumentActions
                  html={[
                    buildWordSection(right.title, right.constitutionalBasis, [right.summary, right.timeframe]),
                    buildWordList('When it applies', '', right.whenItApplies),
                    buildWordList('Practice notes', '', right.practiceNotes),
                  ].join('')}
                  filename={right.title} hint=""
                />
              </>
            )}
            {ladder && (
              <>
                <GuidanceList title="What this appeal requires" items={ladder.requirements} />
                <section>
                  <h3 className="mb-1 font-semibold text-[#173f38]">Sample appeal drafts ({ladder.drafts.length})</h3>
                  {ladder.drafts.map(draft => (
                    <details key={draft.id} className="group border-b border-[#d9e0d8]">
                      <summary className="lawpex-focus-ring flex cursor-pointer list-none items-start justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
                        <span>
                          <span className="block font-medium">{draft.title}</span>
                          <span className="mt-1 block text-sm text-[#515d56]">{draft.description}</span>
                        </span>
                        <ChevronDown aria-hidden="true" className="mt-1 size-4 shrink-0 group-open:rotate-180" />
                      </summary>
                      <pre className="mb-3 whitespace-pre-wrap break-words rounded-md bg-[#f1f3ec] p-4 font-mono text-sm">{draft.sampleText}</pre>
                      <DocumentActions html={buildWordDraft(draft.title, ladder.title, draft.sampleText)}
                        filename={draft.title} hint="Replace the bracketed placeholders in Word." className="pb-4" />
                    </details>
                  ))}
                </section>
              </>
            )}

            <button type="button" onClick={() => setActiveTab('drafts')}
              className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#24594c] hover:underline">
              Open the full draft library <ArrowRight aria-hidden="true" className="size-4" />
            </button>
          </article>
        </div>
      </div>
    </div>
  );
}
