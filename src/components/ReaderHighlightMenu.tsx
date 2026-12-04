import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, NotebookPen, Trash2 } from 'lucide-react';
import { highlightColors, selectedPassage, selectWordAt, type HighlightColor, type SavedPassage } from './readerPassages';

interface Props {
  reader: React.RefObject<HTMLElement | null>;
  toolbar: React.RefObject<HTMLDivElement | null>;
  passages: SavedPassage[];
  save: (update: (current: SavedPassage[]) => SavedPassage[]) => boolean;
  openNote: (id: string) => void;
}

type Target = { passage: Pick<SavedPassage, 'quote' | 'ranges'>; id?: string; anchor: Range | HTMLElement };

export function ReaderHighlightMenu({ reader, toolbar, passages, save, openNote }: Props) {
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState('');
  const menu = useRef<HTMLDivElement>(null);
  const saved = target && passages.find(p => target.id ? p.id === target.id :
    p.ranges.length === target.passage.ranges.length && p.ranges.every((r, i) => {
      const other = target.passage.ranges[i];
      return r.page === other.page && r.line === other.line && r.from === other.from && r.to === other.to;
    }));

  useEffect(() => {
    const root = reader.current;
    if (!root) return;
    let frame = 0;
    const syncSelection = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (menu.current?.contains(document.activeElement)) return;
        const selection = window.getSelection();
        if (!selection?.rangeCount || selection.isCollapsed) {
          setTarget(current => current?.id ? current : null);
          return;
        }
        const passage = selectedPassage(root);
        if (passage) {
          setTarget({ passage, anchor: selection.getRangeAt(0).cloneRange() });
          setError('');
        }
      });
    };
    const dismissOutside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setTarget(null);
    };
    const edit = (event: MouseEvent | KeyboardEvent) => {
      const element = event.target instanceof Element && event.target.closest<HTMLElement>('mark[data-reader-saved]');
      if (!element || !window.getSelection()?.isCollapsed) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
      }
      const passage = passages.find(p => p.id === element.dataset.readerSaved);
      if (passage) {
        setTarget({ id: passage.id, passage, anchor: element });
        setError('');
        if (event instanceof KeyboardEvent) requestAnimationFrame(() => menu.current?.querySelector('button')?.focus({ preventScroll: true }));
      }
    };
    let press: { line: Element; time: number; x: number; y: number } | null = null;
    const cancelPress = () => { press = null; };
    const startPress = (event: TouchEvent) => {
      const line = event.target instanceof Element && event.target.closest('[data-reader-line]');
      if (!line || event.touches.length !== 1) return cancelPress();
      const { clientX: x, clientY: y } = event.touches[0];
      press = { line, x, y, time: performance.now() };
    };
    const movePress = (event: TouchEvent) => {
      const finger = event.touches[0];
      if (press && (event.touches.length !== 1 || Math.hypot(finger.clientX - press.x, finger.clientY - press.y) > 8)) cancelPress();
    };
    const endPress = (event: TouchEvent) => {
      if (press && !event.touches.length && performance.now() - press.time >= 500 && window.getSelection()?.isCollapsed) {
        if (selectWordAt(press.line, press.x, press.y)) {
          if (event.cancelable) event.preventDefault();
          syncSelection();
        }
      }
      cancelPress();
    };
    root.addEventListener('touchstart', startPress, { passive: true });
    root.addEventListener('touchmove', movePress, { passive: true });
    root.addEventListener('touchend', endPress, { passive: false });
    root.addEventListener('touchcancel', cancelPress);
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTarget(null);
    };
    document.addEventListener('selectionchange', syncSelection);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', escape);
    root.addEventListener('click', edit);
    root.addEventListener('keydown', edit);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', syncSelection);
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', escape);
      root.removeEventListener('touchstart', startPress);
      root.removeEventListener('touchmove', movePress);
      root.removeEventListener('touchend', endPress);
      root.removeEventListener('touchcancel', cancelPress);
      root.removeEventListener('click', edit);
      root.removeEventListener('keydown', edit);
    };
  }, [reader, passages]);

  useLayoutEffect(() => {
    const el = menu.current;
    if (!target || !el) return;
    let frame = 0;
    const viewport = window.visualViewport;
    const place = () => {
      const bounds = target.anchor.getBoundingClientRect();
      const left = viewport?.offsetLeft ?? 0;
      const top = viewport?.offsetTop ?? 0;
      const width = viewport?.width ?? window.innerWidth;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const ceiling = Math.max(top, toolbar.current?.getBoundingClientRect().bottom ?? top);
      const gap = 8;
      const fits = bounds.bottom > ceiling && bounds.top < bottom && bounds.height > 0;
      el.style.visibility = fits ? 'visible' : 'hidden';
      if (!fits) return;
      const x = Math.max(left + gap, Math.min(bounds.left + bounds.width / 2 - el.offsetWidth / 2, left + width - el.offsetWidth - gap));
      const above = bounds.top - el.offsetHeight - gap;
      const y = above >= ceiling ? above : Math.min(bounds.bottom + gap, bottom - el.offsetHeight - gap);
      el.style.left = x + 'px';
      el.style.top = Math.max(ceiling, y) + 'px';
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); };
    place();
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    viewport?.addEventListener('resize', schedule);
    viewport?.addEventListener('scroll', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      viewport?.removeEventListener('resize', schedule);
      viewport?.removeEventListener('scroll', schedule);
    };
  }, [target, error, toolbar]);

  if (!target) return null;
  function finish(update: (current: SavedPassage[]) => SavedPassage[]) {
    if (!save(update)) {
      setError('Could not save this change on this device.');
      return false;
    }
    setTarget(null);
    window.getSelection()?.removeAllRanges();
    return true;
  }
  function apply(color: HighlightColor, note = false) {
    if (!target) return;
    const passage: SavedPassage = saved ? { ...saved, color } :
      { ...target.passage, id: crypto.randomUUID(), color, note: '' };
    const changed = finish(current => saved
      ? current.map(p => p.id === saved.id ? { ...p, color } : p)
      : [...current, passage]);
    if (changed && note) openNote(passage.id);
  }
  return createPortal(<div ref={menu} role="group" aria-label="Passage highlighting" className="reader-highlight-menu"
    onPointerDown={event => event.preventDefault()}>
    {highlightColors.map(color => <button key={color} type="button" aria-label={`Highlight in ${color}`}
      title={`Highlight in ${color}`} aria-pressed={Boolean(saved && (saved.color ?? 'yellow') === color)} onClick={() => apply(color)}>
      <span className="reader-swatch" data-color={color}>{saved && (saved.color ?? 'yellow') === color && <Check size={14} />}</span>
    </button>)}
    <button type="button" title="Edit note" aria-label="Edit note" onClick={() => apply(saved?.color ?? 'yellow', true)}><NotebookPen size={18} /></button>
    {saved && <button type="button" title="Remove highlight" aria-label="Remove highlight" onClick={() => finish(current => current.filter(p => p.id !== saved.id))}><Trash2 size={17} /></button>}
    {error && <small role="alert">{error}</small>}
  </div>, document.body);
}
