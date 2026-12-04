import type { ReactNode } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import './study-directory.css';

interface SearchProps {
  query: string;
  onSearch: (value: string) => void;
  searchLabel: string;
  filter: string;
  filterLabel: string;
  onFilter: (value: string) => void;
  options: { value: string; label: string }[];
  resultCount: string;
}

export function StudySearch({ query, onSearch, searchLabel, filter, filterLabel, onFilter, options, resultCount }: SearchProps) {
  return (
    <div className="study-toolbar" role="search" aria-label={searchLabel}>
      <label className="study-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" aria-label={searchLabel} placeholder={searchLabel}
          value={query} onChange={event => onSearch(event.target.value)} />
      </label>
      <select className="study-filter lawpex-focus-ring" aria-label={filterLabel}
        value={filter} onChange={event => onFilter(event.target.value)}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <span role="status" className="study-count">{resultCount}</span>
    </div>
  );
}

export function StudyResult({ to, title, category, description, meta }: {
  to: string; title: string; category: string; description: string; meta: string;
}) {
  return (
    <Link className="study-result lawpex-focus-ring" to={to}>
      <span className="study-meta">{category}</span>
      <h2>{title}</h2>
      <p>{description}</p>
      <small>{meta}</small>
      <ArrowRight aria-hidden="true" size={18} />
    </Link>
  );
}

export function StudySection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="study-section"><h2>{title}</h2>{children}</section>;
}
