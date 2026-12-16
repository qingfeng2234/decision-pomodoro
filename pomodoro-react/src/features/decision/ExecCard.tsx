import type { Dispatch } from 'react';
import type { Action, AppState, CardState, OutputType } from '../../state';
import { canRemoveRound2, getRoundClass } from '../../state';

// 产出形式：summary 里显示的短名（无 emoji）对应旧版 cards.js 的 TYPE_LABELS
const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  conclusion: '主结论',
  concept: '概念卡',
  evidence: '证据表',
  snippet: '文段/代码',
};

// 产出形式按钮（带 emoji），严格对齐旧版 index.html
const OUTPUT_TYPE_OPTIONS: { value: OutputType; label: string }[] = [
  { value: 'conclusion', label: '🎯 主结论' },
  { value: 'concept', label: '💡 概念卡' },
  { value: 'evidence', label: '📊 证据表' },
  { value: 'snippet', label: '📝 文段/代码' },
];

interface Props {
  state: AppState;
  cardState: CardState;
  dispatch: Dispatch<Action>;
}

export function ExecCard({ state, cardState, dispatch }: Props) {
  const cards = state.currentSession.cards;
  const tasks = cards.split.tasks.filter((t) => t.text.trim());

  const toggleDisabled = state.currentRounds >= 2 && !canRemoveRound2(state);
  const toggleLabel =
    state.currentRounds < 2
      ? '+ 添加轮次 2'
      : canRemoveRound2(state)
        ? '− 移除轮次 2'
        : '✓ 已启用 2 轮';
  const toggleClass =
    state.currentRounds >= 2 && canRemoveRound2(state)
      ? 'round-toggle-btn remove-mode'
      : 'round-toggle-btn';

  return (
    <section className={`capsule-card ${cardState}`} data-phase="exec">
      <header className="capsule-head">
        <span className="capsule-icon">⚡</span>
        <span className="capsule-title">执行</span>
        <span className="capsule-status">
          {cardState === 'active' ? '当前' : cardState === 'locked' ? '待解锁' : '已完成'}
        </span>
      </header>
      <div className="capsule-body">
        {[1, 2].map((r) => (
          <div className={getRoundClass(state, 'exec', r)} data-round={r} key={r}>
            <div className="round-head">
              ▸ 轮次 {r}
              {r > state.currentRounds ? <small>（待解锁）</small> : null}
            </div>
            <div className="round-body">
              <label className="capsule-label">勾选完成的任务</label>
              <div className="task-check-list" data-checklist={`exec${r}`}>
                {tasks.length === 0 ? (
                  <div className="task-check-empty">先在「拆分」卡里写出任务</div>
                ) : (
                  tasks.map((t) => {
                    const done = !!cards.exec.rounds[r].checks[t.id];
                    return (
                      <label className={`task-check-item${done ? ' done' : ''}`} key={t.id}>
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={(e) =>
                            dispatch({
                              type: 'setExecCheck',
                              round: r,
                              taskId: t.id,
                              checked: e.target.checked,
                            })
                          }
                        />
                        <span>
                          <span className="task-check-text">{t.text}</span>
                          <span className="task-check-criterion">
                            {t.criterion ? '· ' + t.criterion : ''}
                          </span>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>

              <label className="capsule-label spaced">本轮最小产物（必填）</label>
              <textarea
                className="capsule-input"
                data-output={`exec${r}`}
                value={cards.exec.rounds[r].output}
                placeholder={r === 1 ? '例如：核心结论是 XXX，因为 YYY...' : '继续深入或调整方向...'}
                onChange={(e) => dispatch({ type: 'setExecOutput', round: r, text: e.target.value })}
              />

              <details className="output-type-details">
                <summary>
                  📐 产出形式 ·{' '}
                  <span data-output-type-label={`exec${r}`}>
                    {OUTPUT_TYPE_LABELS[cards.exec.rounds[r].outputType]}
                  </span>
                </summary>
                <div className="output-type-group" data-output-types={`exec${r}`}>
                  {OUTPUT_TYPE_OPTIONS.map((opt) => (
                    <button
                      type="button"
                      className={`output-type-btn${
                        cards.exec.rounds[r].outputType === opt.value ? ' active' : ''
                      }`}
                      data-value={opt.value}
                      key={opt.value}
                      onClick={() =>
                        dispatch({ type: 'setExecOutputType', round: r, outputType: opt.value })
                      }
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </details>

              <details className="round-stuck">
                <summary>卡住记录（可选）</summary>
                <textarea
                  className="capsule-input small"
                  data-stuck={`exec${r}`}
                  value={cards.exec.rounds[r].stuck}
                  placeholder="哪里卡了？怎么绕过的？"
                  onChange={(e) => dispatch({ type: 'setExecStuck', round: r, text: e.target.value })}
                />
              </details>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={toggleClass}
        onClick={() => {
          if (state.currentRounds < 2) dispatch({ type: 'setRounds', rounds: 2 });
          else if (canRemoveRound2(state)) dispatch({ type: 'removeRound2' });
        }}
        disabled={toggleDisabled}
      >
        {toggleLabel}
      </button>
    </section>
  );
}
