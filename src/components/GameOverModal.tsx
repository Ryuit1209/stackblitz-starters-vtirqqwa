interface Props {
  onRetry: () => void;
  onHome: () => void;
}

export default function GameOverModal({ onRetry, onHome }: Props) {
  return (
    <div className="modal-backdrop">
      <div className="result-modal">
        <div className="result-modal__emoji">🧺</div>
        <h2>보관함이 가득 찼어요</h2>
        <p>같은 물건 3개를 먼저 모아 공간을 만들어보세요.</p>
        <button className="primary-button" type="button" onClick={onRetry}>다시 정리하기</button>
        <button className="ghost-button" type="button" onClick={onHome}>홈으로</button>
      </div>
    </div>
  );
}
