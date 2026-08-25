import { ITEM_TYPE_ORDER } from '@/data/itemTypes';
import type {
  DrawerOrganizerId,
  DrawerShapeId,
  DrawerThemeId,
  ItemTypeId,
  LevelDef,
  LevelItemDef,
  StageArchetype,
} from '@/types/game';

const MAX_LEVEL = 500;

interface ShapeProfile {
  id: DrawerShapeId;
  cols: number;
  rows: number;
  unlock: number;
  scale: number;
}

const SHAPES: ShapeProfile[] = [
  { id: 'classic', cols: 4, rows: 3, unlock: 1, scale: 1 },
  { id: 'wide', cols: 5, rows: 3, unlock: 8, scale: 0.98 },
  { id: 'compact', cols: 4, rows: 4, unlock: 18, scale: 0.94 },
  { id: 'tall', cols: 3, rows: 5, unlock: 30, scale: 0.92 },
  { id: 'vanity', cols: 6, rows: 3, unlock: 45, scale: 0.91 },
  { id: 'deep', cols: 5, rows: 4, unlock: 70, scale: 0.9 },
  { id: 'panorama', cols: 6, rows: 4, unlock: 110, scale: 0.87 },
];

const THEMES: Array<{ id: DrawerThemeId; unlock: number }> = [
  { id: 'walnut', unlock: 1 },
  { id: 'oak', unlock: 10 },
  { id: 'cream', unlock: 24 },
  { id: 'sage', unlock: 50 },
  { id: 'rose', unlock: 90 },
  { id: 'charcoal', unlock: 150 },
];

const RHYTHM: StageArchetype[] = [
  'learn',
  'practice',
  'flow',
  'precision',
  'challenge',
  'breather',
  'practice',
  'flow',
  'precision',
  'challenge',
  'breather',
  'challenge',
];

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function archetypeFor(id: number): StageArchetype {
  if (id === 1) return 'learn';
  return RHYTHM[(id - 1) % RHYTHM.length];
}

function baseDepthFor(id: number) {
  if (id === 1) return 1;
  if (id <= 10) return 2;
  if (id <= 40) return 3;
  if (id <= 80) return 4;
  return 5;
}

function depthFor(id: number, archetype: StageArchetype) {
  const base = baseDepthFor(id);
  const mod = archetype === 'challenge' ? 1 : archetype === 'flow' || archetype === 'breather' || archetype === 'learn' ? -1 : 0;
  // Five physical layers is the hard cap. New depths are deliberately unlocked in steps,
  // so the first 4-layer and 5-layer boards can teach the new reading skill before it becomes common.
  const unlockedMax = id <= 40 ? 3 : id <= 80 ? 4 : 5;
  return clamp(base + mod, id === 1 ? 1 : 2, unlockedMax);
}

function baseGroupCountFor(id: number) {
  const early = [3, 3, 4, 4, 5, 4, 5, 5, 6, 6, 5, 6];
  if (id <= early.length) return early[id - 1];
  const progress = (id - 1) / (MAX_LEVEL - 1);
  // Continue smoothly from the hand-tuned opening instead of dropping back to tiny boards.
  return Math.round(6 + 12 * Math.pow(progress, 0.84));
}

function groupCountFor(id: number, archetype: StageArchetype, rng: () => number) {
  if (id <= 12) return baseGroupCountFor(id);
  const mod: Record<StageArchetype, number> = {
    learn: 0,
    practice: 0,
    flow: 1,
    precision: 0,
    challenge: 1,
    breather: -1,
  };
  // Small deterministic variation keeps item counts from becoming a boring staircase.
  // The long-term trend still rises, but a hard stage can be followed by a lighter one.
  return clamp(baseGroupCountFor(id) + mod[archetype], 3, 20);
}

function typeCountFor(id: number) {
  // Start with only three readable silhouettes, then add exactly one new item every 30 stages.
  // Lv 31, 61, 91 ... 271 are therefore meaningful collection milestones.
  return clamp(3 + Math.floor((id - 1) / 30), 3, ITEM_TYPE_ORDER.length);
}

