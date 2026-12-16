import { useEffect, useReducer, useState } from 'react';
import { appReducer, createInitialState, getCardState } from './state';
import type { AppState, Session } from './state';
import { useTimer, type TimerHandlers } from './hooks/useTimer';
import { TimerCard } from './components/TimerCard';
import { SplitCard } from './components/SplitCard';
import { ExecCard } from './components/ExecCard';
import { ReviewCard } from './components/ReviewCard';
import { IdeaList } from './components/IdeaList';
import { History } from './components/History';
import { Modals, type ModalState } from './components/Modals';
import { SettingsModal } from './components/SettingsModal';
import { Sounds, setSoundPrefs } from './sound';
import { ensureNotificationPermission, sendNotification } from './notifications';
import {
  loadTodaySessions,
  saveSession,
  getActiveProfile,
  ensureDefaultProfile,
  SOUND_PREF_KEY,
  VOLUME_PREF_KEY,
} from './storage';

// 首次访问：确保 localStorage 里有一个默认配置（模块加载时跑一次）
ensureDefaultProfile();

interface Status {
  msg: string;
  type: 'info' | 'warning' | 'danger' | 'success';
}

function App() {
  // 初始化时从 localStorage 读配置 + 声音偏好（仅 mount 一次，不进 reducer）
  const [state, dispatch] = useReducer(appReducer, null, (): AppState => {
    const s = createInitialState(getActiveProfile());
    s.soundMuted = localStorage.getItem(SOUND_PREF_KEY) === 'true';
    s.mokugyoVolume = parseInt(localStorage.getItem(VOLUME_PREF_KEY) || '50', 10) || 50;
    return s;
  });
  const [status, setStatus] = useState<Status>({
    msg: '开始新的一天！先输入今天要解决的问题。',
    type: 'info',
  });
  const [modal, setModal] = useState<ModalState>({ kind: 'none' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [history, setHistory] = useState<Session[]>([]);

  // 今日历史从后端读（异步）；后端没起时只提示，不影响计时
  useEffect(() => {
    loadTodaySessions()
      .then(setHistory)
      .catch((e: Error) =>
        setStatus({ msg: e.message + '，请确认后端已启动（npm run dev:server）', type: 'danger' }),
      );
  }, []);

  // 保存一轮到后端并刷新历史。界面不等它：调用方先重置本轮，保存结果回来再更新提示。
  // 失败时把会话 JSON 打到控制台，避免数据彻底丢失。
  const persistSession = (session: Session, okMsg: string, okType: Status['type']) => {
    saveSession(session)
      .then(loadTodaySessions)
      .then((list) => {
        setHistory(list);
        setStatus({ msg: okMsg, type: okType });
      })
      .catch((e: Error) => {
        console.error('未保存的会话数据：', JSON.stringify(session));
        setStatus({ msg: e.message + '，本轮未存入服务器（数据已打印到控制台）', type: 'danger' });
      });
  };

  // 声音偏好是「副作用偏好」，不改 UI，但 sound.ts 需要同步一份最新的值
  useEffect(() => {
    setSoundPrefs(state.soundMuted, state.mokugyoVolume);
  }, [state.soundMuted, state.mokugyoVolume]);

  const handlers: TimerHandlers = {
    onPhaseStart: () => {
      Sounds.phaseStart();
      ensureNotificationPermission();
      setStatus({ msg: '专注中... 保持主线，不要发散', type: 'info' });
    },
    onPhaseComplete: (finishedKey, next) => {
      const finished = state.phases[finishedKey]!;
      Sounds.phaseComplete();
      sendNotification(
        finished.icon + ' ' + finished.name + ' 完成',
        '下一阶段：' + next.icon + ' ' + next.name,
      );
      setModal({
        kind: 'timeUp',
        title: finished.icon + ' ' + finished.name + ' 时间到',
        text: '下一阶段：' + next.icon + ' ' + next.name,
      });
      setStatus({ msg: `进入「${next.name}」，请准备产出`, type: 'success' });
    },
    onSessionFinished: (session) => {
      Sounds.sessionComplete();
      sendNotification('🏁 番茄钟完成', '任务「' + session.taskName + '」— 全部阶段已完成！');
      setModal({
        kind: 'timeUp',
        title: '🏁 全部阶段完成',
        text: '任务「' + session.taskName + '」已全部完成！',
      });
      dispatch({ type: 'resetSession', date: new Date().toISOString().split('T')[0] });
      setStatus({ msg: '本轮结束，正在保存…', type: 'info' });
      persistSession(session, '本轮结束！已保存，可以开始新一轮。', 'success');
    },
    onFocusCheck: () => {
      Sounds.focusCheck();
      setModal({ kind: 'focus' });
    },
    onError: (msg) => setStatus({ msg, type: 'danger' }),
    onCountdownTick: () => Sounds.countdownTick(),
  };

  const { start, pause, completePhase } = useTimer(state, dispatch, handlers);

  const toggleSound = () => {
    const next = !state.soundMuted;
    dispatch({ type: 'setSoundMuted', value: next });
    localStorage.setItem(SOUND_PREF_KEY, String(next));
  };

  const changeVolume = (v: number) => {
    dispatch({ type: 'setVolume', value: v });
    localStorage.setItem(VOLUME_PREF_KEY, String(v));
  };

  // 卡住了：暂停并弹出 30 秒三选一
  const onStuck = () => {
    pause();
    setModal({ kind: 'stuck' });
  };

  const handleStuckOption = (option: 'smaller' | 'angle' | 'action') => {
    setModal({ kind: 'none' });
    const prompts = {
      smaller: { q: '最小版本具体是什么？（10 分钟内能做完的那一小步）', prefix: '【拆小】先只做：' },
      angle: { q: '换个问法，新的问题是什么？', prefix: '【换角度】重新定义问题：' },
      action: { q: '现在立刻要做的第一个动作是什么？', prefix: '【最小行动】立刻去做：' },
    };
    const cfg = prompts[option];
    const answer = (window.prompt(cfg.q) || '').trim();

    const key = state.phaseOrder[state.currentPhaseIndex];
    if (answer && key && key.startsWith('exec')) {
      const r = parseInt(key.slice(4), 10);
      const prev = state.currentSession.cards.exec.rounds[r].stuck;
      const line = cfg.prefix + answer;
      dispatch({ type: 'setExecStuck', round: r, text: (prev ? prev + '\n' : '') + line });
      setStatus({ msg: '已落实应对：' + line, type: 'info' });
    } else {
      setStatus({ msg: '继续执行，保持主线', type: 'info' });
    }
    start();
  };

  const onFocusContinue = () => {
    setModal({ kind: 'none' });
    start();
  };

  const onFocusDistraction = () => {
    const d = window.prompt('你在想什么？写下来，继续执行：');
    if (d) {
      dispatch({
        type: 'addIdea',
        text: '【走神】' + d,
        capturedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
      });
    }
    setModal({ kind: 'none' });
    start();
  };

  // 结束本轮：手动提前收尾，保存后开始新一轮
  const endSession = () => {
    if (!window.confirm('确定要结束本轮吗？当前进度将保存。')) return;
    pause();
    const session = state.currentSession;
    dispatch({ type: 'resetSession', date: new Date().toISOString().split('T')[0] });
    setStatus({ msg: '正在保存本轮…', type: 'info' });
    persistSession(session, '本轮已保存，可以开始新一轮。', 'info');
  };

  return (
    <>
      <TimerCard
        state={state}
        status={status}
        onStart={start}
        onPause={pause}
        onCompletePhase={completePhase}
        onStuck={onStuck}
        onEnd={endSession}
        onToggleSound={toggleSound}
        onVolumeChange={changeVolume}
        onOpenSettings={() => setSettingsOpen(true)}
        footer={<History state={state} sessions={history} onStatus={(msg, type) => setStatus({ msg, type })} />}
      >
        <div className="capsule-grid">
          <SplitCard state={state} cardState={getCardState(state, 'split')} dispatch={dispatch} />
          <ExecCard state={state} cardState={getCardState(state, 'exec')} dispatch={dispatch} />
          <ReviewCard state={state} cardState={getCardState(state, 'review')} dispatch={dispatch} />
        </div>
        <IdeaList state={state} dispatch={dispatch} />
      </TimerCard>

      <Modals
        modal={modal}
        onFocusContinue={onFocusContinue}
        onFocusDistraction={onFocusDistraction}
        onStuckOption={handleStuckOption}
        onStopLossClose={() => setModal({ kind: 'none' })}
        onTimeUpDismiss={() => setModal({ kind: 'none' })}
      />

      {settingsOpen && (
        <SettingsModal
          onApply={(profile) => {
            dispatch({ type: 'applySettings', profile });
            setSettingsOpen(false);
          }}
          onStatus={(msg, type) => setStatus({ msg, type })}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}

export default App;
