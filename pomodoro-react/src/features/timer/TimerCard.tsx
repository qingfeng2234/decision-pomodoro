import type { ReactNode } from 'react';
import type { AppState } from '../../state';

function formatTime(remaining: number): string {
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Props {
  state: AppState;
  status: { msg: string; type: string };
  onStart: () => void;
  onPause: () => void;
  onCompletePhase: () => void;
  onEnd: () => void;
  onOpenSettings: () => void;
  children?: ReactNode;
  notes?: ReactNode;
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 64 40" aria-hidden="true" focusable="false">
      <path d="M15 33a9 9 0 1 1 0-18h3a12 12 0 0 1 23-2 9 9 0 0 1 13 7 7 7 0 0 1-2 13Z" />
    </svg>
  );
}

export function TimerCard({
  state,
  status,
  onStart,
  onPause,
  onCompletePhase,
  onEnd,
  onOpenSettings,
  children,
  notes,
}: Props) {
  const currentKey = state.phaseOrder[state.currentPhaseIndex];
  const currentPhase = state.phases[currentKey];
  const progress = state.totalTime > 0
    ? Math.max(0, Math.min(100, (1 - state.timeRemaining / state.totalTime) * 100))
    : 0;

  return (
    <div className="breeze-app">
      <div className="breeze-sky" aria-hidden="true">
        <Cloud className="sky-cloud sky-cloud-large" />
        <Cloud className="sky-cloud sky-cloud-small" />
        <svg viewBox="0 0 460 130" focusable="false">
          <path d="M5 43C115-11 205 63 450 14M60 83c150-43 245 15 394-32M138 102c111-21 211 18 313-18" />
        </svg>
      </div>
      <div className="header-row">
        <h1>🍅 决策番茄钟</h1>
        <button type="button" className="icon-btn settings-trigger" title="设置" aria-label="设置" onClick={onOpenSettings}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.5 3h5l.6 2.5 1.7 1 2.5-.7 2.5 4.3-1.9 1.8v2l1.9 1.8-2.5 4.3-2.5-.7-1.7 1-.6 2.5h-5l-.6-2.5-1.7-1-2.5.7-2.5-4.3 1.9-1.8v-2l-1.9-1.8 2.5-4.3 2.5.7 1.7-1z" transform="translate(0 -1)" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
      </div>
      {state.currentSession.cards.split.bigProblem.trim() && (
        <div className="round-heading"><h2>{state.currentSession.cards.split.bigProblem.trim()}</h2></div>
      )}
      <div role="status" className={`status-message ${status.type}`}>{status.msg}</div>

      <div className="workspace-layout">
        <section className="timer-card" aria-label="计时器">
          <div className="timer-section">
            <div className="phase-name">{currentPhase?.name}</div>
            <div className={`timer-display${state.timeRemaining <= 60 ? ' warning' : ''}`}>
              {formatTime(state.timeRemaining)}
            </div>
            <div key={currentKey} className="cloud-progress" role="progressbar" aria-label="当前阶段进度" aria-valuenow={Math.floor(progress)}>
              <div className="cloud-progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
                <div className="cloud-progress-marker" style={{ left: `${progress}%` }}>
                  <Cloud className="progress-cloud" />
                </div>
              </div>
            </div>
          </div>
          <div className="timer-actions">
            <button className="btn btn-primary" onClick={state.isRunning ? onCompletePhase : onStart}>
              {state.isRunning ? '完成阶段' : state.isPaused ? '继续' : '开始'}
            </button>
            {state.isRunning ? (
              <button className="btn timer-secondary" onClick={onPause}>暂停</button>
            ) : (
              <button className="btn timer-secondary" onClick={onCompletePhase}>完成阶段</button>
            )}
            <button className="btn timer-end" onClick={onEnd}>结束本轮</button>
          </div>
        </section>
        {children}
        <aside className="workspace-notes" aria-label="想法便签">{notes}</aside>
      </div>
    </div>
  );
}
