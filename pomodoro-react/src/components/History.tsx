import type { AppState, Session } from '../state';

interface Props {
  state: AppState;
  sessions: Session[];
}

export function History({ state, sessions }: Props) {
  return (
    <div className="history-section">
      <div className="history-title">📋 今日记录</div>
      <div id="historyList">
        {sessions.length === 0 ? (
          <div className="history-item">今天还没有记录</div>
        ) : (
          sessions.map((session, index) => (
            <div className="history-item" key={index}>
              <div className="history-time">
                #{index + 1}{' '}
                {session.startTime ? new Date(session.startTime).toLocaleTimeString('zh-CN') : ''}
              </div>
              <div>
                <strong>任务：</strong>
                {session.taskName || '未命名'}
              </div>
              <div>
                {session.phases.map((p, i) => {
                  const phase = state.phases[p.phase];
                  const icon = phase ? phase.icon : '🔹';
                  const name = phase ? phase.name : p.phase;
                  return (
                    <div key={i}>
                      {icon} {p.outputTypeName || name}: {p.output.substring(0, 30)}
                      {p.output.length > 30 ? '...' : ''}
                    </div>
                  );
                })}
              </div>
              {session.linkedEvent ? (
                <div>
                  📅 关联日程：{session.linkedEvent.title || ''}
                  {session.linkedEvent.isAllDay ? '（全天）' : ''}
                </div>
              ) : null}
              {session.ideas.length > 0 ? (
                <div>
                  <strong>💭 延后想法 ({session.ideas.length}个):</strong>{' '}
                  {session.ideas.map((i) => i.text).join('；').substring(0, 60)}...
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
