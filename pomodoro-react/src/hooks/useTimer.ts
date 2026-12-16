// ===========================================================================
// useTimer —— 计时器核心逻辑（旧版 timer.js 的 startTimer/tick/completePhase）
//
// 关键约束（见 react-implementation-plan.md）：
//   倒计时用「绝对截止时刻」锚定，而不是 setInterval 累减。
//   start() 时记 phaseDeadline = Date.now() + 剩余秒数*1000；
//   每次 tick 都用「截止时刻 - 当前真实时间」反算剩余，切后台/息屏导致
//   setInterval 被节流也不会漂移，回到前台由 visibilitychange 立即校正。
// ===========================================================================

import { useEffect, useRef } from 'react';
import type { Dispatch } from 'react';
import type { Action, AppState, PhaseDef, PhaseKey, Session } from '../state';
import { currentPhaseHasInput, currentPhaseSnapshot } from '../state';

// UI 副作用挂载点：声音 / 通知 / 弹窗 / 状态提示都还没移植成组件，
// 阶段 2 后面接组件时再注入具体实现；现在默认空实现，计时本身可独立跑通。
export interface TimerHandlers {
  onPhaseStart?: () => void;
  onPhaseComplete?: (finishedKey: PhaseKey, next: PhaseDef) => void;
  onFocusCheck?: () => void;
  onSessionFinished?: (session: Session) => void;
  onError?: (msg: string) => void;
  onCountdownTick?: () => void;
}

export function useTimer(
  state: AppState,
  dispatch: Dispatch<Action>,
  handlers: TimerHandlers = {},
) {
  // 这两个是「副作用句柄」，不触发重画，所以放 ref 不进 reducer（同 state.ts 注释）
  const deadlineRef = useRef<number | null>(null); // 本阶段绝对截止毫秒时间戳
  const intervalRef = useRef<number | null>(null);

  // setInterval 的回调里要读「最新」state，闭包会过期，所以每次渲染同步一份最新引用
  const stateRef = useRef(state);
  stateRef.current = state;
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  function stopInterval() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  function tick() {
    const deadline = deadlineRef.current;
    if (deadline === null) return;
    const s = stateRef.current;

    const prev = s.timeRemaining;
    // 核心反算：剩余秒数永远来自墙钟，而非自减
    const remaining = Math.max(0, Math.round((deadline - Date.now()) / 1000));
    if (remaining === prev && remaining > 0) return; // 同一秒内无需重复刷新

    dispatch({ type: 'tick', remaining });

    const key = s.phaseOrder[s.currentPhaseIndex];
    const phase = s.phases[key];
    if (!phase) return;

    // 执行阶段中途「专注检查」：长执行跑到剩 10 分钟时提醒一次
    if (
      key.startsWith('exec') &&
      !s.focusCheckTriggered &&
      phase.minutes >= 10 &&
      remaining <= (phase.minutes - 10) * 60 &&
      remaining > 0
    ) {
      dispatch({ type: 'setFocusCheckTriggered', value: true });
      handlersRef.current.onFocusCheck?.();
      pause();
      return;
    }

    if (remaining <= 10 && remaining > 0 && remaining < prev) {
      handlersRef.current.onCountdownTick?.(); // TODO: 接 sound.js 的 countdownTick
    }

    // TODO: 跨整分钟边界检查日程时间对齐（旧版 checkEventTimeAlignment，需 GCal UI）

    if (remaining <= 0) {
      completePhase();
    }
  }

  function completePhase() {
    const s = stateRef.current;
    const key = s.phaseOrder[s.currentPhaseIndex];
    stopInterval();
    dispatch({ type: 'pause' });
    dispatch({ type: 'setFocusCheckTriggered', value: false });

    // 执行阶段必须有产出，否则不推进
    if (key.startsWith('exec') && !currentPhaseHasInput(s.currentSession, key)) {
      handlersRef.current.onError?.('执行阶段必须有产出！没有产出不算完成一轮。');
      return;
    }

    const snapshot = currentPhaseSnapshot(s.currentSession, key);
    const phase = s.phases[key];
    const session = { ...s.currentSession };
    session.phases.push({
      phase: key,
      phaseName: phase?.name ?? '',
      outputType: snapshot.outputType,
      outputTypeName: snapshot.outputTypeName,
      output: snapshot.output,
      completedAt: new Date().toISOString(),
    });
    dispatch({ type: 'setSession', session });

    const nextIndex = s.currentPhaseIndex + 1;
    if (nextIndex >= s.phaseOrder.length) {
      handlersRef.current.onSessionFinished?.(session);
      return;
    }

    dispatch({ type: 'setPhaseIndex', index: nextIndex });
    const nextPhase = s.phases[s.phaseOrder[nextIndex]];
    if (nextPhase) {
      dispatch({
        type: 'setPhaseTimes',
        remaining: nextPhase.minutes * 60,
        total: nextPhase.minutes * 60,
      });
      handlersRef.current.onPhaseComplete?.(key, nextPhase);
    }

    // TODO: review1 未达标 → 提示进入第二轮 / 强制止损弹窗（checkStandardMet + modal）
  }

  function start() {
    const s = stateRef.current;
    const key = s.phaseOrder[s.currentPhaseIndex];

    if (key === 'split' && !currentPhaseHasInput(s.currentSession, key)) {
      handlersRef.current.onError?.('请先在「拆分」卡里写出今日大问题或至少一个任务再开始！');
      return;
    }

    if (!s.currentSession.startTime) {
      dispatch({ type: 'beginSession', startTime: new Date().toISOString() });
    }

    dispatch({ type: 'start' });
    handlersRef.current.onPhaseStart?.(); // TODO: sound.js phaseStart + 通知权限

    // 锚定绝对截止时刻（用当前剩余秒数）
    deadlineRef.current = Date.now() + s.timeRemaining * 1000;
    stopInterval();
    intervalRef.current = window.setInterval(tick, 250);
  }

  function pause() {
    stopInterval();
    dispatch({ type: 'pause' });
  }

  // 回到前台立即校正（后台节流期间可能积压若干秒）
  useEffect(() => {
    function onVisibilityChange() {
      if (!document.hidden && stateRef.current.isRunning && deadlineRef.current !== null) {
        tick();
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 卸载时清理 interval
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => stopInterval, []);

  return { start, pause, tick, completePhase };
}
