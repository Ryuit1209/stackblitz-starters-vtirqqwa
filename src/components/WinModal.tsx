import { Star } from 'lucide-react';
import type { RankChangeInfo, SkillInventory, SkillKey } from '@/types/game';
import RankChangeOverlay from '@/components/RankChangeOverlay';
import SkillRewardChoice from '@/components/SkillRewardChoice';

interface Props {
  stars: number;
  hasNext: boolean;
  rankInfo: RankChangeInfo | null;
  skillRewardDue: boolean;
  skillInventory: SkillInventory;
  onChooseSkillReward: (skill: SkillKey) => void;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
}

export default function WinModal({ stars, hasNext, rankInfo, skillRewardDue, skillInventory, onChooseSkillReward, onNext, onReplay, onHome }: Props) {
  return (
    <div className="modal-backdrop">
      <div className="result-modal result-modal--win">
        <div className="result-modal__sparkles" aria-hidden="true">✦ · ✨ · ✦</div>
        <h2>정리 완료!</h2>
        <div className="star-result" aria-label={`${stars}별`}>
          {[1, 2, 3].map((n) => <Star key={n} size={34} fill={n <= stars ? 'currentColor' : 'none'} className={n <= stars ? 'star-result__on' : 'star-result__off'} />)}
        </div>

        {rankInfo && <RankChangeOverlay info={rankInfo} perfect={stars === 3} />}

        {skillRewardDue ? (
          <SkillRewardChoice inventory={skillInventory} onChoose={onChooseSkillReward} />
        ) : (
          <>
            {hasNext ? (
              <button className="primary-button" type="button" onClick={onNext}>다음 레벨</button>
            ) : (
              <div className="all-clear">모든 500개 스테이지를 완료했어요! ✨</div>
            )}
            <div className="result-modal__actions">
              <button className="ghost-button" type="button" onClick={onReplay}>다시 하기</button>
              <button className="ghost-button" type="button" onClick={onHome}>홈</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