function trayCapacityFor(_id: number, _archetype: StageArchetype) {
  // The five-slot tray is a stable rule. Difficulty comes from planning, depth and drawers,
  // not from quietly changing the size of the player's safety net.
  return 5;
}

function drawerCountFor(id: number, archetype: StageArchetype) {
  if (id < 45) return 1;
  if (id < 90) return id === 45 || archetype === 'challenge' || archetype === 'precision' || id % 3 === 0 ? 2 : 1;
  if (id < 195) return 2;
  if (archetype === 'challenge' || archetype === 'precision' || id % 5 === 0) return 3;
  return 2;
}

function starThresholds(
  groups: number,
  depth: number,
  drawerCount: number,
  difficulty: number,
  archetype: StageArchetype,
) {
  // No hard game-over timer: time only changes the reward. The target is intentionally
  // demanding enough that three stars require decisive play, while one star always remains possible.
  const archetypeFactor: Record<StageArchetype, number> = {
    learn: 1.15,
    practice: 1.06,
    flow: 0.94,
    precision: 1.02,
    challenge: 1.04,
    breather: 1.12,
  };
  const seconds = (
    16
    + groups * 3.7
    + Math.max(0, depth - 1) * 6.2
    + Math.max(0, drawerCount - 1) * 17
    + difficulty * 2.15
  ) * archetypeFactor[archetype];
  const threeStarMs = Math.round(seconds * 1000);
  const twoStarMs = Math.round(threeStarMs * (difficulty >= 7 ? 1.42 : 1.5));
  return { threeStarMs, twoStarMs };
}

function shapeFor(id: number, minimumPiles: number): ShapeProfile {
  const available = SHAPES.filter((shape) => id >= shape.unlock && shape.cols * shape.rows >= minimumPiles);
  const pool = available.length > 0 ? available : SHAPES.filter((shape) => shape.cols * shape.rows >= minimumPiles);
  // Change geometry every few levels instead of using one board forever.
  const index = Math.abs(Math.floor((id - 1) / 3) * 5 + id * 7) % pool.length;
  return pool[index] ?? SHAPES[SHAPES.length - 1];
}

function themeFor(id: number): DrawerThemeId {
  const available = THEMES.filter((theme) => id >= theme.unlock);
  return available[(Math.floor((id - 1) / 5) + id) % available.length]?.id ?? 'walnut';
}

function organizerFor(id: number, shape: DrawerShapeId): DrawerOrganizerId {
  if (id < 18) return 'none';
  if (shape === 'wide' || shape === 'vanity') return id % 3 === 0 ? 'vertical' : 'none';
  if (shape === 'tall') return id % 3 === 0 ? 'horizontal' : 'none';
  if (id >= 90 && id % 11 === 0) return 'cross';
  if (id % 7 === 0) return 'vertical';
  if (id % 9 === 0) return 'horizontal';
  return 'none';
}

function difficultyFor(
  id: number,
  archetype: StageArchetype,
  groups: number,
  depth: number,
  trayCapacity: number,
) {
  // Clear long-term mastery bands. Short-term stages may dip by one point for recovery,
  // but the player's normal challenge level keeps stepping upward across the campaign.
  const longTerm = id <= 10 ? 1
    : id <= 30 ? 2
      : id <= 60 ? 3
        : id <= 110 ? 4
          : id <= 180 ? 5
            : id <= 260 ? 6
              : id <= 350 ? 7
                : id <= 430 ? 8
                  : 9;
  const archetypeMod: Record<StageArchetype, number> = {
    learn: 0,
    practice: 0,
    flow: 0,
    precision: 0.35,
    challenge: 1,
    breather: -0.45,
  };
  const load = clamp((groups - 3) / 17, 0, 1) * 0.55;
  const depthLoad = clamp((depth - 1) / 6, 0, 1) * 0.5;
  const trayLoad = trayCapacity === 4 ? 0.75 : trayCapacity === 6 ? -0.25 : 0;
  return clamp(Math.round(longTerm + archetypeMod[archetype] + load + depthLoad + trayLoad), 1, 10);
}

