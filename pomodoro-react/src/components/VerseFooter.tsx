import { useEffect, useState } from 'react';
import { getDailyVerse } from './verses';

export function VerseFooter() {
  const [[first, second, title], setVerse] = useState(() => getDailyVerse());

  useEffect(() => {
    const update = () => setVerse(getDailyVerse());
    const interval = window.setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return (
    <figure className="workspace-verse">
      <svg viewBox="0 0 880 155" preserveAspectRatio="none" aria-hidden="true" className="verse-water">
        <defs>
          <linearGradient id="verse-water-fade">
            <stop stopColor="#86b3ee" stopOpacity="0" />
            <stop offset=".72" stopColor="#86b3ee" stopOpacity=".35" />
            <stop offset="1" stopColor="#86b3ee" stopOpacity=".1" />
          </linearGradient>
        </defs>
        <path d="M0 108C340 151 550 5 880 52V155H0Z" fill="url(#verse-water-fade)" opacity=".5" />
        <path d="M0 128C320 150 615 34 880 79V155H0Z" fill="url(#verse-water-fade)" opacity=".52" />
        <path d="M0 145C310 157 645 64 880 107V155H0Z" fill="url(#verse-water-fade)" opacity=".4" />
      </svg>
      <blockquote><span>{first}</span><span>{second}</span></blockquote>
      <figcaption>——苏轼《{title}》</figcaption>
    </figure>
  );
}
