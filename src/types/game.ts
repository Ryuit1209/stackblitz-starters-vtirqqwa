export type ItemTypeId =
  | 'sock'
  | 'key'
  | 'glasses'
  | 'wallet'
  | 'mug'
  | 'perfume'
  | 'comb'
  | 'book'
  | 'plant'
  | 'remote'
  | 'lipstick'
  | 'accessory';

export type SkillKey = 'undo' | 'hint' | 'swap';

/** Surprise effects carried by a small number of ordinary drawer objects. */
export type DrawerPowerId = 'time' | 'xray' | 'magnet' | 'space';

export interface SkillInventory {
  undo: number;
  hint: number;
  swap: number;
}

export type DrawerShapeId =
  | 'classic'
  | 'wide'
  | 'compact'
  | 'tall'
  | 'vanity'
  | 'deep'
  | 'panorama';

export type DrawerThemeId =
  | 'walnut'
  | 'oak'
  | 'cream'
  | 'sage'
  | 'rose'
  | 'charcoal';

export type DrawerOrganizerId = 'none' | 'vertical' | 'horizontal' | 'cross';

export type StageArchetype =
  | 'learn'
  | 'practice'
  | 'flow'
  | 'precision'
  | 'challenge'
  | 'breather';

export interface LevelItemDef {
  id: string;
  type: ItemTypeId;
  x: number;
  y: number;
  w: number;
  h: number;
  layer: number;
  rotation: number;
  pile: number;
  /** Which physical drawer this object belongs to. */
  drawerIndex?: number;
  /** Visual-only offset in grid cells. It does not affect blocking/solvability. */
  visualOffsetX?: number;
  visualOffsetY?: number;
  /** Runtime-only bonus. The object still counts as its normal matching type. */
  powerUp?: DrawerPowerId;
}

export interface LevelDef {
  id: number;
  nameKo: string;
  gridCols: number;
  gridRows: number;
  trayCapacity: number;
  difficulty: number;
  items: LevelItemDef[];
  /** Number of physical drawers used by the stage. Only one can be open at once. */
  drawerCount?: number;
  /** Milliseconds allowed while the stage still awards 3 stars. */
  threeStarMs?: number;
  /** Milliseconds allowed while the stage still awards at least 2 stars. */
  twoStarMs?: number;
  /** Visual + pacing metadata. Optional so the tutorial and legacy saves stay compatible. */
  drawerShape?: DrawerShapeId;
  drawerTheme?: DrawerThemeId;
  organizer?: DrawerOrganizerId;
  drawerScale?: number;
  stageArchetype?: StageArchetype;
  focus?: string;
  itemGroupCount?: number;
  maxDepth?: number;
}

export interface DrawerRuntimeItem extends LevelItemDef {}

export interface TrayItem {
  uid: string;
  type: ItemTypeId;
  matching?: boolean;
}

export interface RankSnapshotEntry {
  id: string;
  name: string;
  score: number;
  isUser: boolean;
}

export interface RankChangeInfo {
  prevRank: number;
  newRank: number;
  prevScore: number;
  newScore: number;
  addedStars: number;
  userName: string;
  passedBots: RankSnapshotEntry[];
}