function focusFor(id: number, archetype: StageArchetype) {
  if (id <= 3) return '같은 물건 3개를 빠르게 묶는 감각';
  if (id <= 8) return '아래에 삐져나온 물건을 읽는 감각';
  if (id <= 15) return '보관함에 같은 종류 2개를 먼저 만드는 습관';
  if (id <= 30) return '한 물건을 치운 뒤 무엇이 열릴지 한 수 앞서 보기';

  const copy: Record<StageArchetype, string> = {
    learn: id >= 45 ? '서랍을 바꿔 열며 서로 다른 서랍의 쌍을 연결하기' : '새 서랍 구조를 먼저 관찰하고 안전한 첫 수 찾기',
    practice: id >= 45 ? '다른 서랍에 남겨둔 쌍까지 기억하며 두 수 앞 계획하기' : '같은 종류의 쌍을 유지하며 두 수 앞까지 계획하기',
    flow: '연속 매칭으로 보관함을 자주 비우는 흐름 만들기',
    precision: id >= 81 ? '최대 5층의 삐져나온 실루엣을 읽고 선택 순서 계산하기' : '물건 수보다 선택 순서를 먼저 보는 정밀한 플레이',
    challenge: id >= 45 ? '깊은 더미·다중 서랍·보관함 압박을 동시에 관리하기' : '깊은 더미와 보관함 압박을 동시에 관리하기',
    breather: '스킬을 아끼고 깔끔한 순서로 정리 감각 굳히기',
  };
  return copy[archetype];
}

function archetypeLabel(archetype: StageArchetype) {
  const labels: Record<StageArchetype, string> = {
    learn: '새 감각',
    practice: '연습',
    flow: '흐름',
    precision: '정밀',
    challenge: '도전',
    breather: '숨 고르기',
  };
  return labels[archetype];
}

function levelName(id: number, archetype: StageArchetype, shape: DrawerShapeId) {
  if (id <= 12) {
    return [
      '첫 정리', '살짝 겹친 서랍', '매칭의 리듬', '숨은 물건', '첫 도전', '한숨 돌리기',
      '쌍을 만드는 순서', '연속 정리', '선택의 정확도', '보관함 도전', '정리 호흡', '첫 챕터 시험',
    ][id - 1];
  }
  const shapeNames: Record<DrawerShapeId, string> = {
    classic: '기본 서랍',
    wide: '넓은 서랍',
    compact: '촘촘한 서랍',
    tall: '세로 서랍',
    vanity: '화장대 서랍',
    deep: '깊은 서랍',
    panorama: '큰 정리함',
  };
  return `${shapeNames[shape]} · ${archetypeLabel(archetype)}`;
}

function buildPilePositions(shape: ShapeProfile, pileCount: number, rng: () => number) {
  const cells = Array.from({ length: shape.cols * shape.rows }, (_, index) => {
    const col = index % shape.cols;
    const row = Math.floor(index / shape.cols);
    const cx = col - (shape.cols - 1) / 2;
    const cy = row - (shape.rows - 1) / 2;
    const centerDistance = Math.hypot(cx / Math.max(1, shape.cols), cy / Math.max(1, shape.rows));
    return { col, row, centerDistance, noise: rng() };
  });

  const pattern = Math.floor(rng() * 4);
  const ordered = [...cells].sort((a, b) => {
    if (pattern === 0) return a.centerDistance - b.centerDistance || a.noise - b.noise;
    if (pattern === 1) return a.row - b.row || (a.row % 2 === 0 ? a.col - b.col : b.col - a.col);
    if (pattern === 2) return a.col - b.col || (a.col % 2 === 0 ? a.row - b.row : b.row - a.row);
    return a.noise - b.noise;
  });

  const selected = ordered.slice(0, pileCount);
  return selected.map(({ col, row }) => {
    let x = col + 0.09;
    let y = row + 0.09;
    x += (rng() - 0.5) * 0.035;
    y += (rng() - 0.5) * 0.035;
    return { x, y, col, row };
  });
}

