// ===========================================================================
// 状态层：旧版 state.js 的 25 个全局变量 → 一个 AppState 对象
//
// 旧版：任何模块 import 一个 let 变量，调 updateXxx() 就能改状态，
//       改完还得自己记得去通知界面更新（ui.js 那一堆函数）。
// 新版：状态只有一个来源，想改它必须 dispatch(action)；
//       dispatch 之后 React 自动重画界面，不需要手动通知。
// ===========================================================================

// ---------------------------------------------------------------------------
// 1. 阶段定义
// 下面两个函数是从旧版 config.js 的 buildPhaseOrder 和 state.js 的
// buildPhases 直接搬过来的，逻辑一行没动 —— 这类"纯计算"不需要 React 化。
// ---------------------------------------------------------------------------

export const SESSION_VERSION = 3;
export const DEFAULT_ROUNDS = 1;

export type PhaseKey = 'split' | 'exec1' | 'review1' | 'exec2' | 'review2';
export type CardKind = 'split' | 'exec' | 'review';

export interface PhaseDef {
  name: string;
  minutes: number;
  icon: string;
  card: CardKind;
  round: number;
  hint: string;
}

// 1 轮模式下没有 exec2/review2，所以是 Partial（可能缺键）
export type Phases = Partial<Record<PhaseKey, PhaseDef>>;

export interface PhaseTimes {
  split: number;
  exec: number;
  review: number;
  rounds: number;
}

export function buildPhaseOrder(rounds: number): PhaseKey[] {
  return rounds === 1
    ? ['split', 'exec1', 'review1']
    : ['split', 'exec1', 'review1', 'exec2', 'review2'];
}

export function buildPhases(s: PhaseTimes): Phases {
  const phases: Phases = {
    split: {
      name: '问题拆分',
      minutes: s.split,
      icon: '🧩',
      card: 'split',
      round: 0,
      hint: '拆分阶段：把大问题变成"今天能完成的、可判断标准"的小任务',
    },
    exec1: {
      name: '执行轮次1',
      minutes: s.exec,
      icon: '⚡',
      card: 'exec',
      round: 1,
      hint: '执行阶段：只做拆分好的任务，不想别的',
    },
    review1: {
      name: '复盘轮次1',
      minutes: s.review,
      icon: '🔍',
      card: 'review',
      round: 1,
      hint: '复盘阶段：是否达到完成标准？原因是什么？',
    },
  };

  if (s.rounds >= 2) {
    phases.exec2 = {
      name: '执行轮次2',
      minutes: s.exec,
      icon: '⚡',
      card: 'exec',
      round: 2,
      hint: '第二轮执行：继续深入或调整方向',
    };
    phases.review2 = {
      name: '复盘轮次2',
      minutes: s.review,
      icon: '🔍',
      card: 'review',
      round: 2,
      hint: '最终复盘：输出主结论/概念卡/证据表/最小行动',
    };
  }

  return phases;
}

// ---------------------------------------------------------------------------
// 2. 数据模型
// 严格对齐旧版 cards.js 顶部注释里写的那份结构，字段名一个没改 ——
// 这样旧版 localStorage 里的历史数据以后还能读得进来。
// ---------------------------------------------------------------------------

export type OutputType = 'conclusion' | 'concept' | 'evidence' | 'snippet';

export interface Task {
  id: string;
  text: string;
  criterion: string;
}

export interface ExecRound {
  checks: Record<string, boolean>; // taskId -> 是否勾选
  outputType: OutputType;
  output: string;
  stuck: string;
}

export interface ReviewRound {
  finding: string;
  mistake: string;
  nextStep: string;
}

export interface Cards {
  split: { bigProblem: string; tasks: Task[] };
  exec: { rounds: Record<number, ExecRound> };
  review: { rounds: Record<number, ReviewRound> };
}

export function emptyExecRound(): ExecRound {
  return { checks: {}, outputType: 'conclusion', output: '', stuck: '' };
}

export function emptyReviewRound(): ReviewRound {
  return { finding: '', mistake: '', nextStep: '' };
}

export function freshCards(): Cards {
  return {
    split: { bigProblem: '', tasks: [] },
    exec: { rounds: { 1: emptyExecRound(), 2: emptyExecRound() } },
    review: { rounds: { 1: emptyReviewRound(), 2: emptyReviewRound() } },
  };
}

