export type ModalState =
  | { kind: 'none' }
  | { kind: 'focus' }
  | { kind: 'stuck' }
  | { kind: 'stopLoss' }
  | { kind: 'timeUp'; title: string; text: string };

interface Props {
  modal: ModalState;
  onFocusContinue: () => void;
  onFocusDistraction: () => void;
  onStuckOption: (option: 'smaller' | 'angle' | 'action') => void;
  onStopLossClose: () => void;
  onTimeUpDismiss: () => void;
}

export function Modals({
  modal,
  onFocusContinue,
  onFocusDistraction,
  onStuckOption,
  onStopLossClose,
  onTimeUpDismiss,
}: Props) {
  return (
    <>
      {modal.kind === 'focus' && (
        <div className="modal-overlay show">
          <div className="modal">
            <div className="modal-title">🎯 还在主线上吗？</div>
            <div className="modal-text">10分钟过去了，确认你没有发散。</div>
            <div className="modal-buttons">
              <button className="modal-btn" onClick={onFocusContinue}>
                <strong>✓ 是的，继续执行</strong>
              </button>
              <button className="modal-btn" onClick={onFocusDistraction}>
                <strong>⚠️ 有点走神，记录下来继续</strong>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal.kind === 'stuck' && (
        <div className="modal-overlay show">
          <div className="modal">
            <div className="modal-title">🚧 卡住了？</div>
            <div className="modal-text">不要发散，30秒内选一个：</div>
            <div className="modal-buttons">
              <button className="modal-btn" onClick={() => onStuckOption('smaller')}>
                <strong>① 把问题拆更小</strong>
                <br />
                <small>当前任务太大，先做最小版本</small>
              </button>
              <button className="modal-btn" onClick={() => onStuckOption('angle')}>
                <strong>② 换个角度问</strong>
                <br />
                <small>用不同方式重新描述问题</small>
              </button>
              <button className="modal-btn" onClick={() => onStuckOption('action')}>
                <strong>③ 先做最小行动</strong>
                <br />
                <small>不管完美，先做5分钟能完成的事</small>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal.kind === 'stopLoss' && (
        <div className="modal-overlay show">
          <div className="modal">
            <div className="modal-title">🛑 强制止损</div>
            <div className="modal-text">
              连续两轮未达标。根据你的规则，必须停止当前策略。
              <br />
              <br />
              请输出<strong>当前已知的最弱结论</strong>，标记不确定性，然后结束本轮。
            </div>
            <div className="modal-buttons">
              <button className="modal-btn" onClick={onStopLossClose}>
                <strong>我知道了，输出最弱结论</strong>
              </button>
            </div>
          </div>
        </div>
      )}

      {modal.kind === 'timeUp' && (
        <div className="modal-overlay show">
          <div className="modal">
            <div className="modal-title">{modal.title}</div>
            <div className="modal-text">{modal.text}</div>
            <div className="modal-buttons">
              <button className="modal-btn center" onClick={onTimeUpDismiss}>
                <strong>知道了</strong>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
