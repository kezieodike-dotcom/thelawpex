import { ModuleHeader } from './ModuleHeader';
import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  BriefcaseBusiness,
  Check,
  Copy,
  Download,
  FileCheck2,
  FileSearch,
  FileSignature,
  FileText,
  Gavel,
  LoaderCircle,
  Search,
  Plus,
  RotateCcw,
  ShieldCheck,
  Upload,
  WandSparkles,
  X,
} from 'lucide-react';
import {
  DRAFT_WIZARD_MAX_FILES,
  buildDraftWizardFormData,
  validateDraftWizardFile,
  validateDraftWizardInput,
  type DraftWizardErrors,
  type DraftWizardType,
} from '../lib/aiDraftWizard';
import { downloadDraftDocx } from '../lib/downloadDraftDocx';
import { AgreementDraftPanel } from './AgreementDraftPanel';

type WizardStage = 1 | 2 | 3 | 4;
type AssistantMode = 'draft' | 'board' | 'revisor' | 'researcher';

interface MatterForm {
  matterTitle: string;
  court: string;
  claimant: string;
  defendant: string;
  facts: string;
  instructions: string;
}

interface GeneratedDraft {
  documentTitle: string;
  draftText: string;
  documentCount: number;
  notice: string;
}

interface BoardForm {
  meetingTitle: string;
  meetingDate: string;
  attendees: string;
  agenda: string;
  meetingNotes: string;
  outputType: string;
}

interface ResearchForm {
  question: string;
  jurisdiction: string;
  focus: string;
}

interface AssistantModePanelProps {
  mode: Exclude<AssistantMode, 'draft'>;
  boardForm: BoardForm;
  setBoardForm: React.Dispatch<React.SetStateAction<BoardForm>>;
  boardOutput: string;
  boardBusy: boolean;
  boardError: string;
  onGenerateBoard: () => void;
  reviewInputRef: React.RefObject<HTMLInputElement | null>;
  reviewFile: File | null;
  setReviewFile: React.Dispatch<React.SetStateAction<File | null>>;
  reviewInstructions: string;
  setReviewInstructions: React.Dispatch<React.SetStateAction<string>>;
  reviewOutput: string;
  reviewBusy: boolean;
  reviewError: string;
  onReview: () => void;
  researchForm: ResearchForm;
  setResearchForm: React.Dispatch<React.SetStateAction<ResearchForm>>;
  researchOutput: string;
  researchBusy: boolean;
  researchError: string;
  onResearch: () => void;
}

const EMPTY_FORM: MatterForm = {
  matterTitle: '',
  court: '',
  claimant: '',
  defendant: '',
  facts: '',
  instructions: '',
};

const ASSISTANT_MODES: Array<{
  id: AssistantMode;
  label: string;
  description: string;
  icon: React.ElementType;
}> = [
  { id: 'draft', label: 'Draft Wizard', description: 'Court documents and legal agreements', icon: WandSparkles },
  { id: 'board', label: 'Board Assistant', description: 'Minutes, reports and board packs', icon: BriefcaseBusiness },
  { id: 'revisor', label: 'Revisor', description: 'Review uploaded documents against instructions', icon: FileSearch },
  { id: 'researcher', label: 'Researcher', description: 'Turn a legal question into a research brief', icon: BookOpenCheck },
];

const FIELD_CLASS =
  'auth-input mt-1.5 block font-normal';