function peekOffset(
  depth: number,
  pos: { x: number; y: number; col: number; row: number },
  shape: ShapeProfile,
  difficulty: number,
) {
  if (depth === 0) return { x: 0, y: 0 };

  // Fan buried objects in different directions instead of stacking every icon on one pixel.
  // Collision coordinates stay unchanged, so this is information-rich without changing the solution graph.
  const pattern = [
    { x: 1, y: 0.38 },
    { x: -0.88, y: 0.52 },
    { x: 0.58, y: -0.9 },
    { x: -0.62, y: -0.82 },
    { x: 1, y: -0.22 },
    { x: -1, y: 0.08 },
  ][(depth - 1) % 6];

  const intensity = 0.115 + Math.min(0.055, difficulty * 0.0055) + Math.floor((depth - 1) / 6) * 0.018;
  let x = pattern.x * intensity;
  let y = pattern.y * intensity;

  // Near an edge, fan inward so the clue is not clipped by the drawer wall.
  if (pos.col === 0 && x < 0) x = Math.abs(x);
  if (pos.col === shape.cols - 1 && x > 0) x = -Math.abs(x);
  if (pos.row === 0 && y < 0) y = Math.abs(y);
  if (pos.row === shape.rows - 1 && y > 0) y = -Math.abs(y);

  return { x, y };
}

/**
 * Stage design philosophy:
 * - Long-term difficulty rises across 500 levels.
 * - Short-term difficulty breathes: challenge -> relief -> practice -> challenge.
 * - Item count is NOT monotonic. Some stages get harder by depth/shape rather than raw count.
 * - Every level is built from an explicit safe solution sequence. Following that sequence always
 *   completes triples before the tray can overflow.
 * - Buried objects are visibly fanned out, teaching the player to read occlusion and plan ahead.
 */
