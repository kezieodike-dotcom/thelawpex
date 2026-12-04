import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Bell, Bookmark, BookOpen, ChevronRight, Download, FilePenLine,
  FileText, FolderOpen, GraduationCap, House, LayoutGrid, Search, Users, Wallet,
} from 'lucide-react';
import { LegalDraft, SubscriptionTier, UserRole } from '../types';
import { NOTIFICATIONS, SUBSCRIPTION_USAGE, USER_ROLE_OPTIONS } from '../data/platform';
import './dashboard.css';

interface DashboardViewProps {
  displayName: string;
  userRole: UserRole;
  subscription: SubscriptionTier;
  barNumber: string;
  onOpenSearch: (query?: string) => void;
  onCustomizeDraft: (draft: LegalDraft) => void;
}

const savedCases = [
  { id: 'case-007', title: 'Tunde Adava & Anor v. The State', citation: '(2002) LDLR-357 (C.A)', savedAt: '2026-07-22' },
  { id: 'case-006', title: 'Adeoye Adekunle v. The State', citation: '(2018) LDLR-1200 (C.A)', savedAt: '2026-07-20' },
  { id: 'case-004', title: 'Adekunle v. State', citation: '(2006) LDLR-67 (S.C)', savedAt: '2026-07-18' },
];

const savedDrafts = [
  { id: 'draft-001', title: 'Motion on Notice for Interlocutory Injunction', suitNo: 'SUIT NO: LD/10425/2026', court: 'High Court of Lagos State', updatedAt: '2 hours ago' },
  { id: 'draft-003', title: 'Notice of Appeal (Court of Appeal)', suitNo: 'APPEAL NO: CA/L/410/2026', court: 'Court of Appeal, Lagos Division', updatedAt: 'Yesterday' },
];

const recentSearches = [
  { query: 'locus standi in constitutional actions', scope: 'Case law + principles', time: 'Today, 09:12' },
  { query: 'Order 25 summary judgment Federal High Court', scope: 'Court rules', time: 'Yesterday, 16:44' },
  { query: 'leave to appeal out of time trinity prayers', scope: 'Appeals Centre', time: '22 July 2026' },
];

const draftSessions = [
  { query: 'Draft a Motion on Notice for injunction under Lagos High Court Rules 2019', timestamp: 'Today at 09:15', tokensUsed: 420, status: 'Exportable' },
  { query: 'Compare Madukolu v. Nkemdilim and Salu v. Egeibon on jurisdiction', timestamp: '22 July 2026', tokensUsed: 318, status: 'Saved' },
  { query: 'Generate cross-examination questions for police IPO', timestamp: '18 July 2026', tokensUsed: 280, status: 'Needs verification' },
];

const downloads = [
  { title: 'Written address on preliminary objection', type: 'Word', date: 'Today', matter: 'Prime Lands Realty Ltd' },
  { title: 'Section 84 Evidence Act extract', type: 'PDF', date: 'Yesterday', matter: 'Commercial debt recovery' },
  { title: 'Notice of Appeal draft', type: 'Word', date: '19 July 2026', matter: 'Jurisdiction appeal' },
];

const certificates = [
  { title: 'Civil Litigation & Rules of Court', status: '74% complete', issued: 'Pending assessment' },
  { title: 'AI-Assisted Legal Research', status: 'Completed', issued: 'Certificate ready' },
];

const sections = [
  { id: 'overview', label: 'Overview', icon: House },
  { id: 'bookmarks', label: 'Saved cases', icon: Bookmark },
  { id: 'drafts', label: 'Saved drafts', icon: FileText },
  { id: 'more', label: 'More', icon: LayoutGrid },
  { id: 'searches', label: 'Recent searches', icon: Search },
  { id: 'ai', label: 'Wizard drafts', icon: FilePenLine },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'subscription', label: 'Account & plan', icon: Wallet },
  { id: 'certificates', label: 'Certificates', icon: GraduationCap },
  { id: 'team', label: 'Team folder', icon: Users },
] as const;