// 任务 id 生成（对应旧版 cards.js 的 newTaskId）。含计数器/performance.now，
// 是「不纯」函数，所以只在组件里调用、不进 reducer。
let taskCounter = 1;
export function newTaskId(): string {
  return 't' + taskCounter++ + '-' + Math.floor(performance.now() * 1000) % 100000;
}

// 一个阶段走完后的存档记录（旧版 timer.js 里 push 进 session.phases 的那个）
export interface PhaseRecord {
  phase: PhaseKey;
  phaseName: string;
  outputType: string;
  outputTypeName: string;
  output: string;
  completedAt: string;
}

export interface Idea {
  text: string;
  capturedAt: string;
}

export interface LinkedEvent {
  id: string;
  title: string;
  start?: string;
  end?: string;
  isAllDay?: boolean;
}

export interface Session {
  date: string;
  startTime: string | null;
  phases: PhaseRecord[];
  ideas: Idea[];
  taskName: string;
  linkedEvent: LinkedEvent | null;
  version: number;
  cards: Cards;
}

// 注意：这里调用了 new Date()，是个"不纯"的函数。
// 但它是用来造初始值的，只在启动时跑一次，不进 reducer，所以没问题。
export function freshSession(): Session {
  return {
    date: new Date().toISOString().split('T')[0],
    startTime: null,
    phases: [],
    ideas: [],
    taskName: '',
    linkedEvent: null,
    version: SESSION_VERSION,
    cards: freshCards(),
  };
}

// ---------------------------------------------------------------------------
// 2.5 阶段产出校验 / 快照
// 对应旧版 cards.js 的 currentPhaseHasInput / currentPhaseSnapshot —— 纯函数，
// 只读 Session + 阶段 key，不碰 DOM，供计时器在阶段切换时判断 / 取值。
// ---------------------------------------------------------------------------

export function currentPhaseHasInput(session: Session, key: PhaseKey): boolean {
  const c = session.cards;
  if (key === 'split') {
    return !!(c.split.bigProblem.trim() || c.split.tasks.some((t) => t.text.trim()));
  }
  if (key.startsWith('exec')) {
    const r = parseInt(key.slice(4), 10);
    return !!c.exec.rounds[r].output.trim();
  }
  if (key.startsWith('review')) {
    const r = parseInt(key.slice(6), 10);
    const rd = c.review.rounds[r];
    return !!(rd.finding.trim() || rd.mistake.trim() || rd.nextStep.trim());
  }
  return false;
}

const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  conclusion: '🎯 主结论',
  concept: '💡 概念卡',
  evidence: '📊 证据表',
  snippet: '📝 文段/代码',
};

export function currentPhaseSnapshot(
  session: Session,
  key: PhaseKey,
): { output: string; outputType: string; outputTypeName: string } {
  const c = session.cards;
  if (key === 'split') {
    const tasksTxt = c.split.tasks
      .filter((t) => t.text.trim())
      .map((t, i) => `${i + 1}. ${t.text}${t.criterion ? '（标准：' + t.criterion + '）' : ''}`)
      .join('\n');
    return {
      output: c.split.bigProblem + (tasksTxt ? '\n\n任务清单：\n' + tasksTxt : ''),
      outputType: 'split',
      outputTypeName: '问题拆分',
    };
  }
  if (key.startsWith('exec')) {
    const r = parseInt(key.slice(4), 10);
    const rd = c.exec.rounds[r];
    return {
      output: rd.output + (rd.stuck.trim() ? '\n\n[卡住记录] ' + rd.stuck : ''),
      outputType: rd.outputType,
      outputTypeName: OUTPUT_TYPE_LABELS[rd.outputType] ?? rd.outputType,
    };
  }
  if (key.startsWith('review')) {
    const r = parseInt(key.slice(6), 10);
    const rd = c.review.rounds[r];
    const lines: string[] = [];
    if (rd.finding.trim()) lines.push('💡 发现：' + rd.finding);
    if (rd.mistake.trim()) lines.push('⚠️ 失误：' + rd.mistake);
    if (rd.nextStep.trim()) lines.push('➡️ 下一步：' + rd.nextStep);
    return { output: lines.join('\n'), outputType: 'review', outputTypeName: '复盘' };
  }
  return { output: '', outputType: '', outputTypeName: '' };
}

