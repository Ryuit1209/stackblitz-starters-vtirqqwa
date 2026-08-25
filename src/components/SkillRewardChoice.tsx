import type { ReactNode } from 'react';
import { ArrowLeftRight, Lightbulb, RotateCcw } from 'lucide-react';
import type { SkillInventory, SkillKey } from '@/types/game';

interface Props {
  inventory: SkillInventory;
  onChoose: (skill: SkillKey) => void;
}

const choices: Array<{ key: SkillKey; title: string; description: string; icon: ReactNode }> = [
  { key: 'undo', title: '되돌리기 +1', description: '방금 한 선택을 한 번 되돌려요.', icon: <RotateCcw size={22} /> },
  { key: 'hint', title: '힌트 +1', description: '지금 고르기 좋은 물건을 알려줘요.', icon: <Lightbulb size={22} /> },
  { key: 'swap', title: '스왑 +1', description: '위에 열린 두 물건의 자리를 바꿔요.', icon: <ArrowLeftRight size={22} /> },
];

export default function SkillRewardChoice({ inventory, onChoose }: Props) {
  return (
    <section className="skill-reward">
      <p className="eyebrow">3 STAGE BONUS</p>
      <h3>스킬 하나를 골라주세요</h3>
      <p className="skill-reward__copy">고른 스킬은 다음 스테이지에도 남아요. 사용하면 실제 보유 개수에서 차감됩니다.</p>
      <div className="skill-reward__grid">
        {choices.map((choice) => (
          <button key={choice.key} type="button" className="skill-reward__card" onClick={() => onChoose(choice.key)}>
            <span className="skill-reward__icon">{choice.icon}</span>
            <strong>{choice.title}</strong>
            <small>{choice.description}</small>
            <b>현재 {inventory[choice.key]}개</b>
          </button>
        ))}
      </div>
    </section>
  );
}
