import type { Dispatch } from 'react';
import type { Action, AppState, CardState } from '../../state';
import { getRoundClass } from '../../state';

interface Props {
  state: AppState;
  cardState: CardState;
  dispatch: Dispatch<Action>;
}

export function ReviewCard({ state, cardState, dispatch }: Props) {
  const cards = state.currentSession.cards;
  const tasks = cards.split.tasks.filter((t) => t.text.trim());

  return (
    <section className={`capsule-card ${cardState}`} data-phase="review">
      <header className="capsule-head">
        <span className="capsule-icon">🔍</span>
        <span className="capsule-title">复盘</span>
        <span className="capsule-status">
          {cardState === 'active' ? '当前' : cardState === 'locked' ? '待解锁' : '已完成'}
        </span>
      </header>
      <div className="capsule-body">
        {[1, 2].map((r) => (
          <div className={getRoundClass(state, 'review', r)} data-round={r} key={r}>
            <div className="round-head">
              ▸ 轮次 {r}
              {r > state.currentRounds ? <small>（待解锁）</small> : null}
            </div>
            <div className="round-body">
              <label className="capsule-label">这一轮完成了什么</label>
              <div className="task-check-list readonly" data-checklist={`review${r}`}>
                {tasks.length === 0 ? (
                  <div className="task-check-empty">无任务</div>
                ) : (
                  tasks.map((t) => {
                    const done = !!cards.exec.rounds[r].checks[t.id];
                    return (
                      <label className={`task-check-item${done ? ' done' : ''}`} key={t.id}>
                        <input type="checkbox" checked={done} readOnly disabled />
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

              <label className="capsule-label spaced">一个发现</label>
              <input
                type="text"
                className="capsule-input single"
                data-review-field={`finding${r}`}
                value={cards.review.rounds[r].finding}
                placeholder="一句话写下让你眼前一亮的事"
                onChange={(e) =>
                  dispatch({ type: 'setReviewField', round: r, field: 'finding', text: e.target.value })
                }
              />

              <label className="capsule-label">一个失误</label>
              <input
                type="text"
                className="capsule-input single"
                data-review-field={`mistake${r}`}
                value={cards.review.rounds[r].mistake}
                placeholder="一句话写下下次想避免的事"
                onChange={(e) =>
                  dispatch({ type: 'setReviewField', round: r, field: 'mistake', text: e.target.value })
                }
              />

              <label className="capsule-label">
                {r === 1 ? '下一个番茄钟要做什么' : '明日/下轮起点'}
              </label>
              <input
                type="text"
                className="capsule-input single"
                data-review-field={`nextStep${r}`}
                value={cards.review.rounds[r].nextStep}
                placeholder={r === 1 ? '一句话，可直接作为下轮的任务' : '一句话，记录主线下一步'}
                onChange={(e) =>
                  dispatch({ type: 'setReviewField', round: r, field: 'nextStep', text: e.target.value })
                }
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
