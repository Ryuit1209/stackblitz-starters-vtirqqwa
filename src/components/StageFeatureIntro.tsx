import { Gift, Layers3, PackageOpen, Rows3, Sparkles } from 'lucide-react';
import type { ItemTypeId } from '@/types/game';
import RealisticItemImage from '@/components/RealisticItemImage';

export interface StageFeatureIntroDef {
  key: string;
  title: string;
  body: string;
  detail?: string;
  kind: 'item' | 'depth' | 'drawers' | 'power';
  itemType?: ItemTypeId;
}

interface Props {
  intro: StageFeatureIntroDef;
  onDone: () => void;
}

export default function StageFeatureIntro({ intro, onDone }: Props) {
  return (
    <div className="feature-intro-backdrop" role="dialog" aria-modal="true" aria-labelledby="feature-intro-title">
      <section className="feature-intro-card">
        <div className={`feature-intro-visual feature-intro-visual--${intro.kind}`} aria-hidden="true">
          {intro.kind === 'item' && intro.itemType ? (
            <RealisticItemImage type={intro.itemType} view="tray" className="feature-intro-item" aria-hidden="true" />
          ) : intro.kind === 'drawers' ? (
            <div className="feature-intro-drawers">
              <span><Rows3 size={29} /></span>
              <span><PackageOpen size={31} /></span>
            </div>
          ) : intro.kind === 'power' ? (
            <div className="feature-intro-power"><Gift size={42} /><Sparkles size={20} /></div>
          ) : (
            <div className="feature-intro-depth"><Layers3 size={42} /></div>
          )}
        </div>
        <p className="eyebrow"><Sparkles size={14} /> 새로운 요소</p>
        <h2 id="feature-intro-title">{intro.title}</h2>
        <p>{intro.body}</p>
        {intro.detail && <small>{intro.detail}</small>}
        <button type="button" className="primary-button" onClick={onDone}>직접 해볼게요</button>
      </section>
    </div>
  );
}
