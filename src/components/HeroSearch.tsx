import React, { useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { normalizeCaseSearchText } from '../lib/caseSearch';
import { HeroBackdrop } from './HeroBackdrop';
import { LandmarkSearchPrompt } from './LandmarkSearchPrompt';

interface VoiceRecognitionAlternative {
  transcript: string;
}

interface VoiceRecognitionResult {
  readonly 0: VoiceRecognitionAlternative;
  isFinal: boolean;
}

interface VoiceRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<VoiceRecognitionResult>;
}

interface VoiceRecognitionErrorEvent {
  error?: string;
}

interface VoiceRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: VoiceRecognitionEvent) => void) | null;
  onerror: ((event: VoiceRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoiceRecognitionConstructor = new () => VoiceRecognition;
type VoiceRecognitionErrorCode =
  | 'aborted'
  | 'audio-capture'
  | 'bad-grammar'
  | 'language-not-supported'
  | 'network'
  | 'no-speech'
  | 'not-allowed'
  | 'service-not-allowed'
  | string;

declare global {
  interface Window {
    SpeechRecognition?: VoiceRecognitionConstructor;
    webkitSpeechRecognition?: VoiceRecognitionConstructor;
  }
}

interface HeroSearchProps {
  cases: { id: string; title: string; citation: string }[];
  onSearch: (query?: string, category?: string) => void;
}

const METRICS = [
  { label: 'Practice areas', value: '20+' },
  { label: 'Jurisdictions', value: '37' },
];

export const HeroSearch: React.FC<HeroSearchProps> = ({ onSearch, cases }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const recognitionRef = useRef<VoiceRecognition | null>(null);
  const showLandmarkPrompt = !searchQuery && !searchFocused;

  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const caseNames = useMemo(() => cases.map((item) => ({
    item, text: normalizeCaseSearchText(`${item.title} ${item.citation}`),
  })), [cases]);
  const needle = normalizeCaseSearchText(searchQuery);
  const suggestions = suggestionsOpen && needle.length >= 2
    ? caseNames.filter(({ text }) => needle.split(' ').every(term => text.includes(term))).slice(0, 3)
    : [];

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSuggestionsOpen(false);
    if (searchQuery.trim()) onSearch(searchQuery.trim());
    else onSearch();
  };

  const getVoiceErrorMessage = (error?: VoiceRecognitionErrorCode) => {
    switch (error) {
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Please allow microphone access in your browser, then try again.';
      case 'audio-capture':
        return 'No working microphone was found. Check your device microphone.';
      case 'no-speech':
        return 'I did not hear anything. Tap the mic and speak clearly.';
      case 'network':
        return 'Voice recognition needs an internet connection in this browser.';
      case 'language-not-supported':
        return 'This browser does not support the selected voice language.';
      case 'aborted':
        return '';
      default:
        return 'Voice input could not be captured. Please try again.';
    }
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setVoiceMessage('');
      return;
    }

    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage('Voice search is not supported in this browser.');
      return;
    }

    const recognition = new Recognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      let transcript = '';
      let isFinal = false;

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0]?.transcript ?? '';
        isFinal = isFinal || event.results[index].isFinal;
      }

      const cleanTranscript = transcript.trim();
      if (!cleanTranscript) return;

      setSearchQuery(cleanTranscript);
      setVoiceMessage(isFinal ? 'Voice captured.' : 'Listening...');

      if (isFinal) {
        onSearch(cleanTranscript);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setVoiceMessage(getVoiceErrorMessage(event.error));
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    try {
      recognition.start();
      setIsListening(true);
      setVoiceMessage('Listening...');
    } catch {
      setIsListening(false);
      setVoiceMessage('Voice input could not be started. Please try again.');
    }
  };

  return (
    <section className="lawpex-hero-motion lawpex-home-hero relative isolate overflow-hidden bg-[#003f37] text-white">
      <HeroBackdrop />

      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-7xl flex-col items-center justify-center px-5 py-8 text-center [@media(max-height:480px)]:py-2 sm:px-8 lg:px-12">
        <div className="max-w-[820px]">
          <h1 className="lawpex-hero-reveal mx-auto max-w-[780px] text-[2.5rem] font-bold leading-[1.08] text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.72)] sm:text-[4rem] sm:leading-[1.08] [--hero-delay:190ms]">
            Nigerian litigation, <span className="lawpex-hero-highlight">clearly connected.</span>
          </h1>
          <p id="hero-search-guide" className="mx-auto mt-3 max-w-[42ch] text-balance text-base leading-relaxed text-white/95">
            Search Nigerian cases, statutes, court rules and drafts by name, citation or keyword.
          </p>
        </div>

        <form
          onSubmit={submitSearch}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setSuggestionsOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setSuggestionsOpen(false);
            if (event.key === 'ArrowDown' && event.target instanceof HTMLInputElement && suggestions.length) {
              event.preventDefault();
              event.currentTarget.querySelector<HTMLAnchorElement>('a')?.focus();
            }
          }}
          role="search"
          className="lawpex-hero-reveal mt-5 w-full max-w-[46rem] sm:mt-6 [--hero-delay:340ms]"
        >
          <div className="flex items-center gap-1 rounded-full bg-[#191919] p-1.5 pl-5 text-left focus-within:ring-2 focus-within:ring-white/75 sm:p-2 sm:pl-6">
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search LAWPEX</span>
              <input
                aria-describedby="hero-search-guide"
                enterKeyHint="search"
                value={searchQuery}
                onChange={(event) => { setSearchQuery(event.target.value); setSuggestionsOpen(true); }}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                placeholder={showLandmarkPrompt ? '' : 'Name, citation or keyword'}
                className="min-h-11 w-full bg-transparent text-base text-white placeholder:text-white/65 focus:outline-none"
              />
              <LandmarkSearchPrompt
                visible={showLandmarkPrompt}
                testId="home-search-landmark-prompt"
                className="absolute inset-0 text-base text-white/70"
              />
            </label>

            <button
              type="button"
              onClick={toggleVoiceInput}
              aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
              aria-pressed={isListening}
              className={`lawpex-focus-ring grid size-11 shrink-0 place-items-center rounded-full ${
                isListening
                  ? 'bg-white/10 text-yellow-300'
                  : 'text-white/85 hover:bg-white/10'
              }`}
            >
              {isListening ? <MicOff className="h-[18px] w-[18px] sm:h-5 sm:w-5" /> : <Mic className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
            </button>

            <button
              type="submit"
              aria-label="Search LAWPEX"
              className="grid size-11 shrink-0 place-items-center rounded-full text-white [-webkit-tap-highlight-color:transparent] hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Search aria-hidden="true" className="size-5" />
            </button>
          </div>

          {suggestions.length > 0 && (
            <div aria-label="Matching cases" className="mt-2 rounded-xl bg-white p-1.5 text-left text-stone-950">
              {suggestions.map(({ item }) => (
                <Link key={item.id} to={`/case-law/case/${item.id}`} className="lawpex-focus-ring flex min-h-11 flex-col justify-center rounded-lg px-3 py-1.5 hover:bg-stone-100">
                  <span className="text-sm font-semibold">{item.title}</span>
                  <span className="text-[0.8rem] text-stone-600">{item.citation}</span>
                </Link>
              ))}
              <button type="submit" className="lawpex-focus-ring min-h-11 rounded-lg px-3 text-sm font-semibold underline">Search the library</button>
            </div>
          )}
          {voiceMessage && (
            <p
              className={`px-2 pt-2 text-xs font-bold ${
                isListening ? 'text-[#f7d94c]' : 'text-white'
              }`}
              aria-live="polite"
            >
              {voiceMessage}
            </p>
          )}
        </form>

        <ul aria-label="Library coverage" className="lawpex-hero-reveal mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-white/90 sm:gap-x-8 [--hero-delay:520ms]">
          {METRICS.map((metric) => (
            <li key={metric.label} className="whitespace-nowrap">
              <strong className="font-bold text-white">{metric.value}</strong>{' '}{metric.label.toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
