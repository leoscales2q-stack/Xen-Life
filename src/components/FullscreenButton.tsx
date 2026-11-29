import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

interface Props {
  variant?: 'light' | 'dark';
  onErrorNotice?: (msg: string) => void;
}

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export const FullscreenButton: React.FC<Props> = ({ variant = 'dark', onErrorNotice }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => {
      const doc = document as FullscreenDoc;
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    sync();
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);

  const handleToggle = async () => {
    const doc = document as FullscreenDoc;
    const root = document.documentElement as FullscreenEl;
    const active = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    try {
      if (active) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      } else if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      } else {
        onErrorNotice?.('Fullscreen is not supported in this browser—use Add to Home Screen for standalone fullscreen.');
      }
    } catch {
      onErrorNotice?.('Fullscreen blocked here—open the shared app in its own tab or install to home screen.');
    }
  };

  if (variant === 'light') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
          isFullscreen
            ? 'bg-slate-900 text-white border-slate-900'
            : 'border-slate-200 hover:bg-slate-50 text-slate-800'
        }`}
      >
        {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
      aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
      className={`h-9 w-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
        isFullscreen
          ? 'border-emerald-500/60 bg-emerald-600 text-white'
          : 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200'
      }`}
    >
      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
    </button>
  );
};