type Section = typeof sections[number]['id'];

function Entry({ title, meta, onClick, to }: { title: string; meta: string; onClick?: () => void; to?: string }) {
  const content = <>
    <span><strong>{title}</strong><small>{meta}</small></span>
    {(to || onClick) && <ChevronRight size={17} aria-hidden="true" />}
  </>;
  if (to) return <Link to={to} className="desk-entry lawpex-focus-ring">{content}</Link>;
  if (onClick) return <button type="button" className="desk-entry lawpex-focus-ring" onClick={onClick}>{content}</button>;
  return <div className="desk-entry">{content}</div>;
}

function sectionUrl(id: Section) {
  return id === 'overview' ? '/dashboard' : `/dashboard?view=${id}`;
}

export function DashboardView({ displayName, userRole, subscription, barNumber, onOpenSearch, onCustomizeDraft }: DashboardViewProps) {
  const [params] = useSearchParams();
  const active = sections.find(item => item.id === params.get('view')) ?? sections[0];
  const [draftError, setDraftError] = useState('');
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [active.id]);
  const now = new Date();
  const hour = now.getHours();
  const salutation = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const addressee = displayName || (userRole === 'lawyer' ? 'Counsel' : '');
  const greeting = addressee ? `${salutation}, ${addressee}` : salutation;
  const roleLabel = USER_ROLE_OPTIONS.find(item => item.id === userRole)?.label;
  const usage = SUBSCRIPTION_USAGE[subscription];

  async function openDraft(id: string) {
    setDraftError('');
    try {
      const { LEGAL_DRAFTS_DATA } = await import('../data/legalData');
      const draft = LEGAL_DRAFTS_DATA.find(item => item.id === id);
      if (draft) onCustomizeDraft(draft);
      else setDraftError('This draft is unavailable.');
    } catch {
      setDraftError('The draft could not load. Please try again.');
    }
  }

  const caseRows = savedCases.map(item => <Entry key={item.id} title={item.title}
    meta={`${item.citation} · Saved ${item.savedAt}`} to={`/case-law/case/${item.id}`} />);
  const draftRows = savedDrafts.map(item => <Entry key={item.id} title={item.title}
    meta={`${item.court} · ${item.suitNo} · ${item.updatedAt}`} onClick={() => openDraft(item.id)} />);
  const searchRows = recentSearches.map(item => <Entry key={item.query} title={item.query}
    meta={`${item.scope} · ${item.time}`} onClick={() => onOpenSearch(item.query)} />);

  return (
    <div className="desk">
      <div className="desk-layout">
        <nav className="desk-sidebar" aria-label="Dashboard sections">
          <h2>Workspace</h2>
          {sections.filter(item => item.id !== 'more').map(({ id, label, icon: Icon }) => (
            <Link key={id} to={sectionUrl(id)} aria-current={active.id === id ? 'page' : undefined} className="lawpex-focus-ring">
              <Icon size={18} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
        <div className="desk-body" key={active.id}>
          {active.id === 'overview' ? <>
            <header className="desk-welcome">
              <div>
                <p>{now.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <h1>{greeting}</h1>
                <button type="button" className="desk-primary lawpex-focus-ring" onClick={() => onOpenSearch()}><Search size={17} />Search the library</button>
              </div>
              <img src="/illustrations/workspace-desk.svg" width="232" height="150" alt="" />
            </header>

            <section aria-labelledby="desk-library">
              <h2 id="desk-library">Your library</h2>
              <div className="desk-collections">
                {[{ id: 'bookmarks', label: 'Saved cases', count: savedCases.length, art: 'case-reports' },
                  { id: 'drafts', label: 'Saved drafts', count: savedDrafts.length, art: 'draft' }].map(item => (
                  <Link key={item.id} to={`/dashboard?view=${item.id}`} className="desk-collection lawpex-focus-ring">
                    <img src={`/illustrations/${item.art}.svg`} width="60" height="48" alt="" />
                    <strong>{item.count}</strong><span>{item.label} <ArrowRight size={15} /></span>
                  </Link>
                ))}
              </div>
            </section>

            <div className="desk-columns">
              <section><h2>Continue drafting</h2>{draftRows}
                <Link className="desk-text-link lawpex-focus-ring" to="/ai-assistant" aria-label="Launch Ai Draft Wizard"><FilePenLine size={16} /> Start a new draft</Link>
              </section>
              <section><h2>Recent searches</h2>{searchRows}</section>
            </div>
          </> : <>
            <header className="desk-section-head">
              <Link to="/dashboard" className="lawpex-focus-ring">Workspace</Link>
              <h1>{active.label}</h1>
            </header>
            {active.id === 'more' && <div>{sections.slice(4).map(({ id, label, icon: Icon }) => (
              <Link className="desk-menu-row lawpex-focus-ring" key={id} to={sectionUrl(id)}><Icon size={19} />{label}<ChevronRight size={17} /></Link>
            ))}</div>}
            {active.id === 'bookmarks' && <>{caseRows}<Link to="/case-law" className="desk-text-link lawpex-focus-ring"><BookOpen size={16} />Browse case law</Link></>}
            {active.id === 'drafts' && <>{draftRows}<Link to="/drafts" className="desk-text-link lawpex-focus-ring"><FolderOpen size={16} />Open draft library</Link></>}
            {active.id === 'searches' && searchRows}
            {active.id === 'ai' && draftSessions.map(item => <Entry key={item.query} title={item.query} meta={`${item.timestamp} · ${item.tokensUsed} tokens · ${item.status}`} to={`/ai-assistant?prompt=${encodeURIComponent(item.query)}`} />)}
            {active.id === 'downloads' && downloads.map(item => <Entry key={item.title} title={item.title} meta={`${item.type} · ${item.matter} · ${item.date}`} />)}
            {active.id === 'notifications' && NOTIFICATIONS.map(item => <Entry key={item.title} title={item.title} meta={`${item.type} · ${item.cadence} · ${item.channel}. ${item.detail}`} />)}
            {active.id === 'certificates' && certificates.map(item => <Entry key={item.title} title={item.title} meta={`${item.status} · ${item.issued}`} to="/learning" />)}
            {active.id === 'subscription' && <>
              <dl className="desk-facts">
                {displayName && <div><dt>Name</dt><dd>{displayName}</dd></div>}
                <div><dt>Account type</dt><dd>{roleLabel}</dd></div>
                {userRole === 'lawyer' && barNumber && <div><dt>Bar number</dt><dd>{barNumber}</dd></div>}
                <div><dt>Plan</dt><dd className="capitalize">{subscription}</dd></div>
                {Object.entries(usage).map(([label, value]) => <div key={label}><dt className="capitalize">{label === 'ai' ? 'AI' : label}</dt><dd>{value}</dd></div>)}
              </dl>
              <Link to="/pricing" className="desk-text-link lawpex-focus-ring">Manage plan <ArrowRight size={16} /></Link>
            </>}
            {active.id === 'team' && <>
              <dl className="desk-facts"><div><dt>Shared folders</dt><dd>8</dd></div><div><dt>Assigned seats</dt><dd>7 / 10</dd></div><div><dt>Internal notes</dt><dd>42</dd></div></dl>
              <Link to="/pricing" className="desk-text-link lawpex-focus-ring">Manage team capacity <ArrowRight size={16} /></Link>
            </>}
          </>}
          {draftError && <p role="alert">{draftError}</p>}
        </div>
      </div>
      <nav className="desk-bottom" aria-label="Workspace navigation">
        {sections.slice(0, 4).map(({ id, label, icon: Icon }) => (
          <Link key={id} to={sectionUrl(id)} aria-current={(id === active.id || (id === 'more' && sections.slice(4).some(item => item.id === active.id))) ? 'location' : undefined} className="lawpex-focus-ring">
            <Icon size={20} aria-hidden="true" />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
