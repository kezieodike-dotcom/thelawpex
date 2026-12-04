import entries from './chatLibrary.json';
import { normalizeCaseSearchText } from '../lib/caseSearch';

type Turn = { role: 'user' | 'assistant'; text: string };

export function chatHistory(value: unknown): Turn[] {
  if (!Array.isArray(value)) return [];
  return value.slice(-10).flatMap(item =>
    item && (item.role === 'user' || item.role === 'assistant') && typeof item.text === 'string'
      ? [{ role: item.role, text: item.text.slice(0, 4000) }] : []);
}

const stopWords = new Set('a about an and any are as at be by can case cases could did do does explain find for from give has have help how i in into is it its law laws legal me my nigeria nigerian of on or please regarding research say says show some tell that the their there this to was what when where which who why will with would you your'.split(' '));
const tokens = (text: string) => normalizeCaseSearchText(text).split(' ').filter(term => term.length > 1 && !stopWords.has(term));
const library = entries.map(entry => ({
  entry,
  title: new Set(tokens(entry.title + ' ' + entry.reference)),
  subject: new Set(tokens(entry.keywords)),
  body: new Set(tokens(entry.summary)),
}));

const frequencies = new Map<string, number>();
for (const record of library) {
  for (const term of new Set([...record.title, ...record.subject, ...record.body])) {
    frequencies.set(term, (frequencies.get(term) ?? 0) + 1);
  }
}

function findEntries(query: string) {
  const terms = [...new Set(tokens(query))].slice(0, 40);
  if (!terms.length) return [];
  const ranked = library.map(({ entry, title, subject, body }) => {
    let score = 0;
    let matched = 0;
    for (const term of terms) {
      const weight = title.has(term) ? 5 : subject.has(term) ? 3 : body.has(term) ? 1 : 0;
      if (!weight) continue;
      matched++;
      score += weight * Math.log(1 + library.length / (frequencies.get(term) || 1));
    }
    return { entry, score: matched >= Math.ceil(terms.length / 2) ? score : 0 };
  }).filter(item => item.score >= 5).sort((a, b) => b.score - a.score);
  return ranked.filter(item => item.score >= ranked[0].score * 0.72).slice(0, 2).map(item => item.entry);
}

export function conversationalReply(prompt: string) {
  const text = normalizeCaseSearchText(prompt);
  if (/^(hi|hey|hello|good (morning|afternoon|evening))( there| lawpex)?$/.test(text)) {
    return 'Hello! What are you researching today? I can help you find a Nigerian case, statute or courtroom procedure.';
  }
  if (/^(thanks|thank you|thank you so much|thanks a lot)$/.test(text)) return 'You’re welcome.';
  if (/^(help|what can you do|how can you help me)$/.test(text)) {
    return 'Give me a party name, citation or legal issue to look up. You can also choose Create draft to start a document.';
  }
}

export function libraryReply(prompt: string, history: Turn[] = []) {
  const text = normalizeCaseSearchText(prompt);
  const followUp = /^(tell me more|more details|what (was|is) (the|its) (decision|outcome|holding)|what (did the court (decide|hold)|happened)|summari[sz]e (it|that case))$/.test(text);
  const previous = history.filter(turn => turn.role === 'user' && !conversationalReply(turn.text)).at(-1);
  if (followUp && !previous) return { answer: 'Which case do you mean? A party name or citation will help me find the report.', links: [] };
  const matches = findEntries(followUp && previous ? previous.text : prompt);
  if (!matches.length) {
    if (/\b(draft|drafting|prepare|write)\b/.test(text)) return { answer: 'Choose Create draft below the conversation, then enter the document type, court and facts in the drafting workspace.', links: [] };
    return { answer: 'I couldn’t identify a matching entry in the LAWPEX library. Could you give me the case name, Act title or a more specific legal issue?', links: [] };
  }
  const wantsDecision = followUp || /\b(held|hold|holding|decide|decision|outcome|result)\b/.test(text);
  return {
    answer: matches.map(entry => {
      const summary = wantsDecision && entry.decision ? entry.decision : entry.summary;
      const excerpt = summary.length > 700 ? summary.slice(0, 695).replace(/\s+\S*$/, '') + '…' : summary;
      return `**${entry.title}**\n\n${entry.reference}\n\n${excerpt}`;
    }).join('\n\n'),
    links: matches.map(({ title, path }) => ({ title, path })),
  };
}