function generateLevel(id: number): LevelDef {
  const rng = seededRandom(id * 104729 + 97);
  const archetype = archetypeFor(id);
  const groupCount = groupCountFor(id, archetype, rng);
  const maxDepth = depthFor(id, archetype);
  const trayCapacity = trayCapacityFor(id, archetype);
  const drawerCount = drawerCountFor(id, archetype);
  const typeCount = typeCountFor(id);
  const totalItems = groupCount * 3;
  const minimumPiles = id === 1 ? totalItems : Math.ceil(totalItems / maxDepth);
  const minimumPilesPerDrawer = Math.max(1, Math.ceil(minimumPiles / drawerCount));
  const shape = shapeFor(id, minimumPilesPerDrawer);
  const difficulty = difficultyFor(id, archetype, groupCount, maxDepth, trayCapacity);
  const { threeStarMs, twoStarMs } = starThresholds(groupCount, maxDepth, drawerCount, difficulty, archetype);
  const theme = themeFor(id);
  const organizer = organizerFor(id, shape.id);
  const scaleMod: Record<StageArchetype, number> = {
    learn: 1.02,
    practice: 1,
    flow: 1.025,
    precision: 0.94,
    challenge: 0.96,
    breather: 1.03,
  };
  const drawerScale = clamp(shape.scale * scaleMod[archetype], 0.82, 1.04);

  const available = shuffle(ITEM_TYPE_ORDER.slice(0, typeCount), rng);
  const groupTypes: ItemTypeId[] = [];
  const isItemUnlockStage = id >= 31 && (id - 1) % 30 === 0;
  const newlyUnlockedType = isItemUnlockStage ? ITEM_TYPE_ORDER[typeCount - 1] : null;
  let previous: ItemTypeId | null = null;
  if (newlyUnlockedType) {
    // The introduction card must correspond to something the player can actually see in this stage.
    groupTypes.push(newlyUnlockedType);
    previous = newlyUnlockedType;
  }
  for (let i = groupTypes.length; i < groupCount; i += 1) {
    const candidates = available.length > 1 ? available.filter((type) => type !== previous) : available;
    const type = candidates[Math.floor(rng() * candidates.length)] ?? available[0];
    groupTypes.push(type);
    previous = type;
  }
  const sequence = groupTypes.flatMap((type) => [type, type, type]);

  const extraByArchetype: Record<StageArchetype, number> = {
    learn: 2,
    practice: 2,
    flow: 4,
    precision: 0,
    challenge: 0,
    breather: 3,
  };
  const maxCells = shape.cols * shape.rows;
  const extra = extraByArchetype[archetype] + (rng() > 0.68 ? 1 : 0) + Math.max(0, drawerCount - 1);
  const maxPiles = id === 1
    ? maxCells
    : Math.min(maxCells * drawerCount, Math.max(4 * drawerCount, totalItems - 1));
  const targetPiles = id === 41 || id === 81
    ? minimumPiles
    : clamp(minimumPiles + extra, id === 1 ? totalItems : Math.min(totalItems, 3 * drawerCount), maxPiles);

  const pileDescriptors: Array<{ drawerIndex: number; pos: { x: number; y: number; col: number; row: number } }> = [];
  const basePerDrawer = Math.floor(targetPiles / drawerCount);
  let remainder = targetPiles % drawerCount;
  for (let drawerIndex = 0; drawerIndex < drawerCount; drawerIndex += 1) {
    const count = basePerDrawer + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    const positions = buildPilePositions(shape, Math.max(1, count), rng);
    for (const pos of positions) pileDescriptors.push({ drawerIndex, pos });
  }

  const piles: Array<Array<{ type: ItemTypeId; seq: number }>> = Array.from({ length: pileDescriptors.length }, () => []);
  sequence.forEach((type, seq) => {
    // Round-robin across all physical drawers keeps sequence order inside each pile.
    // The player may freely close/open another drawer, so the explicit triple sequence stays solvable.
    piles[seq % pileDescriptors.length].push({ type, seq });
  });

  const items: LevelItemDef[] = [];
  piles.forEach((pile, pileIndex) => {
    const descriptor = pileDescriptors[pileIndex];
    const pos = descriptor.pos;
    pile.forEach(({ type, seq }, indexFromTop) => {
      const layer = pile.length - 1 - indexFromTop;
      const offset = peekOffset(indexFromTop, pos, shape, difficulty);
      const sizeJitter = (rng() - 0.5) * 0.035;

      items.push({
        id: `l${id}-d${descriptor.drawerIndex}-p${pileIndex}-s${seq}`,
        type,
        x: pos.x,
        y: pos.y,
        w: 0.82 + sizeJitter,
        h: 0.82 + sizeJitter,
        layer,
        rotation: Math.round((rng() - 0.5) * Math.min(42, 10 + difficulty * 3.1)),
        pile: pileIndex,
        drawerIndex: descriptor.drawerIndex,
        visualOffsetX: offset.x,
        visualOffsetY: offset.y,
      });
    });
  });

  return {
    id,
    nameKo: levelName(id, archetype, shape.id),
    gridCols: shape.cols,
    gridRows: shape.rows,
    trayCapacity,
    difficulty,
    items,
    drawerCount,
    threeStarMs,
    twoStarMs,
    drawerShape: shape.id,
    drawerTheme: theme,
    organizer,
    drawerScale,
    stageArchetype: archetype,
    focus: focusFor(id, archetype),
    itemGroupCount: groupCount,
    maxDepth,
  };
}

export const LEVELS: LevelDef[] = Array.from({ length: MAX_LEVEL }, (_, i) => generateLevel(i + 1));
export const MAX_LEVEL_ID = MAX_LEVEL;