export const AILegalAssistantView: React.FC = () => {
  const [mode, setMode] = useState<AssistantMode>('draft');
  const [draftType, setDraftType] = useState<DraftWizardType | null>(null);
  const [stage, setStage] = useState<WizardStage>(1);
  const [form, setForm] = useState<MatterForm>(EMPTY_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<DraftWizardErrors>({});
  const [fileError, setFileError] = useState('');
  const [requestError, setRequestError] = useState('');
  const [generatedDraft, setGeneratedDraft] = useState<GeneratedDraft | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [boardForm, setBoardForm] = useState<BoardForm>({
    meetingTitle: '',
    meetingDate: '',
    attendees: '',
    agenda: '',
    meetingNotes: '',
    outputType: 'Board minutes',
  });
  const [boardOutput, setBoardOutput] = useState('');
  const [boardBusy, setBoardBusy] = useState(false);
  const [boardError, setBoardError] = useState('');
  const [reviewFile, setReviewFile] = useState<File | null>(null);
  const [reviewInstructions, setReviewInstructions] = useState('');
  const [reviewOutput, setReviewOutput] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [researchForm, setResearchForm] = useState<ResearchForm>({ question: '', jurisdiction: 'Nigeria', focus: 'Authorities and procedure' });
  const [researchOutput, setResearchOutput] = useState('');
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchError, setResearchError] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const reviewInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const prompt = searchParams.get('prompt');
    if (!prompt) return;
    setDraftType('court');
    setForm((current) => ({ ...current, instructions: prompt }));
    searchParams.delete('prompt');
    setSearchParams(searchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const updateField = (field: keyof MatterForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === 'facts' || field === 'instructions') {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const selectStage = (nextStage: WizardStage) => {
    setStage(nextStage);
    requestAnimationFrame(() => document.getElementById(`draft-step-${nextStage}`)?.focus());
  };

  const askAssistant = async (prompt: string, modeName: string, context: unknown) => {
    const response = await fetch('/api/ai/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, mode: modeName, context }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'The assistant could not complete this request.');
    return data.answer as string;
  };

  const generateBoardWork = async () => {
    if (!boardForm.meetingNotes.trim() && !boardForm.agenda.trim()) {
      setBoardError('Add meeting notes or an agenda before generating the board document.');
      return;
    }
    setBoardBusy(true);
    setBoardError('');
    try {
      setBoardOutput(await askAssistant(
        `Prepare a ${boardForm.outputType} from the board meeting information below. Preserve supplied names, dates, decisions and action owners exactly. Clearly separate confirmed decisions, resolutions, action items, risks and matters for follow-up. Do not invent missing information; mark it [TO BE CONFIRMED].\n\nMeeting: ${boardForm.meetingTitle || '[Untitled meeting]'}\nDate: ${boardForm.meetingDate || '[Date not supplied]'}\nAttendees: ${boardForm.attendees || '[Not supplied]'}\nAgenda:\n${boardForm.agenda || '[Not supplied]'}\nMeeting notes:\n${boardForm.meetingNotes || '[Not supplied]'}`,
        'board-assistant',
        boardForm,
      ));
    } catch (error) {
      setBoardError(error instanceof Error ? error.message : 'The board document could not be generated.');
    } finally {
      setBoardBusy(false);
    }
  };

  const reviewDocument = async () => {
    if (!reviewFile) {
      setReviewError('Choose a document to review first.');
      return;
    }
    if (!reviewInstructions.trim()) {
      setReviewError('Provide specific review instructions first.');
      return;
    }
    setReviewBusy(true);
    setReviewError('');
    try {
      const body = new FormData();
      body.append('instructions', reviewInstructions);
      body.append('documents', reviewFile);
      const response = await fetch('/api/ai/revisor', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The document could not be reviewed.');
      setReviewOutput(data.reviewText || 'No review was returned.');
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : 'The document could not be reviewed.');
    } finally {
      setReviewBusy(false);
    }
  };

  const runResearch = async () => {
    if (!researchForm.question.trim()) {
      setResearchError('Enter a research question first.');
      return;
    }
    setResearchBusy(true);
    setResearchError('');
    try {
      setResearchOutput(await askAssistant(
        `Research this Nigerian legal question as a research assistant. Return a concise research brief with: issue, short answer, governing constitutional/statutory provisions, relevant Nigerian cases or authorities, procedural implications, open questions and verification checklist. Do not fabricate authorities or quotations; say plainly when a source must be verified.\n\nQuestion: ${researchForm.question}\nJurisdiction: ${researchForm.jurisdiction}\nResearch focus: ${researchForm.focus}`,
        'researcher',
        researchForm,
      ));
    } catch (error) {
      setResearchError(error instanceof Error ? error.message : 'The research brief could not be generated.');
    } finally {
      setResearchBusy(false);
    }
  };

  const addFiles = (incoming: File[]) => {
    setFileError('');
    const next = [...files];
    for (const file of incoming) {
      const validationError = validateDraftWizardFile(file);
      if (validationError) {
        setFileError(`${file.name}: ${validationError}`);
        continue;
      }
      if (next.some((existing) => existing.name === file.name && existing.size === file.size)) continue;
      if (next.length >= DRAFT_WIZARD_MAX_FILES) {
        setFileError(`Upload no more than ${DRAFT_WIZARD_MAX_FILES} supporting documents.`);
        break;
      }
      next.push(file);
    }
    setFiles(next);
  };

  const generateDraft = async () => {
    const nextErrors = validateDraftWizardInput(form);
    setErrors(nextErrors);
    setRequestError('');
    if (nextErrors.facts) {
      selectStage(1);
      return;
    }
    if (nextErrors.instructions) {
      selectStage(3);
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/ai/draft-wizard', {
        method: 'POST',
        body: buildDraftWizardFormData({ ...form, files }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The draft could not be generated.');
      setGeneratedDraft(data);
      selectStage(4);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'The draft could not be generated.');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetWizard = () => {
    setStage(1);
    setForm(EMPTY_FORM);
    setFiles([]);
    setErrors({});
    setFileError('');
    setRequestError('');
    setGeneratedDraft(null);
    setCopied(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyDraft = async () => {
    if (!generatedDraft) return;
    await navigator.clipboard.writeText(generatedDraft.draftText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#fffdf6] text-stone-950">
      <ModuleHeader title="Legal workbench" />
      <div className="mx-auto max-w-[58rem] px-5 py-7 sm:px-8 sm:py-12">
        <header className="mb-6">
          <label className="mt-4 flex items-center gap-3 text-sm font-semibold md:hidden">
            Tool
            <select aria-label="Tool" value={mode} onChange={(event) => setMode(event.target.value as AssistantMode)} className="auth-input min-w-0 flex-1">
              {ASSISTANT_MODES.map((tool) => <option key={tool.id} value={tool.id}>{tool.label}</option>)}
            </select>
          </label>
          <nav aria-label="Workbench tools" className="mt-4 hidden flex-wrap gap-2 md:flex">
            {ASSISTANT_MODES.map(({ id, label, icon: Icon, description }) => (
              <button key={id} type="button" onClick={() => setMode(id)} aria-pressed={mode === id}
                aria-label={`${label} ${description}`}
                className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold hover:bg-stone-100 aria-pressed:bg-stone-900 aria-pressed:text-white">
                <Icon aria-hidden="true" className="size-4" />{label}
              </button>
            ))}
          </nav>
        </header>
        <div id="assistant-draft" hidden={mode !== 'draft'} className="scroll-mt-24">
          <h2 className="mb-3 text-lg font-bold">{draftType ? 'Document type' : 'What are you drafting?'}</h2>
          <div role="group" aria-label="Draft type" className={`mb-6 grid gap-2 ${draftType ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
            {([
              { id: 'court', label: 'Court document', name: 'Court Ready Working Document', hint: 'Start with the facts and relief sought.', icon: Gavel },
              { id: 'agreement', label: 'Legal agreement', name: 'Legal Agreement', hint: 'Set out the parties and agreed terms.', icon: FileSignature },
            ] as const).map(({ id, label, name, hint, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setDraftType(id)} aria-label={name} aria-pressed={draftType === id}
                className="lawpex-focus-ring flex min-h-14 items-center gap-2 rounded-lg bg-stone-100 px-3 py-2 text-left text-sm font-semibold hover:bg-amber-100 aria-pressed:bg-[#facc15] sm:px-4">
                <Icon aria-hidden="true" className="size-5 shrink-0" />
                <span className="flex-1">{label}{!draftType && <span className="mt-1 block text-sm font-normal text-stone-600">{hint}</span>}</span>
                {!draftType && <ArrowRight aria-hidden="true" className="size-4 shrink-0" />}
              </button>
            ))}
          </div>
          <div hidden={draftType !== 'court'}>
          <section aria-label="Court document" className="min-w-0">
            <nav aria-label="Draft steps" className="mb-5 grid grid-cols-4">
              {(['Brief', 'Files', 'Instructions', 'Review'] as const).map((label, index) => {
                const step = (index + 1) as WizardStage;
                return (
                  <button key={label} type="button" onClick={() => selectStage(step)}
                    aria-current={stage === step ? 'step' : undefined}
                    className="lawpex-focus-ring min-h-11 border-b-2 border-stone-200 text-[0.82rem] font-semibold text-stone-600 aria-[current=step]:border-stone-900 aria-[current=step]:text-stone-950">
                    {label}
                  </button>
                );
              })}
            </nav>
            <div>
              <div id="draft-step-1" hidden={stage !== 1} tabIndex={-1} className="outline-none max-w-4xl scroll-mt-24">
                  <h3 className="mb-3 text-xl font-bold">Matter brief</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-bold text-stone-800 sm:col-span-2">
                      Case scenario and issues <span className="text-red-700">*</span>
                      <textarea value={form.facts} onChange={(event) => updateField('facts', event.target.value)} rows={4} className={`${FIELD_CLASS} resize-y leading-6`} aria-invalid={Boolean(errors.facts)} aria-describedby={errors.facts ? 'facts-error' : undefined} placeholder="Describe the client's account in full. Include the chronology, important dates, disputed conduct, loss suffered and the outcome the client wants." />
                      {errors.facts ? <span id="facts-error" className="mt-2 block text-sm font-semibold text-red-700">{errors.facts}</span> : null}
                    </label>
                    <label className="text-sm font-bold text-stone-800 sm:col-span-2">
                      Matter title <span className="font-normal text-stone-400">(optional)</span>
                      <input value={form.matterTitle} onChange={(event) => updateField('matterTitle', event.target.value)} className={FIELD_CLASS} placeholder="Okafor unlawful eviction matter" />
                    </label>
                    <label className="text-sm font-bold text-stone-800 sm:col-span-2">
                      Court or jurisdiction <span className="font-normal text-stone-400">(optional)</span>
                      <input value={form.court} onChange={(event) => updateField('court', event.target.value)} className={FIELD_CLASS} placeholder="High Court of Rivers State, Port Harcourt Judicial Division" />
                    </label>
                    <label className="text-sm font-bold text-stone-800">
                      Claimant / Applicant <span className="font-normal text-stone-400">(optional)</span>
                      <input value={form.claimant} onChange={(event) => updateField('claimant', event.target.value)} className={FIELD_CLASS} placeholder="Client or applicant name" />
                    </label>
                    <label className="text-sm font-bold text-stone-800">
                      Defendant / Respondent <span className="font-normal text-stone-400">(optional)</span>
                      <input value={form.defendant} onChange={(event) => updateField('defendant', event.target.value)} className={FIELD_CLASS} placeholder="Opposing party name" />
                    </label>
                  </div>
              </div>

              <div id="draft-step-2" hidden={stage !== 2} tabIndex={-1} className="outline-none max-w-4xl scroll-mt-24">
                  <h3 className="mb-3 text-xl font-bold">Supporting documents <span className="text-sm font-normal text-stone-500">(optional)</span></h3>
                  <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.txt,.md" aria-label="Court supporting documents" className="hidden" onChange={(event) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ''; }} />
                  <div
                    onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(event) => { event.preventDefault(); setIsDragging(false); addFiles(Array.from(event.dataTransfer.files)); }}
                    className={`rounded-lg px-4 py-5 text-center transition-colors ${isDragging ? 'bg-amber-100' : 'bg-stone-100'}`}
                  >
                    <p className="mt-4 text-base font-black">Add the documents behind the brief</p>
                    <p className="mt-1 text-sm text-stone-500">Up to 8 PDF, DOCX, TXT or MD files, 10 MB each.</p>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="lawpex-focus-ring mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-amber-300 px-5 text-sm font-black text-stone-950 hover:bg-amber-200 active:translate-y-px">
                      <Plus className="h-4 w-4" /> Select documents
                    </button>
                  </div>
                  {fileError && <p role="alert" className="mt-3 border-l-2 border-red-600 pl-3 text-sm font-semibold text-red-700">{fileError}</p>}
                  {files.length > 0 && (
                    <div className="mt-7 divide-y divide-amber-100 border-y border-amber-200">
                      {files.map((file) => (
                        <div key={`${file.name}-${file.size}`} className="flex items-center gap-3 py-4">
                          <FileText className="h-5 w-5 shrink-0 text-amber-700" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold">{file.name}</p>
                            <p className="mt-0.5 text-xs text-stone-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                          <button type="button" onClick={() => setFiles((current) => current.filter((item) => item !== file))} aria-label={`Remove ${file.name}`} className="lawpex-focus-ring rounded-lg p-2 text-stone-500 hover:bg-red-50 hover:text-red-700"><X className="h-4 w-4" /></button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              <div id="draft-step-3" hidden={stage !== 3} tabIndex={-1} className="outline-none max-w-4xl scroll-mt-24">
                  <h3 className="mb-3 text-xl font-bold">Drafting instructions</h3>
                  <label className="text-sm font-bold text-stone-800">
                    Lawyer's drafting instruction <span className="text-red-700">*</span>
                    <textarea value={form.instructions} onChange={(event) => updateField('instructions', event.target.value)} rows={5} className={`${FIELD_CLASS} resize-y leading-6`} aria-invalid={Boolean(errors.instructions)} aria-describedby={errors.instructions ? 'instructions-error' : 'instructions-help'} placeholder="Draft a comprehensive originating process for unlawful eviction. Claim special and general damages, an injunction and costs. Include all supporting processes normally required." />
                    {errors.instructions ? <span id="instructions-error" className="mt-2 block text-sm font-semibold text-red-700">{errors.instructions}</span> : <span id="instructions-help" className="mt-2 block text-xs leading-5 text-stone-500">The wizard will use your instruction together with the facts and every uploaded document.</span>}
                  </label>
                  {requestError && <div role="alert" className="mt-6 border border-red-200 bg-red-50 p-4 text-sm font-semibold leading-6 text-red-800">{requestError}</div>}
              </div>

              {generatedDraft ? <div id="draft-step-4" hidden={stage !== 4} tabIndex={-1} className="outline-none scroll-mt-24">
                  <div className="flex flex-col gap-5 border-b border-amber-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-800">Generated working draft</p>
                      <h3 className="mt-2 text-xl font-black">{generatedDraft.documentTitle}</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">Review and edit the document below before downloading the Word version.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={copyDraft} className="lawpex-focus-ring inline-flex h-11 items-center gap-2 rounded-lg border border-amber-300 bg-white px-4 text-sm font-bold hover:bg-amber-50">
                        {copied ? <Check className="h-4 w-4 text-green-700" /> : <Copy className="h-4 w-4" />}{copied ? 'Copied' : 'Copy'}
                      </button>
                      <button type="button" onClick={() => downloadDraftDocx(generatedDraft.documentTitle, generatedDraft.draftText)} className="lawpex-focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-amber-300 px-4 text-sm font-black hover:bg-amber-200 active:translate-y-px">
                        <Download className="h-4 w-4" /> Download .docx
                      </button>
                    </div>
                  </div>
                  <textarea value={generatedDraft.draftText} onChange={(event) => setGeneratedDraft((current) => current ? { ...current, draftText: event.target.value } : current)} aria-label="Generated legal draft" className="lawpex-focus-ring mt-7 min-h-[48dvh] w-full resize-y border-0 bg-white px-1 py-2 font-serif text-base leading-8 text-stone-950 outline-none sm:px-6 sm:text-lg" />
                  <div className="mt-6 flex gap-3 border-l-2 border-amber-400 bg-amber-50 px-4 py-4 text-sm leading-6 text-stone-700">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
                    <p>{generatedDraft.notice}</p>
                  </div>
                </div> : <div id="draft-step-4" hidden={stage !== 4} tabIndex={-1} className="outline-none max-w-2xl scroll-mt-24 py-8">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <FileCheck2 className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-xl font-black">Your draft will appear here</h3>
                  <p className="mt-2 text-sm leading-6 text-stone-600">Complete the scenario, optional supporting documents and drafting instruction before generating the court document.</p>
                  <button type="button" onClick={() => selectStage(3)} className="lawpex-focus-ring mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-stone-900 px-5 text-sm font-black text-white hover:bg-stone-800 active:translate-y-px">
                    <WandSparkles className="h-4 w-4" /> Continue drafting
                  </button>
                </div>}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {stage > 1 ? (
                <button type="button" onClick={() => selectStage((stage - 1) as WizardStage)} className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold"><ArrowLeft className="size-4" />Back</button>
              ) : <span />}
              {stage < 3 && (
                <button type="button" onClick={() => selectStage((stage + 1) as WizardStage)} className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg bg-stone-900 px-5 font-semibold text-white">Continue<ArrowRight className="size-4" /></button>
              )}
              {stage === 3 && (
                <button type="button" onClick={generateDraft} disabled={isGenerating} className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#facc15] px-4 font-bold disabled:opacity-60">
                  {isGenerating && <LoaderCircle className="size-4 animate-spin" />}
                  {isGenerating ? 'Preparing draft…' : 'Generate court document'}
                </button>
              )}
              {(stage === 4 || stage === 1) && (form.facts || form.instructions || form.matterTitle || files.length > 0) && (
                <button type="button" onClick={resetWizard} className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold"><RotateCcw className="size-4" />Start again</button>
              )}
            </div>
          </section>
          </div>
          <AgreementDraftPanel active={mode === 'draft' && draftType === 'agreement'} />
        </div>
        {mode !== 'draft' && (
          <AssistantModePanel
            mode={mode}
            boardForm={boardForm}
            setBoardForm={setBoardForm}
            boardOutput={boardOutput}
            boardBusy={boardBusy}
            boardError={boardError}
            onGenerateBoard={generateBoardWork}
            reviewInputRef={reviewInputRef}
            reviewFile={reviewFile}
            setReviewFile={setReviewFile}
            reviewInstructions={reviewInstructions}
            setReviewInstructions={setReviewInstructions}
            reviewOutput={reviewOutput}
            reviewBusy={reviewBusy}
            reviewError={reviewError}
            onReview={reviewDocument}
            researchForm={researchForm}
            setResearchForm={setResearchForm}
            researchOutput={researchOutput}
            researchBusy={researchBusy}
            researchError={researchError}
            onResearch={runResearch}
          />
        )}
      </div>
    </div>
  );
};

const AssistantModePanel: React.FC<AssistantModePanelProps> = ({
  mode,
  boardForm,
  setBoardForm,
  boardOutput,
  boardBusy,
  boardError,
  onGenerateBoard,
  reviewInputRef,
  reviewFile,
  setReviewFile,
  reviewInstructions,
  setReviewInstructions,
  reviewOutput,
  reviewBusy,
  reviewError,
  onReview,
  researchForm,
  setResearchForm,
  researchOutput,
  researchBusy,
  researchError,
  onResearch,
}) => {
  const [copied, setCopied] = useState(false);
  const output = mode === 'board' ? boardOutput : mode === 'revisor' ? reviewOutput : researchOutput;

  const copyOutput = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section id={`assistant-${mode}`} className="grid min-w-0 gap-6">
      <div className="min-w-0">
        {mode === 'board' && (
          <>
            <h2 className="text-xl font-bold">Board document</h2>
            <p className="mt-1 text-sm text-stone-600">Add an agenda or meeting notes to get started.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AssistantInput label="Meeting title" value={boardForm.meetingTitle} onChange={(value) => setBoardForm((current) => ({ ...current, meetingTitle: value }))} placeholder="Quarterly board meeting" />
              <label className="text-sm font-bold text-stone-800">Meeting date<input type="date" value={boardForm.meetingDate} onChange={(event) => setBoardForm((current) => ({ ...current, meetingDate: event.target.value }))} className={FIELD_CLASS} /></label>
              <label className="text-sm font-bold text-stone-800 sm:col-span-2">Output type<select value={boardForm.outputType} onChange={(event) => setBoardForm((current) => ({ ...current, outputType: event.target.value }))} className={FIELD_CLASS}><option>Board minutes</option><option>Board decision report</option><option>Board pack</option><option>Action tracker</option></select></label>
              <label className="text-sm font-bold text-stone-800 sm:col-span-2">Attendees and apologies<textarea value={boardForm.attendees} onChange={(event) => setBoardForm((current) => ({ ...current, attendees: event.target.value }))} rows={2} className={`${FIELD_CLASS} resize-y leading-6`} placeholder="Names, roles, chair, secretary and apologies" /></label>
              <label className="text-sm font-bold text-stone-800 sm:col-span-2">Agenda<textarea value={boardForm.agenda} onChange={(event) => setBoardForm((current) => ({ ...current, agenda: event.target.value }))} rows={2} className={`${FIELD_CLASS} resize-y leading-6`} placeholder="Agenda items and papers considered" /></label>
              <label className="text-sm font-bold text-stone-800 sm:col-span-2">Meeting notes and decisions<textarea value={boardForm.meetingNotes} onChange={(event) => setBoardForm((current) => ({ ...current, meetingNotes: event.target.value }))} rows={4} className={`${FIELD_CLASS} resize-y leading-6`} placeholder="Record the discussion, decisions, resolutions, action owners, deadlines, conflicts and matters arising." /></label>
            </div>
            {boardError && <AssistantError message={boardError} />}
            <AssistantAction onClick={onGenerateBoard} busy={boardBusy} label="Generate board document" icon={BarChart3} />
          </>
        )}

        {mode === 'revisor' && (
          <>
            <h2 className="text-xl font-bold">Document review</h2>
            <input ref={reviewInputRef} type="file" accept=".pdf,.docx,.txt,.md" className="sr-only" onChange={(event) => setReviewFile(event.target.files?.[0] ?? null)} />
            <button type="button" onClick={() => reviewInputRef.current?.click()} className="lawpex-focus-ring mt-4 flex w-full items-center gap-3 rounded-lg bg-stone-100 p-4 text-left hover:border-amber-500">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-stone-900 text-amber-300"><Upload className="h-5 w-5" /></span>
              <span className="min-w-0 break-words"><span className="block text-sm font-black">{reviewFile ? reviewFile.name : 'Choose a document to review'}</span><span className="mt-1 block text-xs leading-5 text-stone-500">PDF, DOCX, TXT or MD. The file is processed for this request.</span></span>
            </button>
            <label className="mt-6 block text-sm font-bold text-stone-800">Review instruction <span className="text-red-700">*</span><textarea value={reviewInstructions} onChange={(event) => setReviewInstructions(event.target.value)} rows={5} className={`${FIELD_CLASS} resize-y leading-6`} placeholder="Check this agreement for missing commercial terms, inconsistent party names, termination risks and provisions that require counsel confirmation." /></label>
            {reviewError && <AssistantError message={reviewError} />}
            <AssistantAction onClick={onReview} busy={reviewBusy} label="Generate review" icon={FileSearch} />
          </>
        )}

        {mode === 'researcher' && (
          <>
            <h2 className="text-xl font-bold">Research brief</h2>
            <label className="mt-4 block text-sm font-bold text-stone-800">Research question <span className="text-red-700">*</span><textarea value={researchForm.question} onChange={(event) => setResearchForm((current) => ({ ...current, question: event.target.value }))} rows={4} className={`${FIELD_CLASS} resize-y leading-6`} placeholder="Can a claimant amend an originating process after pleadings have closed, and what prejudice must be addressed?" /></label>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold text-stone-800">Jurisdiction<input value={researchForm.jurisdiction} onChange={(event) => setResearchForm((current) => ({ ...current, jurisdiction: event.target.value }))} className={FIELD_CLASS} placeholder="Nigeria, Lagos State, Federal High Court" /></label>
              <label className="text-sm font-bold text-stone-800">Research focus<select value={researchForm.focus} onChange={(event) => setResearchForm((current) => ({ ...current, focus: event.target.value }))} className={FIELD_CLASS}><option>Authorities and procedure</option><option>Statutory framework</option><option>Case law and ratio</option><option>Litigation strategy and risks</option></select></label>
            </div>
            {researchError && <AssistantError message={researchError} />}
            <AssistantAction onClick={onResearch} busy={researchBusy} label="Research question" icon={Search} />
          </>
        )}
      </div>

      {output && (
        <section aria-label="Result" className="min-w-0 rounded-xl bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold">{mode === 'board' ? 'Generated board document' : mode === 'revisor' ? 'Review findings' : 'Research results'}</h3>
            <button type="button" onClick={copyOutput} className="lawpex-focus-ring inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-stone-100"><Copy className="size-4" />{copied ? 'Copied' : 'Copy'}</button>
          </div>
          <textarea value={output} readOnly aria-label="Assistant output" className="lawpex-focus-ring mt-3 min-h-[42dvh] w-full resize-y rounded-lg font-serif text-base leading-7" />
          <p className="mt-3 text-sm text-stone-600">Verify facts, authorities and conclusions before relying on this output.</p>
        </section>
      )}
    </section>
  );
};

const AssistantInput: React.FC<{ label: string; value: string; onChange: (value: string) => void; placeholder: string }> = ({ label, value, onChange, placeholder }) => (
  <label className="text-sm font-bold text-stone-800">{label}<input value={value} onChange={(event) => onChange(event.target.value)} className={FIELD_CLASS} placeholder={placeholder} /></label>
);

const AssistantAction: React.FC<{ onClick: () => void; busy: boolean; label: string; icon: React.ElementType }> = ({ onClick, busy, label, icon: Icon }) => (
  <button type="button" onClick={onClick} disabled={busy} className="lawpex-focus-ring mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-amber-300 px-5 text-sm font-black text-stone-950 hover:bg-amber-200 disabled:cursor-wait disabled:opacity-70"><Icon className={`h-4 w-4 ${busy ? 'animate-pulse' : ''}`} /> {busy ? 'Working...' : label}</button>
);

const AssistantError: React.FC<{ message: string }> = ({ message }) => <div role="alert" className="mt-5 border border-red-200 bg-red-50 p-4 text-sm font-semibold leading-6 text-red-800">{message}</div>;
