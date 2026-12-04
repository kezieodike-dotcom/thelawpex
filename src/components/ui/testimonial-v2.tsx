import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';

interface Testimonial {
  text: string;
  initials: string;
  name: string;
  role: string;
}

const testimonials: Testimonial[] = [
  {
    text: 'LAWPEX turns raw legal research into a usable brief structure. Facts, issues, ratio and authorities are already separated before my juniors begin drafting.',
    initials: 'CO',
    name: 'Chinonso Okafor',
    role: 'Legal Practitioner, Lagos',
  },
  {
    text: 'The Court of Appeal and Supreme Court reports are easier to scan. I can move from the principle to the whole judgment without losing the thread of the case.',
    initials: 'AM',
    name: 'Adaeze Mba',
    role: 'Appellate Counsel',
  },
  {
    text: 'The Word-ready exports save our chambers time. We use the case notes and affidavit templates as a reliable first draft, then settle them for filing.',
    initials: 'AE',
    name: 'Amaka Eze',
    role: 'Managing Partner, Eze & Associates',
  },
  {
    text: 'For courtroom preparation, the practicals are the strongest part. They remind counsel what to say, when to rise, and what rule supports each step.',
    initials: 'NU',
    name: 'Nnamdi Udo',
    role: 'Trial Lawyer, Port Harcourt',
  },
  {
    text: 'I like that the AI assistant is guarded. It helps with structure and authorities but keeps telling users to verify every citation before relying on it.',
    initials: 'HM',
    name: 'Hon. Justice A. B. Mustapha',
    role: 'High Court Judge',
  },
  {
    text: 'The areas-of-law workflow feels close to how litigation happens in practice: demand letter, originating process, response, objection, laws and authorities.',
    initials: 'FB',
    name: 'Fatima Bello',
    role: 'Head of Litigation',
  },
  {
    text: 'Our interns learn faster with LAWPEX because they can see the anatomy of a Nigerian court process instead of copying forms blindly.',
    initials: 'OO',
    name: 'Oghenetega Omoregie',
    role: 'Principal Partner, Benin City',
  },
  {
    text: 'The Nigerian laws and court rules sections reduce context switching. I can check the rule, open a draft and compare authorities in the same workspace.',
    initials: 'TS',
    name: 'Tari Sani',
    role: 'Corporate Litigation Associate',
  },
  {
    text: 'It feels purpose-built for Nigerian practice. The citation format, court hierarchy and practical notes are the details that make it useful every day.',
    initials: 'IE',
    name: 'Ifeoma Ekwueme',
    role: 'Legal Research Lead',
  },
];

const READING_TIME_MS = 9000;
const controlStyle = 'lawpex-focus-ring grid size-11 place-items-center rounded-full text-amber-300 hover:bg-white/10';

export const TestimonialsSection: React.FC = () => {
  const section = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let inView = false;
    const updateVisibility = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      updateVisibility();
    }, { threshold: 0.5 });
    if (section.current) observer.observe(section.current);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => { if (media.matches) setPaused(true); };
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (paused || hovered || !visible) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % testimonials.length), READING_TIME_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, hovered, visible]);

  return (
    <section ref={section} aria-labelledby="testimonials-heading" aria-roledescription="carousel"
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={event => { if (event.target.matches(':focus-visible')) setPaused(true); }}
      className="bg-[#181411] py-8 text-white sm:py-12">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:flex lg:items-start lg:gap-16 lg:px-12">
        <div className="flex items-center justify-between gap-2 lg:w-1/3 lg:flex-col lg:items-start">
          <h2 id="testimonials-heading" className="text-xl font-bold tracking-tight sm:text-2xl">What our users say</h2>
          <div className="flex shrink-0 items-center">
            <button type="button" className={controlStyle} aria-label={paused ? 'Play testimonials' : 'Pause testimonials'} onClick={() => setPaused(value => !value)}>
              {paused ? <Play aria-hidden="true" size={17} /> : <Pause aria-hidden="true" size={17} />}
            </button>
            <button type="button" aria-label="Previous testimonial" className={controlStyle}
              onClick={() => setIndex(i => (i + testimonials.length - 1) % testimonials.length)}><ArrowLeft aria-hidden="true" size={19} /></button>
            <button type="button" aria-label="Next testimonial" className={controlStyle}
              onClick={() => setIndex(i => (i + 1) % testimonials.length)}><ArrowRight aria-hidden="true" size={19} /></button>
          </div>
        </div>
        <div className="mt-4 grid min-w-0 max-w-[64ch] flex-1 lg:mt-0" aria-live={paused || hovered ? 'polite' : 'off'}>
          {testimonials.map((quote, i) => (
            <figure key={quote.name} aria-hidden={i !== index}
              className={`col-start-1 row-start-1 flex flex-col justify-between gap-5 motion-safe:transition-opacity motion-safe:duration-300 ${i === index ? 'opacity-100' : 'pointer-events-none select-none opacity-0'}`}>
              <blockquote className="font-serif text-[1.2rem] leading-[1.42] text-[#fffdf6] sm:text-[1.5rem]">“{quote.text}”</blockquote>
              <figcaption className="flex items-center gap-2.5">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[#facc15] text-[0.75rem] font-bold text-[#181411]">{quote.initials}</span>
                <span className="leading-tight"><strong className="block text-[0.88rem]">{quote.name}</strong><span className="text-[0.8rem] text-stone-300">{quote.role}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
};
