export type ModalState =
  | { kind: 'none' }
  | { kind: 'stopLoss' }
  | { kind: 'timeUp'; title: string; text: string };

interface Props {
  modal: ModalState;
  onStopLossClose: () => void;
  onTimeUpDismiss: () => void;
}

export function Modals({
  modal,
  onStopLossClose,
  onTimeUpDismiss,
}: Props) {
  return (
    <>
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
