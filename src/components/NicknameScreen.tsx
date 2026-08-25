import { FormEvent, useMemo, useState } from 'react';
import { Sparkles, Trophy, UserRound } from 'lucide-react';

interface Props {
  initialNickname?: string;
  onComplete: (nickname: string) => void;
}

const SUGGESTIONS = ['차곡차곡', '정리요정', '서랍탐험가', '깔끔한하루'];

export default function NicknameScreen({ initialNickname = '', onComplete }: Props) {
  const [nickname, setNickname] = useState(
    initialNickname && initialNickname !== '정리새싹' ? initialNickname : '',
  );
  const clean = useMemo(() => nickname.trim().slice(0, 12), [nickname]);
  const remaining = 12 - nickname.length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!clean) return;
    onComplete(clean);
  };

  return (
    <main className="nickname-screen">
      <section className="nickname-card" aria-labelledby="nickname-title">
        <div className="nickname-card__badge"><Sparkles size={18} /> 첫 시작</div>
        <div className="nickname-card__avatar"><UserRound size={34} /></div>
        <p className="nickname-card__eyebrow">정리 리그 참가자 등록</p>
        <h1 id="nickname-title">어떤 이름으로 불러드릴까요?</h1>
        <p className="nickname-card__copy">
          입력한 닉네임은 스테이지 결과와 리그 랭킹에서 내 이름으로 표시돼요.
          나중에 설정에서 언제든 바꿀 수 있어요.
        </p>

        <form onSubmit={submit} className="nickname-form">
          <label htmlFor="nickname-input">닉네임</label>
          <div className="nickname-input-wrap">
            <input
              id="nickname-input"
              autoFocus
              autoComplete="off"
              maxLength={12}
              value={nickname}
              onChange={(event) => setNickname(event.target.value.slice(0, 12))}
              placeholder="예: 정리왕"
              aria-describedby="nickname-help"
            />
            <span>{remaining}</span>
          </div>
          <small id="nickname-help">1~12자 · 공백만 입력할 수는 없어요.</small>

          <div className="nickname-suggestions" aria-label="추천 닉네임">
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => setNickname(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>

          <button className="nickname-start" type="submit" disabled={!clean}>
            <Trophy size={19} /> 이 이름으로 시작
          </button>
        </form>
      </section>
    </main>
  );
}
