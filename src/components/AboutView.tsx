import { ModuleHeader } from './ModuleHeader';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutView() {
  return (
    <article className="bg-[#f9f8f2] text-[#193c33]">
      <ModuleHeader title="About LAWPEX" />
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-16">
        <div className="grid items-center gap-7 md:grid-cols-2 lg:gap-12">
          <p className="max-w-prose text-lg">LAWPEX is a research and drafting workspace for Nigerian litigation. It brings the judgment, the applicable court rule and the document you are preparing into the same library.</p>
          <img src="/media/about-chambers.webp" alt="Two lawyers reviewing an open case report in chambers" width="1200" height="800" className="aspect-[3/2] w-full rounded-2xl object-cover" />
        </div>
        <section className="mt-10 max-w-3xl">
          <h2 className="font-serif text-3xl">From authority to argument</h2>
          <p className="mt-3 leading-relaxed">Start with a party name, citation or issue. Each structured case report brings together the facts, legal principles and ratio decidendi. Use the statutes and court rules libraries to check the framework for your matter.</p>
          <p className="mt-3 leading-relaxed">When you are ready to draft, browse forms by practice area or open the draft wizard with your facts and instructions. You can review the text and export it to Word.</p>
          <Link to="/case-law" className="lawpex-focus-ring mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#f7c915] px-5 font-semibold">Explore case law <ArrowRight size={16} /></Link>
        </section>
        <section className="mt-9">
          <h2 className="font-serif text-2xl">Contact our team</h2>
          <a href="mailto:support@lawpex.ng" className="lawpex-focus-ring inline-flex min-h-11 items-center underline underline-offset-4">support@lawpex.ng</a>
        </section>
      </div>
    </article>
  );
}
