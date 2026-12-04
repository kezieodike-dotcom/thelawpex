import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin } from 'lucide-react';
import { LogoMark } from './LogoMark';
import { pathForTab } from '../routes';
import { adminSiteUrl } from '../lib/adminLocation';

const GROUPS = [
  { title: 'Research', links: [
    { id: 'case-law', label: 'Case law' },
    { id: 'court-rules', label: 'Court rules' },
    { id: 'laws', label: 'Nigerian laws' },
    { id: 'articles', label: 'Legal articles' },
  ] },
  { title: 'Drafting', links: [
    { id: 'ai-assistant', label: 'Draft wizard' },
    { id: 'areas-of-law', label: 'Forms and precedents' },
    { id: 'drafts', label: 'Legal drafts' },
    { id: 'affidavits', label: 'Affidavits' },
  ] },
  { title: 'Practice', links: [
    { id: 'appeals', label: 'Appeals' },
    { id: 'practicals', label: 'Courtroom procedures' },
    { id: 'learn-litigation-ai', label: 'Litigation with AI' },
    { id: 'learning', label: 'Learning centre' },
    { id: 'compliance', label: 'Compliance' },
  ] },
  { title: 'Platform', links: [
    { id: 'about', label: 'About LAWPEX' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'admin', label: 'Admin portal' },
  ] },
];

export const Footer: React.FC = () => (
  <footer className="rounded-t-[1.75rem] sm:rounded-t-[2.5rem] bg-[#102642] text-[#fffdf6]">
    <div className="mx-auto max-w-7xl px-5 pt-7 pb-5 sm:px-8 sm:py-10">
      <div className="grid grid-cols-2 gap-x-5 gap-y-5 md:grid-cols-4">
        {GROUPS.map(group => (
          <nav key={group.title} aria-label={group.title}>
            <h3 className="mb-1 text-sm font-bold text-[#facc15]">{group.title}</h3>
            <ul className="text-sm">
              {group.links.map(link => (
                <li key={link.id} className="py-0.5">
                  {link.id === 'admin'
                    ? <a className="lawpex-focus-ring rounded-sm py-1 hover:underline" href={adminSiteUrl()}>{link.label}</a>
                    : <Link className="lawpex-focus-ring rounded-sm py-1 hover:underline" to={pathForTab(link.id)}>{link.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/25 pt-5">
        <Link to="/" aria-label="LAWPEX home" className="lawpex-focus-ring inline-flex items-center gap-2.5 rounded-lg text-[#facc15]">
          <LogoMark alt="" className="size-11 rounded-lg sm:size-14" />
          <span className="text-[clamp(2.5rem,7vw,4.25rem)] font-bold leading-none tracking-tight">LAWPEX</span>
        </Link>
        <address className="text-sm not-italic text-stone-200">
          Port Harcourt, Lagos, FCT<br />
          <a className="lawpex-focus-ring rounded-sm underline underline-offset-4" href="mailto:support@lawpex.ng">support@lawpex.ng</a>
        </address>
      </div>
      <ul aria-label="Social media preview" className="mt-4 flex items-center gap-4 text-stone-200">
        {[
          { name: 'LinkedIn', Icon: Linkedin },
          { name: 'Instagram', Icon: Instagram },
          { name: 'Facebook', Icon: Facebook },
        ].map(({ name, Icon }) => (
          <li key={name}>
            <Icon aria-hidden="true" className="size-5" />
            <span className="sr-only">{name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 pr-14 text-[0.8rem] text-stone-300">© 2026 LAWPEX Legal AI Technologies. Developed by MVPXLAB.</p>
    </div>
  </footer>
);
