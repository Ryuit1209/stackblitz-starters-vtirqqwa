import type { DrawerRuntimeItem, ItemTypeId, LevelDef, TrayItem } from '@/types/game';
import { DRAWER_POWER_ORDER } from '@/game/drawerPowerUps';

export function toRuntimeItems(level: LevelDef): DrawerRuntimeItem[] {
  const items = level.items.map((item) => ({ ...item }));
  if (level.id < 4 || items.length === 0) return items;

  // Power marks never replace an object, so every type still appears in exact triples.
  // Their positions are deterministic: replaying a stage cannot reroll for an easier result.
  const count = level.id >= 250 ? 3 : level.id >= 81 ? 2 : 1;
  const ranked = [...items].sort((a, b) => stableHash(`${level.id}:${a.id}`) - stableHash(`${level.id}:${b.id}`));
  const chosen = new Map(
    ranked.slice(0, Math.min(count, ranked.length)).map((item, index) => [
      item.id,
      DRAWER_POWER_ORDER[(level.id + index) % DRAWER_POWER_ORDER.length],
    ]),
  );

  return items.map((item) => ({ ...item, powerUp: chosen.get(item.id) }));
}

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function overlaps(a: DrawerRuntimeItem, b: DrawerRuntimeItem): boolean {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
}

export function getBlockingItems(item: DrawerRuntimeItem, drawer: DrawerRuntimeItem[]): DrawerRuntimeItem[] {
  return drawer
    .filter((other) => other.id !== item.id && other.layer > item.layer && overlaps(item, other))
    .sort((a, b) => b.layer - a.layer);
}

export function getSelectableIds(drawer: DrawerRuntimeItem[]): Set<string> {
  const result = new Set<string>();
  for (const item of drawer) {
    if (getBlockingItems(item, drawer).length === 0) result.add(item.id);
  }
  return result;
}

export function countTrayType(tray: TrayItem[], type: ItemTypeId): number {
  return tray.filter((item) => item.type === type && !item.matching).length;
}

export function addToTray(tray: TrayItem[], item: DrawerRuntimeItem): {
  tray: TrayItem[];
  matchedUids: string[];
} {
  const next = [...tray, { uid: item.id, type: item.type }];
  const same = next.filter((entry) => entry.type === item.type && !entry.matching);
  if (same.length < 3) return { tray: next, matchedUids: [] };

  const matchedUids = same.slice(0, 3).map((entry) => entry.uid);
  return {
    tray: next.map((entry) => matchedUids.includes(entry.uid) ? { ...entry, matching: true } : entry),
    matchedUids,
  };
}

export function removeMatched(tray: TrayItem[], uids: string[]): TrayItem[] {
  const set = new Set(uids);
  return tray.filter((entry) => !set.has(entry.uid));
}

export function activeTrayCount(tray: TrayItem[]): number {
  return tray.filter((entry) => !entry.matching).length;
}

export function chooseHint(drawer: DrawerRuntimeItem[], tray: TrayItem[]): DrawerRuntimeItem | null {
  const selectable = drawer.filter((item) => getBlockingItems(item, drawer).length === 0);
  if (selectable.length === 0) return null;

  const score = (item: DrawerRuntimeItem) => {
    const trayCount = countTrayType(tray, item.type);
    const reveals = drawer.filter((other) => other.layer < item.layer && overlaps(item, other)).length;
    return trayCount * 100 + reveals * 9 + item.layer;
  };

  return [...selectable].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/**
 * Safe SWAP skill: swap exactly two currently-selectable top objects.
 * Hidden stack geometry is not rewritten, so buried-item relationships remain intact.
 */
export function swapSelectable(drawer: DrawerRuntimeItem[], seed = Date.now()): DrawerRuntimeItem[] {
  const ids = getSelectableIds(drawer);
  const selectable = drawer.filter((item) => ids.has(item.id));
  if (selectable.length < 2) return drawer.map((item) => ({ ...item }));

  // Prefer two tops with the same layer so neither becomes a newly buried object
  // after the swap. This keeps the power-up predictable and much safer.
  const byLayer = new Map<number, DrawerRuntimeItem[]>();
  for (const item of selectable) {
    const group = byLayer.get(item.layer) ?? [];
    group.push(item);
    byLayer.set(item.layer, group);
  }
  const candidateGroups = [...byLayer.values()].filter((group) => group.length >= 2);
  const pool = candidateGroups.length > 0
    ? candidateGroups.sort((a, b) => b.length - a.length)[0]
    : selectable;

  let s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
  const rng = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const firstIndex = Math.floor(rng() * pool.length);
  let secondIndex = Math.floor(rng() * (pool.length - 1));
  if (secondIndex >= firstIndex) secondIndex += 1;
  const a = pool[firstIndex];
  const b = pool[secondIndex];

  return drawer.map((item) => {
    if (item.id === a.id) {
      return {
        ...item,
        x: b.x, y: b.y, rotation: b.rotation, pile: b.pile,
        visualOffsetX: b.visualOffsetX, visualOffsetY: b.visualOffsetY,
      };
    }
    if (item.id === b.id) {
      return {
        ...item,
        x: a.x, y: a.y, rotation: a.rotation, pile: a.pile,
        visualOffsetX: a.visualOffsetX, visualOffsetY: a.visualOffsetY,
      };
    }
    return { ...item };
  });
}
