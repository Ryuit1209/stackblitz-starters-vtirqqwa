import { List, Play, Settings as SettingsIcon, Trophy } from 'lucide-react';
import InstallAppButton from '@/components/InstallAppButton';

interface Props {
  onContinue: () => void;
  onLevelSelect: () => void;
  onSettings: () => void;
  onLeague: () => void;
  lastPlayed: number;
}

export default function HomeScreen({ onContinue, onLevelSelect, onSettings, onLeague, lastPlayed }: Props) {
  return (
    <main className="home-screen">
      <div className="home-dresser" aria-hidden="true">
        <div className="home-dresser__top" />
        {[0, 1, 2, 3].map((i) => <div key={i} className="home-dresser__drawer" />)}
        <span className="home-dresser__leg home-dresser__leg--left" />
        <span className="home-dresser__leg home-dresser__leg--right" />
      </div>

      <div className="home-card">
        <p className="eyebrow">COZY PUZZLE</p>
        <h1>Tidy Drawer</h1>
        <p className="home-subtitle">서랍을 열고, 같은 물건 3개를 모아 깔끔하게 정리해보세요.</p>

        <div className="home-actions">
          <button type="button" className="primary-button home-action" onClick={onContinue}>
            <Play size={19} fill="currentColor" /> Level {lastPlayed} 이어하기
          </button>
          <button type="button" className="secondary-button home-action" onClick={onLevelSelect}>
            <List size={19} /> 스테이지 선택
          </button>
          <button type="button" className="secondary-button home-action" onClick={onLeague}>
            <Trophy size={19} /> 리그 랭킹
          </button>
          <button type="button" className="ghost-button home-action" onClick={onSettings}>
            <SettingsIcon size={19} /> 설정
          </button>
        </div>

        <InstallAppButton />
      </div>
    </main>
  );
}
