import type { Dispatch } from 'react';
import type { Action, AppState, CardState } from '../../state';
import { newTaskId } from '../../state';

interface Props {
  state: AppState;
  cardState: CardState;
  dispatch: Dispatch<Action>;
}

export function SplitCard({ state, cardState, dispatch }: Props) {
  const split = state.currentSession.cards.split;

  return (
    <section className={`capsule-card ${cardState}`} data-phase="split">
      <header className="capsule-head">
        <span className="capsule-icon">🧩</span>
        <span className="capsule-title">拆分</span>
        <span className="capsule-status">
          {cardState === 'active' ? '当前' : cardState === 'locked' ? '待解锁' : '已完成'}
        </span>
      </header>
      <div className="capsule-body">
        <label className="capsule-label">今日大问题（一句话）</label>
        <textarea
          className="capsule-input"
          value={split.bigProblem}
          placeholder="例如：今天要完成 PHE 降解实验的样品前处理"
          onChange={(e) => dispatch({ type: 'setBigProblem', text: e.target.value })}
        />

        <label className="capsule-label spaced">拆成 1–3 个小任务（带完成判断标准）</label>
        <div className="task-list">
          {split.tasks.map((task) => (
            <div className="task-item" key={task.id}>
              <div className="task-fields">
                <input
                  className="task-text"
                  type="text"
                  placeholder="任务描述，5-25 分钟可完成"
                  value={task.text}
                  onChange={(e) => dispatch({ type: 'updateTask', id: task.id, text: e.target.value })}
                />
                <input
                  className="task-criterion"
                  type="text"
                  placeholder="完成判断标准（怎么算做完？）"
                  value={task.criterion}
                  onChange={(e) =>
                    dispatch({ type: 'updateTask', id: task.id, criterion: e.target.value })
                  }
                />
              </div>
              <button
                type="button"
                className="task-remove"
                title="删除"
                onClick={() => dispatch({ type: 'removeTask', id: task.id })}
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="task-add-btn"
          onClick={() => dispatch({ type: 'addTask', id: newTaskId() })}
        >
          + 添加任务
        </button>

        {/* 🤖 AI 按钮 + 结果区：等阶段 2 后期接 ai.js 再补，先占位 */}
      </div>
    </section>
  );
}
