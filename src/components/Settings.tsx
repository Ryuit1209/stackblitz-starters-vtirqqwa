import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { BookOpen, RotateCcw, Smartphone, UserRound, Volume2, VolumeX } from 'lucide-react';
import type { PersistSettings } from '@/game/persist';

interface Props {
  settings: PersistSettings;
  playerNickname: string;
  onNicknameChange: (nickname: string) => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export default function Settings({ settings, playerNickname, onNicknameChange, onToggleSound, onToggleHaptics, onReplayTutorial, onResetProgress, onBack }: Props) {
  const [nicknameDraft, setNicknameDraft] = useState(playerNickname);

  useEffect(() => setNicknameDraft(playerNickname), [playerNickname]);

  const commitNickname = () => onNicknameChange(nicknameDraft);
  const handleNicknameChange = (event: ChangeEvent<HTMLInputElement>) => setNicknameDraft(event.target.value.slice(0, 12));
  const handleNicknameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur();
  };

  return (
    <main className="screen-shell settings-screen">
      <header className="screen-header">
        <button type="button" className="back-button" onClick={onBack}>← 홈</button>
        <div><h1>설정</h1><p>편안하게 플레이할 수 있게 조절해요.</p></div>
      </header>
      <div className="settings-card">
        <label className="setting-row setting-row--nickname">
          <span><UserRound size={20} /> 리그 닉네임</span>
          <input
            value={nicknameDraft}
            maxLength={12}
            onChange={handleNicknameChange}
            onBlur={commitNickname}
            onKeyDown={handleNicknameKeyDown}
            aria-label="리그 닉네임"
          />
        </label>
        <button type="button" className="setting-row" onClick={onToggleSound}>
          <span>{settings.sound ? <Volume2 size={20} /> : <VolumeX size={20} />} 사운드</span>
          <b>{settings.sound ? '켜짐' : '꺼짐'}</b>
        </button>
        <button type="button" className="setting-row" onClick={onToggleHaptics}>
          <span><Smartphone size={20} /> 진동</span>
          <b>{settings.haptics ? '켜짐' : '꺼짐'}</b>
        </button>
        <button type="button" className="setting-row" onClick={onReplayTutorial}>
          <span><BookOpen size={20} /> 튜토리얼 다시 보기</span>
          <b>열기</b>
        </button>
        <button type="button" className="setting-row setting-row--danger" onClick={onResetProgress}>
          <span><RotateCcw size={20} /> 진행도 초기화</span>
          <b>초기화</b>
        </button>
      </div>
    </main>
  );
}