// ---------------------------------------------------------------------------
// 3. 应用状态
// 左边是旧版 state.js 的全局变量，右边是它在新版里的位置。
// 没搬进来的三个（timerInterval / phaseDeadline / audioCtx）是"副作用句柄"，
// 它们不需要触发界面重画，所以不进 state —— 后面讲计时器时再说。
// ---------------------------------------------------------------------------

export interface AppState {
  profile: PhaseTimes; // 当前配置（拆分/执行/复盘各多少分钟）
  phases: Phases; // 旧：PHASES
  phaseOrder: PhaseKey[]; // 旧：PHASE_ORDER
  currentPhaseIndex: number; // 旧：currentPhaseIndex
  currentRounds: number; // 旧：currentRounds
  timeRemaining: number; // 旧：timeRemaining
  totalTime: number; // 旧：totalTime
  isRunning: boolean; // 旧：isRunning
  isPaused: boolean; // 旧：isPaused
  focusCheckTriggered: boolean; // 旧：focusCheckTriggered
  currentSession: Session; // 旧：currentSession
  soundMuted: boolean; // 旧：soundMuted
  mokugyoVolume: number; // 旧：mokugyoVolume
}

// 卡片激活态（对应旧版 cards.js 的 updateCardActivation）
export type CardState = 'active' | 'locked' | 'completed';

export function getCardState(state: AppState, card: CardKind): CardState {
  const currentKey = state.phaseOrder[state.currentPhaseIndex];
  const currentCard = currentKey ? state.phases[currentKey]?.card : 'split';
  const order: CardKind[] = ['split', 'exec', 'review'];
  const currentIdx = order.indexOf(currentCard ?? 'split');
  const cardIdx = order.indexOf(card);
  if (cardIdx === currentIdx) return 'active';
  if (cardIdx < currentIdx) return 'completed';
  return 'locked';
}

// 执行/复盘卡里每个轮次的 class（对应旧版 updateCardActivation 的 R1/R2 部分）
export function getRoundClass(state: AppState, card: 'exec' | 'review', r: number): string {
  const base = card === 'exec' ? 'exec-round' : 'review-round';
  const key = (card + r) as PhaseKey;
  const idx = state.phaseOrder.indexOf(key);
  const classes = [base];
  if (r > state.currentRounds) classes.push('hidden');
  if (idx < 0 || idx > state.currentPhaseIndex) classes.push('locked');
  if (idx === state.currentPhaseIndex) classes.push('active');
  return classes.join(' ');
}

export function canRemoveRound2(state: AppState): boolean {
  const idx = state.phaseOrder.indexOf('exec2');
  return idx >= 0 && state.currentPhaseIndex < idx;
}

export function createInitialState(profile: PhaseTimes): AppState {
  const phases = buildPhases(profile);
  const phaseOrder = buildPhaseOrder(profile.rounds);
  const firstPhase = phases[phaseOrder[0]];
  const firstMinutes = firstPhase ? firstPhase.minutes : 5;

  return {
    profile,
    phases,
    phaseOrder,
    currentPhaseIndex: 0,
    currentRounds: profile.rounds,
    timeRemaining: firstMinutes * 60,
    totalTime: firstMinutes * 60,
    isRunning: false,
    isPaused: false,
    focusCheckTriggered: false,
    currentSession: freshSession(),
    soundMuted: false,
    mokugyoVolume: 50,
  };
}

// ---------------------------------------------------------------------------
// 4. reducer —— 唯一允许改状态的函数
//
// 规矩只有一条：必须是"纯函数"。
//   - 同样的输入 → 永远同样的输出
//   - 不许碰 Date.now()、localStorage、document、setInterval、播放声音
//   - 不许修改传进来的 state，只能造一个新的返回
//
// 为什么要这么严？因为 React 可能重复调用它来检查结果对不对。
// 如果里面有"播放声音"这种动作，就会被播两次。
// 所以那些"杂事"全部留在组件里做，reducer 只管数据。
// ---------------------------------------------------------------------------

