import { ModuleHeader } from '../ModuleHeader';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { StudyResult, StudySearch, StudySection } from './StudyDirectory';
import {
  AI_LESSON_STAGES,
  AI_LITIGATION_LESSONS,
  aiLessonById,
  lessonsInStage,
  searchAiLessons,
} from '../../data/litigationAI';
import { AiLitigationLesson } from '../../types';
import { DocumentActions } from '../DocumentActions';
import { ProseView } from '../ProseView';
import { buildWordList, buildWordSection } from '../../lib/copyToWord';
import { proseToWordHtml } from '../../lib/prose';

interface LitigationAIViewProps {
  /** Lesson taken from the URL (`/learn-litigation-ai/:lessonId`). */
  lessonId?: string;
}

export const LitigationAIView: React.FC<LitigationAIViewProps> = ({ lessonId }) => {
  const lesson = lessonId ? aiLessonById(lessonId) : undefined;
  if (lesson) return <LessonDetail lesson={lesson} />;
  return <LessonDirectory />;
};

// ---------------------------------------------------------------------------
// The curriculum
// ---------------------------------------------------------------------------

const LessonDirectory: React.FC = () => {
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('all');

  const needle = query.trim();
  const lessons = useMemo(() => {
    const matched = searchAiLessons(needle);
    return stage === 'all' ? matched : matched.filter((lesson) => lesson.stage === stage);
  }, [needle, stage]);

  const totalMinutes = AI_LITIGATION_LESSONS.reduce(
    (total, lesson) => total + lesson.durationMinutes,
    0,
  );

  return (
    <div className="study-page">
      <ModuleHeader title="Learn litigation with AI tools" />
      <div className="study-container">
        <p className="study-intro">{`Practise research, drafting and advocacy in ${AI_LITIGATION_LESSONS.length} lessons. About ${Math.round(totalMinutes / 60)} hours in total.`}</p>
        <StudySearch searchLabel="Search lessons and prompts" query={query} onSearch={setQuery}
          filterLabel="Curriculum stage" filter={stage} onFilter={setStage}
          options={[
            { value: 'all', label: 'All stages' },
            ...AI_LESSON_STAGES.map(item => ({ value: item.id, label: `${item.id} (${lessonsInStage(item.id).length})` })),
          ]}
          resultCount={`${lessons.length} ${lessons.length === 1 ? 'lesson' : 'lessons'}`} />
        <aside className="study-note">
          <strong>Before you file</strong>
          <p>Read each cited case in a report and check every line of the draft. You remain responsible for what you file.</p>
        </aside>
        {lessons.length === 0 && <p>No lessons match your search.</p>}
        <div className="study-results">
          {lessons.map(lesson => (
            <StudyResult key={lesson.id} to={`/learn-litigation-ai/${lesson.id}`} title={lesson.title}
              category={lesson.stage} description={lesson.objective}
              meta={`${lesson.level} · ${lesson.durationMinutes} min · ${lesson.prompts.length} prompts`} />
          ))}
        </div>
      </div>
    </div>
  );
};

const LessonDetail: React.FC<{ lesson: AiLitigationLesson }> = ({ lesson }) => (
  <div className="study-page">
    <ModuleHeader title={lesson.title} />
    <article className="study-reader">
      <Link to="/learn-litigation-ai" className="study-back lawpex-focus-ring"><ArrowLeft size={16} /> All lessons</Link>
      <header>
        <p className="study-meta">{lesson.stage} · {lesson.level} · {lesson.durationMinutes} minutes</p>
        <p>{lesson.objective}</p>
        <p><strong>How AI helps. </strong>{lesson.whatTheAiDoes}</p>
      </header>

      <StudySection title="The lesson">
        <ProseView body={lesson.body} className="study-prose" />
        <DocumentActions className="mt-4"
          html={proseToWordHtml(lesson.title, `LAWPEX — ${lesson.stage}`, lesson.body)}
          filename={lesson.title} hint="" />
      </StudySection>

      <StudySection title="Practice prompts">
        <p>Choose a prompt and replace the bracketed text with details from your matter.</p>
        {lesson.prompts.map(prompt => (
          <details className="study-prompt" key={prompt.label}>
            <summary className="lawpex-focus-ring">{prompt.label}</summary>
            <blockquote>{prompt.prompt}</blockquote>
            <Link className="study-back lawpex-focus-ring" to={`/ai-assistant?prompt=${encodeURIComponent(prompt.prompt)}`}>
              Open in AI Draft Wizard <ArrowRight size={16} />
            </Link>
            <DocumentActions html={buildWordSection(prompt.label, lesson.title, [prompt.prompt])}
              filename={prompt.label} hint="" />
          </details>
        ))}
      </StudySection>

      <StudySection title="Verify before you file">
        <ul className="study-list">{lesson.verificationSteps.map((step, index) => <li key={index}>{step}</li>)}</ul>
        <div className="study-note mt-4"><strong>Practise it</strong><p>{lesson.exercise}</p></div>
        <DocumentActions
          html={[
            buildWordList('Verify before you file', lesson.title, lesson.verificationSteps),
            buildWordSection('Exercise', '', [lesson.exercise]),
          ].join('')}
          filename={`${lesson.title} - verification checklist`} hint="Export the checklist and exercise." />
      </StudySection>
    </article>
  </div>
);
