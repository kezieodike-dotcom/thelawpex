import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

export function HeroBackdrop() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const [source, setSource] = useState('');
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const portrait = window.matchMedia('(orientation: portrait)');
    const update = () => {
      setFailed(false);
      setSource(preference.matches || connection?.saveData ? '' : portrait.matches ? '/media/justice-mobile.mp4' : '/media/justice.mp4');
    };
    update();
    preference.addEventListener('change', update);
    portrait.addEventListener('change', update);
    return () => {
      preference.removeEventListener('change', update);
      portrait.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source || failed) return;
    let visible = false;
    const update = () => {
      if (visible && !document.hidden && !userPaused.current) video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(video);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      video.pause();
    };
  }, [source, failed]);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    userPaused.current = !video.paused;
    if (userPaused.current) video.pause();
    else video.play().catch(() => {});
  }

  return <>
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <picture>
        <source media="(orientation: portrait)" srcSet="/media/justice-mobile.jpg" />
        <img src="/media/justice.jpg" alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover" />
      </picture>
      {source && !failed && <video key={source} src={source} ref={videoRef} muted playsInline loop preload="none" tabIndex={-1}
        onError={() => setFailed(true)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover" />}
      <div className="lawpex-hero-wash absolute inset-0" />
    </div>
    {source && !failed && <button type="button" onClick={togglePlayback} aria-label={playing ? 'Pause background video' : 'Play background video'}
      className="lawpex-focus-ring absolute bottom-4 left-4 z-10 grid size-11 place-items-center rounded-full bg-[#102a27]/80 text-white hover:bg-[#102a27]">
      {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
    </button>}
  </>;
}
