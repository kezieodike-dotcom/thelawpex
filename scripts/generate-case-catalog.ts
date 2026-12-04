import { readFile, writeFile } from 'node:fs/promises';
import { LANDMARK_CASES } from '../src/data/legalData.ts';

// Keep the landing page independent of full ratios, opinions and reader code.
const catalog = LANDMARK_CASES.map(({ id, title, citation, court, year, areaOfLaw, subject, isLandmark }) => ({
  id, title, citation, court, year, areaOfLaw, subject, isLandmark,
  factsSummary: '', keyPrinciples: [], ratioDecidendi: [],
}));
const output = new URL('../src/data/caseCatalog.json', import.meta.url);
const json = `${JSON.stringify(catalog, null, 2)}\n`;
if (await readFile(output, 'utf8').catch(() => '') !== json) await writeFile(output, json);
console.log(`Case catalogue: ${catalog.length} cases, ${Buffer.byteLength(json)} bytes.`);

// The chat service uses short editorial entries without bundling the source PDFs or readers.
const { FEDERAL_LAWS } = await import('../src/data/lawsLibrary.ts');
const { COURTROOM_PROCEDURES } = await import('../src/data/procedures.ts');
const chatEntries = [
  ...LANDMARK_CASES.map(item => ({
    title: item.title, reference: item.citation, keywords: [item.areaOfLaw, item.subject, ...(item.catchwords ?? [])].join(' '),
    summary: item.factsSummary || item.subject, decision: item.decisionSummary,
    path: `/case-law/case/${item.id}`,
  })),
  ...FEDERAL_LAWS.map(law => ({
    title: law.title, reference: law.citation, keywords: law.shortTitle,
    summary: law.description, path: `/nigerian-laws/federation/${law.id}`,
  })),
  ...COURTROOM_PROCEDURES.map(proc => ({
    title: proc.title, reference: proc.court, keywords: proc.keywords.join(' '),
    summary: proc.summary, path: `/courtroom-practicals/${proc.id}`,
  })),
];
const chatOutput = new URL('../src/server/chatLibrary.json', import.meta.url);
const chatJson = JSON.stringify(chatEntries, null, 2) + '\n';
if (await readFile(chatOutput, 'utf8').catch(() => '') !== chatJson) await writeFile(chatOutput, chatJson);
