import type { ReactNode } from 'react';
import type { AppState } from '../state';

function formatTime(remaining: number): string {
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// 对应旧版 ui.js 的 updateSubtitle
function buildSubtitle(state: AppState): string {
  const { split, exec, review, rounds } = state.profile;
  let text = `${split}分钟拆分 → ${exec}分钟执行 → ${review}分钟复盘`;
  if (rounds >= 2) text += ` → ${exec}分钟执行 → ${review}分钟复盘`;
  return text + ' → 强制产出';
}

interface Props {
  state: AppState;
  status: { msg: string; type: string };
  onStart: () => void;
  onPause: () => void;
  onCompletePhase: () => void;
  onStuck: () => void;
  onEnd: () => void;
  onToggleSound: () => void;
  onVolumeChange: (v: number) => void;
  onOpenSettings: () => void;
  children?: ReactNode;
  footer?: ReactNode;
}

export function TimerCard({
  state,
  status,
  onStart,
  onPause,
  onCompletePhase,
  onStuck,
  onEnd,
  onToggleSound,
  onVolumeChange,
  onOpenSettings,
  children,
  footer,
}: Props) {
  const currentKey = state.phaseOrder[state.currentPhaseIndex];
  const currentPhase = state.phases[currentKey];
  const progress =
    state.totalTime > 0 ? ((state.totalTime - state.timeRemaining) / state.totalTime) * 100 : 0;

  return (
    <div className="container">
      <div className="header-row">
        <h1>🍅 决策番茄钟</h1>
        <div className="header-icons">
          <button className="icon-btn" title="音效开关" onClick={onToggleSound}>
            {state.soundMuted ? '🔇' : '🔊'}
          </button>
          <div className="volume-wrap">
            <span className="volume-icon">🔈</span>
            <input
              type="range"
              min={0}
              max={100}
              value={state.mokugyoVolume}
              title="音量调节"
              onChange={(e) => onVolumeChange(parseInt(e.target.value, 10))}
            />
          </div>
          {/* 🤖 AI 配置：等阶段 5 密钥上移后再接，先占位禁用 */}
          <button className="icon-btn" title="AI 助手配置" disabled>
            🤖
          </button>
          <button
            className="icon-btn"
            title="时间设置"
            onClick={onOpenSettings}
            disabled={state.isRunning}
          >
            ⚙️
          </button>
        </div>
      </div>
      <p className="subtitle">{buildSubtitle(state)}</p>

      <div className="phase-indicator">
        {state.phaseOrder.map((key, i) => {
          const p = state.phases[key];
          if (!p) return null;
          return (
            <div
              key={key}
              className={`phase-step${i === state.currentPhaseIndex ? ' active' : ''}`}
              data-phase={key}
            >
              {p.icon} {p.name.replace('轮次', '')}
              <br />
              <small>{p.minutes}min</small>
            </div>
          );
        })}
      </div>

      <div className={`status-message ${status.type}`}>{status.msg}</div>

      <div className="timer-section">
        <div className="phase-name">{currentPhase ? currentPhase.name + '阶段' : ''}</div>
        <div className={`timer-display${state.timeRemaining <= 60 ? ' warning' : ''}`}>
          {formatTime(state.timeRemaining)}
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {children}

      <div className="action-section">
        {state.isRunning ? (
          <button className="btn btn-warning" onClick={onPause}>
            ⏸ 暂停
          </button>
        ) : (
          <button className="btn btn-primary" onClick={onStart}>
            {state.isPaused ? '▶ 继续' : '▶ 开始'}
          </button>
        )}
        <button className="btn btn-success" onClick={onCompletePhase}>
          ✓ 完成本阶段
        </button>
        <button className="btn btn-danger" onClick={onStuck}>
          🚧 卡住了
        </button>
        <button className="btn btn-secondary" onClick={onEnd}>
          🏁 结束本轮
        </button>
      </div>

      {footer}
    </div>
  );
}