export type Action =
  | { type: 'tick'; remaining: number }
  | { type: 'start' }
  | { type: 'pause' }
  | { type: 'beginSession'; startTime: string }
  | { type: 'setPhaseTimes'; remaining: number; total: number }
  | { type: 'setBigProblem'; text: string }
  | { type: 'addTask'; id: string }
  | { type: 'removeTask'; id: string }
  | { type: 'updateTask'; id: string; text?: string; criterion?: string }
  | { type: 'setExecCheck'; round: number; taskId: string; checked: boolean }
  | { type: 'setExecOutput'; round: number; text: string }
  | { type: 'setExecOutputType'; round: number; outputType: OutputType }
  | { type: 'setExecStuck'; round: number; text: string }
  | { type: 'setReviewField'; round: number; field: 'finding' | 'mistake' | 'nextStep'; text: string }
  | { type: 'removeRound2' }
  | { type: 'addIdea'; text: string; capturedAt: string }
  | { type: 'clearIdeas' }
  | { type: 'applySettings'; profile: PhaseTimes }
  | { type: 'resetSession'; date: string }
  | { type: 'setSession'; session: Session }
  | { type: 'setPhaseIndex'; index: number }
  | { type: 'setRounds'; rounds: number }
  | { type: 'setFocusCheckTriggered'; value: boolean }
  | { type: 'setSoundMuted'; value: boolean }
  | { type: 'setVolume'; value: number };

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'tick':
      // 每 250ms 来一次：只换 timeRemaining 这一个字段
      return { ...state, timeRemaining: action.remaining };

    case 'start':
      return { ...state, isRunning: true, isPaused: false };

    case 'pause':
      return { ...state, isRunning: false, isPaused: true };

    case 'beginSession': {
      // 首次开始计时时盖时间戳 + 用大问题兜底任务名。
      // startTime 由调用方传入（new Date 不纯，不能进 reducer）。
      const session = { ...state.currentSession };
      if (!session.startTime) {
        session.startTime = action.startTime;
        if (!session.taskName) {
          session.taskName = (session.cards?.split.bigProblem ?? '').trim().substring(0, 50);
        }
      }
      return { ...state, currentSession: session };
    }

    case 'setPhaseTimes':
      return { ...state, timeRemaining: action.remaining, totalTime: action.total };

    case 'setSession':
      return { ...state, currentSession: action.session };

    case 'setPhaseIndex':
      return { ...state, currentPhaseIndex: action.index };

    case 'setRounds': {
      // 轮次变了，阶段列表和总时长都要跟着重建
      const profile = { ...state.profile, rounds: action.rounds };
      const phases = buildPhases(profile);
      const phaseOrder = buildPhaseOrder(action.rounds);
      return {
        ...state,
        profile,
        currentRounds: action.rounds,
        phases,
        phaseOrder,
      };
    }

    case 'setFocusCheckTriggered':
      return { ...state, focusCheckTriggered: action.value };

    case 'setSoundMuted':
      return { ...state, soundMuted: action.value };

    case 'setVolume':
      return { ...state, mokugyoVolume: action.value };

    case 'setBigProblem': {
      const session = { ...state.currentSession };
      session.cards = { ...session.cards, split: { ...session.cards.split, bigProblem: action.text } };
      if (!session.taskName) {
        session.taskName = action.text.trim().substring(0, 50);
      }
      return { ...state, currentSession: session };
    }

    case 'addTask': {
      const session = { ...state.currentSession };
      if (session.cards.split.tasks.length >= 6) return state;
      session.cards = {
        ...session.cards,
        split: {
          ...session.cards.split,
          tasks: [...session.cards.split.tasks, { id: action.id, text: '', criterion: '' }],
        },
      };
      return { ...state, currentSession: session };
    }

    case 'removeTask': {
      const session = { ...state.currentSession };
      const tasks = session.cards.split.tasks.filter((t) => t.id !== action.id);
      const execRounds = { ...session.cards.exec.rounds };
      [1, 2].forEach((r) => {
        const checks = { ...execRounds[r].checks };
        delete checks[action.id];
        execRounds[r] = { ...execRounds[r], checks };
      });
      session.cards = {
        ...session.cards,
        split: { ...session.cards.split, tasks },
        exec: { ...session.cards.exec, rounds: execRounds },
      };
      return { ...state, currentSession: session };
    }

    case 'updateTask': {
      const session = { ...state.currentSession };
      session.cards = {
        ...session.cards,
        split: {
          ...session.cards.split,
          tasks: session.cards.split.tasks.map((t) =>
            t.id === action.id
              ? {
                  ...t,
                  text: action.text !== undefined ? action.text : t.text,
                  criterion: action.criterion !== undefined ? action.criterion : t.criterion,
                }
              : t,
          ),
        },
      };
      return { ...state, currentSession: session };
    }

    case 'setExecCheck': {
      const session = { ...state.currentSession };
      const round = session.cards.exec.rounds[action.round];
      session.cards = {
        ...session.cards,
        exec: {
          ...session.cards.exec,
          rounds: {
            ...session.cards.exec.rounds,
            [action.round]: { ...round, checks: { ...round.checks, [action.taskId]: action.checked } },
          },
        },
      };
      return { ...state, currentSession: session };
    }

    case 'setExecOutput': {
      const session = { ...state.currentSession };
      const round = session.cards.exec.rounds[action.round];
      session.cards = {
        ...session.cards,
        exec: {
          ...session.cards.exec,
          rounds: { ...session.cards.exec.rounds, [action.round]: { ...round, output: action.text } },
        },
      };
      return { ...state, currentSession: session };
    }

    case 'setExecOutputType': {
      const session = { ...state.currentSession };
      const round = session.cards.exec.rounds[action.round];
      session.cards = {
        ...session.cards,
        exec: {
          ...session.cards.exec,
          rounds: { ...session.cards.exec.rounds, [action.round]: { ...round, outputType: action.outputType } },
        },
      };
      return { ...state, currentSession: session };
    }

    case 'setExecStuck': {
      const session = { ...state.currentSession };
      const round = session.cards.exec.rounds[action.round];
      session.cards = {
        ...session.cards,
        exec: {
          ...session.cards.exec,
          rounds: { ...session.cards.exec.rounds, [action.round]: { ...round, stuck: action.text } },
        },
      };
      return { ...state, currentSession: session };
    }

    case 'setReviewField': {
      const session = { ...state.currentSession };
      const prev = session.cards.review.rounds[action.round];
      const round: ReviewRound = {
        finding: action.field === 'finding' ? action.text : prev.finding,
        mistake: action.field === 'mistake' ? action.text : prev.mistake,
        nextStep: action.field === 'nextStep' ? action.text : prev.nextStep,
      };
      session.cards = {
        ...session.cards,
        review: {
          ...session.cards.review,
          rounds: { ...session.cards.review.rounds, [action.round]: round },
        },
      };
      return { ...state, currentSession: session };
    }

    case 'removeRound2': {
      const session = { ...state.currentSession };
      session.cards = {
        ...session.cards,
        exec: { ...session.cards.exec, rounds: { ...session.cards.exec.rounds, 2: emptyExecRound() } },
        review: { ...session.cards.review, rounds: { ...session.cards.review.rounds, 2: emptyReviewRound() } },
      };
      const profile = { ...state.profile, rounds: 1 };
      return {
        ...state,
        currentSession: session,
        profile,
        currentRounds: 1,
        phases: buildPhases(profile),
        phaseOrder: buildPhaseOrder(1),
      };
    }

    case 'addIdea': {
      const session = { ...state.currentSession };
      session.ideas = [...session.ideas, { text: action.text, capturedAt: action.capturedAt }];
      return { ...state, currentSession: session };
    }

    case 'clearIdeas': {
      const session = { ...state.currentSession };
      session.ideas = [];
      return { ...state, currentSession: session };
    }

    case 'applySettings': {
      const phases = buildPhases(action.profile);
      const phaseOrder = buildPhaseOrder(action.profile.rounds);
      const firstPhase = phases[phaseOrder[0]];
      const firstMinutes = firstPhase ? firstPhase.minutes : 5;
      return {
        ...state,
        profile: action.profile,
        phases,
        phaseOrder,
        currentRounds: action.profile.rounds,
        currentPhaseIndex: 0,
        timeRemaining: firstMinutes * 60,
        totalTime: firstMinutes * 60,
        isRunning: false,
        isPaused: false,
      };
    }

    case 'resetSession': {
      const profile = state.profile;
      const phases = buildPhases(profile);
      const phaseOrder = buildPhaseOrder(profile.rounds);
      const firstPhase = phases[phaseOrder[0]];
      const firstMinutes = firstPhase ? firstPhase.minutes : 5;
      const session: Session = {
        date: action.date,
        startTime: null,
        phases: [],
        ideas: [],
        taskName: '',
        linkedEvent: null,
        version: SESSION_VERSION,
        cards: freshCards(),
      };
      return {
        ...state,
        phases,
        phaseOrder,
        currentPhaseIndex: 0,
        timeRemaining: firstMinutes * 60,
        totalTime: firstMinutes * 60,
        isRunning: false,
        isPaused: false,
        focusCheckTriggered: false,
        currentSession: session,
      };
    }

    default:
      return state;
  }
}
