import React from 'react';

export interface PassageRange { page: number; line: number; from: number; to: number }
export const highlightColors = ['yellow', 'green', 'blue', 'pink'] as const;
export type HighlightColor = typeof highlightColors[number];
export interface SavedPassage { color?: HighlightColor; id: string; quote: string; ranges: PassageRange[]; note: string }
export interface PageIndex { text: string; starts: number[]; lengths: number[] }

export function indexPage(text: string): PageIndex {
  const starts: number[] = [];
  const lengths: number[] = [];
  let joined = '';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line && joined) joined += ' ';
    lengths.push(line.length);
    starts.push(joined.length);
    joined += line;
  }
  return { text: joined, starts, lengths };
}

/** Used after a stationary touch when the browser hasn't selected a word itself. */
export function selectWordAt(line: Element, x: number, y: number) {
  const doc = line.ownerDocument;
  const caret = doc.caretRangeFromPoint?.(x, y);
  const position = caret ? null : doc.caretPositionFromPoint?.(x, y);
  const node = caret?.startContainer ?? position?.offsetNode;
  const offset = caret?.startOffset ?? position?.offset;
  if (!(node instanceof Text) || offset === undefined || !line.contains(node)) return false;
  for (const word of node.data.matchAll(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)) {
    const end = word.index + word[0].length;
    if (offset < word.index || offset > end) continue;
    const selection = doc.getSelection();
    if (!selection) return false;
    selection.setBaseAndExtent(node, word.index, node, end);
    return true;
  }
  return false;
}

export function selectedPassage(root: HTMLElement): Omit<SavedPassage, 'id' | 'note'> | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
  const ranges: PassageRange[] = [];
  const fragments: string[] = [];
  const parent = range.commonAncestorContainer;
  const scope = parent instanceof Element ? parent : parent.parentElement!;
  const line = scope.closest<HTMLElement>('[data-reader-line]');
  const lines = line ? [line] : scope.querySelectorAll<HTMLElement>('[data-reader-line]');
  for (const element of lines) {
    if (!range.intersectsNode(element)) continue;
    const text = element.textContent || '';
    const offset = (node: Node, pos: number, fallback: number) => {
      if (!element.contains(node)) return fallback;
      const prefix = document.createRange();
      prefix.selectNodeContents(element);
      prefix.setEnd(node, pos);
      return prefix.toString().length;
    };
    const from = offset(range.startContainer, range.startOffset, 0);
    const to = offset(range.endContainer, range.endOffset, text.length);
    if (from >= to) continue;
    ranges.push({ page: Number(element.closest('article')?.dataset.pageNumber), line: Number(element.dataset.readerLine), from, to });
    fragments.push(text.slice(from, to));
  }
  return ranges.length && fragments.join('').trim() ? { ranges, quote: fragments.join(' ') } : null;
}

export interface LineMark { from: number; to: number; match?: number; saved?: string; color?: HighlightColor }

export function markedLine(line: number, text: string, marks: LineMark[] = [], active?: number) {
  if (!marks.length) return <span data-reader-line={line}>{text}</span>;
  const cuts = [...new Set([0, text.length, ...marks.flatMap(mark => [mark.from, mark.to])])].sort((a, b) => a - b);
  return <span data-reader-line={line}>{cuts.slice(1).map((end, i) => {
    const start = cuts[i];
    const value = text.slice(start, end);
    const covering = marks.filter(mark => mark.from <= start && mark.to >= end);
    if (!covering.length) return value;
    const match = covering.find(mark => mark.match !== undefined)?.match;
    const saved = covering.filter(mark => mark.saved).at(-1);
    return <mark key={start} data-reader-match={match} data-reader-saved={saved?.saved}
      data-color={saved && (saved.color ?? 'yellow')} role={saved ? 'button' : undefined}
      tabIndex={saved ? 0 : undefined} title={saved ? 'Edit highlight' : undefined}
      className={match !== undefined && match === active ? 'reader-current-match' : undefined}>{value}</mark>;
  })}</span>;
}
