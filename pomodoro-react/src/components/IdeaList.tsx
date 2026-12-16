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
        想法便签
        <span className="aux-text">支持多行</span>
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
      <textarea
        rows={4}
        aria-label="记下一条想法"
        className="idea-input"
        placeholder="突然想到的事先写这里，不要跳转..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="button" className="idea-add" onClick={submit} disabled={!text.trim()}>添加</button>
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
