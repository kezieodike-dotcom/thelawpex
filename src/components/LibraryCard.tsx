import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export function CardIllustration({ name, className }: { name: string; className: string }) {
  return <img src={`/illustrations/${name}.svg`} alt="" width="120" height="96"
    loading="lazy" decoding="async" className={`pointer-events-none object-contain ${className}`} />;
}

interface LibraryCardProps {
  to: string;
  title: string;
  description: string;
  count: string;
  illustration: string;
  tone: string;
}

export function LibraryCard({ to, title, description, count, illustration, tone }: LibraryCardProps) {
  return (
    <Link to={to} data-lawpex-reveal className={`lawpex-focus-ring group flex h-full flex-col gap-3 rounded-2xl p-5 text-[#173e39] sm:p-6 ${tone}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="max-w-[20ch] font-serif text-[1.4rem] font-bold leading-tight tracking-tight sm:text-[1.65rem]">{title}</h2>
        <CardIllustration name={illustration} className="lawpex-no-reveal w-[5.5rem] shrink-0 sm:w-28" />
      </div>
      <p className="max-w-prose text-sm leading-relaxed text-[#46554e]">{description}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="font-semibold text-sm">{count}</span>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/70 group-hover:bg-white">
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </span>
      </div>
    </Link>
  );
}
