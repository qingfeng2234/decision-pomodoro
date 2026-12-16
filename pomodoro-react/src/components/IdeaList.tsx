import { useState } from 'react';
import type { Dispatch } from 'react';
import type { Action, AppState } from '../state';

interface Props {
  state: AppState;
  dispatch: Dispatch<Action>;
}

export function IdeaList({ state, dispatch }: Props) {
  const [text, setText] = useState('');
  const ideas = state.currentSession.ideas;

  const submit = () => {
    if (!text.trim()) return;
    dispatch({
      type: 'addIdea',
      text: text.trim(),
      capturedAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
    });
    setText('');
  };

  return (
    <div className="idea-capture">
      <div className="idea-capture-label">
        🛡️ 新想法拦截器
        <span className="aux-text">（ Enter 保存，本轮结束后再看）</span>
        {ideas.length > 0 && (
          <button
            className="icon-btn idea-clear-btn"
            title="清空已记录想法"
            onClick={() => {
              if (window.confirm('确认清空 ' + ideas.length + ' 条想法吗？')) {
                dispatch({ type: 'clearIdeas' });
              }
            }}
          >
            🗑️
          </button>
        )}
      </div>
      <input
        type="text"
        className="idea-input"
        placeholder="突然想到的事先写这里，不要跳转..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
        }}
      />
      <div className="idea-list">
        {ideas.map((idea, index) => (
          <div className="idea-item" key={index}>
            {index + 1}. [{idea.capturedAt}] {idea.text}
          </div>
        ))}
      </div>
    </div>
  );
}
