import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, BotMessageSquare, FilePenLine, X } from 'lucide-react';
import { pathForTab } from '../routes';
import { ProseView } from './ProseView';

type LibraryLink = { title: string; path: string };
type Message = { role: 'user' | 'assistant'; text: string; links?: LibraryLink[]; library?: boolean };

export const AssistantLauncher: React.FC = () => {
  const dialog = useRef<HTMLDialogElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [messages, busy, error]);

  async function send(value: string) {
    const prompt = value.trim();
    if (!prompt || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    setInput('');
    setMessages([...messages, { role: 'user', text: prompt }]);
    try {
      const response = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, mode: 'chat', context: messages.slice(-10).map(({ role, text }) => ({ role, text: text.slice(0, 4000) })) }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const { answer, links, sourceMode } = await response.json();
      if (typeof answer !== 'string' || !answer.trim()) throw new Error();
      setMessages((current) => [...current, { role: 'assistant', text: answer, links, library: sourceMode === 'library' }]);
    } catch {
      if (!controller.signal.aborted) {
        setMessages(messages);
        setInput(prompt);
        setError('The message could not be sent. Try again.');
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <>
      <button type="button" aria-label="Open AI chat" title="Open AI chat" aria-haspopup="dialog" aria-controls="lawpex-chat"
        onClick={() => dialog.current?.showModal()}
        className="lawpex-focus-ring fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 grid size-12 place-items-center rounded-full bg-white text-[#163e39] shadow-[0_2px_12px_#18141130] ring-1 ring-amber-300 hover:bg-amber-50 sm:right-6">
        <BotMessageSquare aria-hidden="true" className="lawpex-chat-bounce size-6" />
      </button>
      <dialog ref={dialog} id="lawpex-chat" aria-labelledby="chat-title"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        className="fixed inset-auto right-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] m-0 w-[min(29rem,calc(100%-1.5rem))] max-w-none overflow-hidden rounded-2xl bg-white p-0 text-stone-950 shadow-xl backdrop:bg-black/25 sm:right-6 sm:bottom-6">
        <div className="flex h-[min(50rem,calc(100dvh-3rem-env(safe-area-inset-bottom)))] flex-col">
          <header className="flex items-center gap-2 shrink-0 bg-[#193f35] py-1.5 pr-2 pl-4 text-white">
            <BotMessageSquare aria-hidden="true" className="size-5 text-yellow-300" />
            <h2 id="chat-title" className="flex-1 font-bold">LAWPEX chat</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close chat" className="lawpex-focus-ring grid size-11 place-items-center rounded-full"><X className="size-5" /></button>
          </header>
          <div ref={history} role="log" aria-label="Conversation" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
            {messages.length === 0 && <div className="pt-3">
              <p className="font-serif text-xl font-bold text-[#193f35]">What are you researching?</p>
              <p className="mt-1 text-sm text-stone-600">Start with a case name, statute or courtroom procedure.</p>
              <div className="mt-4 grid gap-2">
                {['Find Mojekwu v. Mojekwu', 'Find the Evidence Act'].map(question => (
                  <button key={question} type="button" onClick={() => send(question)}
                    className="lawpex-focus-ring flex min-h-11 items-center justify-between gap-2 rounded-lg bg-[#eff3ed] px-3 text-left text-sm text-[#193f35]">
                    {question}<ArrowRight aria-hidden="true" size={16} />
                  </button>
                ))}
              </div>
            </div>}
            {messages.map((message, i) => message.role === 'user'
              ? <p key={i} className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap rounded-xl bg-amber-100 px-3 py-2 text-sm [overflow-wrap:anywhere]"><span className="sr-only">You: </span>{message.text}</p>
              : <div key={i} className="[overflow-wrap:anywhere]">
                  {message.library && <p className="mb-1 text-xs font-semibold text-[#376352]">LAWPEX library</p>}
                  <ProseView body={message.text} />
                  {message.links?.map(link => (
                    <Link key={link.path} to={link.path} onClick={() => dialog.current?.close()}
                      className="lawpex-focus-ring mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold text-[#21543f] underline underline-offset-4">
                      {link.title}<ArrowRight aria-hidden="true" size={15} className="shrink-0" />
                    </Link>
                  ))}
                </div>)}
            {busy && <p className="text-sm text-stone-500">Replying…</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </div>
          <div className="shrink-0 px-3 pb-3">
            <Link to={pathForTab('ai-assistant')} onClick={() => dialog.current?.close()} className="lawpex-focus-ring mb-1 inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold hover:underline">
              <FilePenLine className="size-4" />Create draft
            </Link>
            <form onSubmit={event => { event.preventDefault(); send(input); }} className="flex items-center gap-2 rounded-2xl bg-stone-100 p-1.5 pl-3 focus-within:ring-2 focus-within:ring-amber-400">
              <input aria-label="Message" maxLength={4000} value={input} readOnly={busy} onChange={(event) => setInput(event.target.value)}
                placeholder="Ask a question…" className="min-w-0 flex-1 bg-transparent text-base outline-none" />
              <button type="submit" disabled={busy || !input.trim()} aria-label="Send message" className="lawpex-focus-ring grid size-11 place-items-center rounded-full bg-[#facc15] disabled:opacity-45"><ArrowUp className="size-5" /></button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
};
