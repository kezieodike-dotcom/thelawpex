import { ModuleHeader } from '../ModuleHeader';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Play } from 'lucide-react';
import { StudyResult, StudySearch, StudySection } from './StudyDirectory';
import { COURTROOM_VIDEOS } from '../../data/legalData';
import {
  PROCEDURE_TRACKS,
  procedureById,
  proceduresInTrack,
  searchProcedures,
} from '../../data/procedures';
import { CourtroomProcedure } from '../../types';
import { DocumentActions } from '../DocumentActions';
import { buildWordList, buildWordSection } from '../../lib/copyToWord';

interface CourtroomPracticalsViewProps {
  /** Procedure taken from the URL (`/courtroom-practicals/:procedureId`). */
  procedureId?: string;
}

export const CourtroomPracticalsView: React.FC<CourtroomPracticalsViewProps> = ({ procedureId }) => {
  const procedure = procedureId ? procedureById(procedureId) : undefined;
  if (procedure) return <ProcedureDetail procedure={procedure} />;
  return <PracticalsHome />;
};

// ---------------------------------------------------------------------------
// The module home — procedures first, demonstrations second
// ---------------------------------------------------------------------------

const PracticalsHome: React.FC = () => {
  const [tab, setTab] = useState<'procedures' | 'videos'>('procedures');

  return (
    <div className="study-page">
      <ModuleHeader title="Courtroom procedures" />
      <div className="study-container">
        <p className="study-intro">Follow each proceeding from its first stage to the last, with governing rules and examples of what counsel says in court.</p>
        <div className="study-switch" role="group" aria-label="Courtroom resources">
          <button className="lawpex-focus-ring" aria-pressed={tab === 'procedures'} onClick={() => setTab('procedures')}>Procedures</button>
          <button className="lawpex-focus-ring" aria-pressed={tab === 'videos'} onClick={() => setTab('videos')}>Video demonstrations</button>
        </div>
        {tab === 'procedures' ? <ProcedureDirectory /> : <VideoLibrary />}
      </div>
    </div>
  );
};

const ProcedureDirectory: React.FC = () => {
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState<string>('all');

  const needle = query.trim();
  const results = useMemo(() => {
    const matched = searchProcedures(needle);
    return track === 'all' ? matched : matched.filter((procedure) => procedure.track === track);
  }, [needle, track]);

  return (
    <>
      <StudySearch searchLabel="Search procedures" query={query} onSearch={setQuery}
        filterLabel="Proceeding type" filter={track} onFilter={setTrack}
        options={[
          { value: 'all', label: 'All proceedings' },
          ...PROCEDURE_TRACKS.map(item => ({ value: item.id, label: `${item.label} (${proceduresInTrack(item.id).length})` })),
        ]}
        resultCount={`${results.length} ${results.length === 1 ? 'procedure' : 'procedures'}`} />
      {results.length === 0 && <p>No procedures match your search.</p>}
      <div className="study-results">
        {results.map(procedure => (
          <StudyResult key={procedure.id} to={`/courtroom-practicals/${procedure.id}`} title={procedure.title}
            category={PROCEDURE_TRACKS.find(item => item.id === procedure.track)?.label ?? procedure.track}
            description={procedure.summary}
            meta={`${procedure.court} · ${procedure.stages.length} stages · ${procedure.stages.reduce((count, stage) => count + stage.steps.length, 0)} steps`} />
        ))}
      </div>
    </>
  );
};

const ProcedureDetail: React.FC<{ procedure: CourtroomProcedure }> = ({ procedure }) => {
  const trackLabel =
    PROCEDURE_TRACKS.find((item) => item.id === procedure.track)?.label ?? procedure.track;

  const wordDocument = [
    buildWordSection(procedure.title, `${procedure.court} — ${trackLabel}`, [procedure.summary]),
    ...procedure.stages.map((stage) => buildWordList(stage.heading, '', stage.steps)),
    buildWordList('What counsel says in court', '', procedure.saidInCourt),
    buildWordList('Common pitfalls', '', procedure.pitfalls),
    buildWordList('Governing rules', '', procedure.governingRules),
  ].join('');

  return (
    <div className="study-page">
      <ModuleHeader title={procedure.title} />
      <article className="study-reader">
        <Link to="/courtroom-practicals" className="study-back lawpex-focus-ring"><ArrowLeft size={16} /> All procedures</Link>
        <header>
          <p className="study-meta">{trackLabel} · {procedure.court} · {procedure.typicalDuration}</p>
          <p>{procedure.summary}</p>
        </header>
        {procedure.stages.map(stage => (
          <StudySection key={stage.heading} title={stage.heading}>
            <ol className="study-list">{stage.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          </StudySection>
        ))}
        <StudySection title="What counsel says in court">
          <ul className="study-list italic">{procedure.saidInCourt.map((line, index) => <li key={index}>{line}</li>)}</ul>
        </StudySection>
        <StudySection title="Common pitfalls">
          <ul className="study-list">{procedure.pitfalls.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </StudySection>
        <StudySection title="Governing rules">
          <p>Confirm the Order and Rule numbers against the edition in force in your court.</p>
          <ul className="study-list">{procedure.governingRules.map((rule, index) => <li key={index}>{rule}</li>)}</ul>
        </StudySection>
        <DocumentActions className="mt-5" html={wordDocument} filename={procedure.title} hint="Copy the whole procedure to MS Word as a bench note." />
      </article>
    </div>
  );
};

const VideoLibrary: React.FC = () => {
  const [selected, setSelected] = useState(COURTROOM_VIDEOS[0]);
  const [isPlaying, setIsPlaying] = useState(false);

  const select = (video: (typeof COURTROOM_VIDEOS)[number]) => {
    setSelected(video);
    setIsPlaying(false);
  };

  return (
    <section className="study-video mt-4 max-w-3xl">
      <label className="block">
        <span className="block font-semibold mb-1">Choose a demonstration</span>
        <select className="study-filter lawpex-focus-ring w-full" value={selected.id}
          onChange={event => {
            const video = COURTROOM_VIDEOS.find(item => item.id === event.target.value);
            if (video) select(video);
          }}>
          {COURTROOM_VIDEOS.map(video => <option value={video.id} key={video.id}>{video.title}</option>)}
        </select>
      </label>
      <h2 className="mt-5">{selected.title}</h2>
      <p className="study-meta mb-3">{selected.topic} · {selected.duration}</p>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-[#213930]">
        {isPlaying ? (
          <iframe src={selected.videoUrl} title={selected.title} className="size-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        ) : (
          <button className="lawpex-focus-ring grid size-full place-items-center" aria-label={`Play ${selected.title}`} onClick={() => setIsPlaying(true)}>
            <img src={selected.thumbnailUrl} alt="" className="absolute inset-0 size-full object-cover opacity-65" />
            <span className="relative grid size-14 place-items-center rounded-full bg-[#f7c915]"><Play aria-hidden="true" size={24} /></span>
          </button>
        )}
      </div>
      <StudySection title="Instructor lecture notes">
        <p className="study-meta">{selected.instructorName} · {selected.instructorTitle}</p>
        <p className="mt-2 whitespace-pre-wrap">{selected.summaryNotes}</p>
        <DocumentActions className="mt-4" html={buildWordSection(selected.title,
          `${selected.instructorName} — ${selected.instructorTitle}`, selected.summaryNotes.split('\n').filter(Boolean))}
          filename={selected.title} hint="Copy the lecture notes to MS Word." />
      </StudySection>
    </section>
  );
};
