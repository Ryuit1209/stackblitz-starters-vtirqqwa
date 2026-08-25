import { existsSync, readFileSync } from 'node:fs';
import { LEVELS } from '../src/data/levels';
import { toRuntimeItems } from '../src/game/gameLogic';
import { DRAWER_POWER_ORDER } from '../src/game/drawerPowerUps';
import { calcFamilyRanking, calcRanking, createLeague, TIERS } from '../src/game/league';

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

assert(LEVELS.length === 500, `Expected 500 stages, got ${LEVELS.length}`);

const seenPowers = new Set<string>();
for (const level of LEVELS) {
  const runtime = toRuntimeItems(level);
  assert(runtime.length === level.items.length, `Level ${level.id}: item count changed`);

  const sourceTypes = level.items.map((item) => item.type).join(',');
  const runtimeTypes = runtime.map((item) => item.type).join(',');
  assert(sourceTypes === runtimeTypes, `Level ${level.id}: matching types changed`);

  const powerItems = runtime.filter((item) => item.powerUp);
  const expected = level.id < 4 ? 0 : level.id >= 250 ? 3 : level.id >= 81 ? 2 : 1;
  assert(powerItems.length === Math.min(expected, runtime.length), `Level ${level.id}: wrong power count`);
  for (const item of powerItems) {
    assert(DRAWER_POWER_ORDER.includes(item.powerUp!), `Level ${level.id}: invalid power`);
    seenPowers.add(item.powerUp!);
  }

  const counts = new Map<string, number>();
  for (const item of runtime) counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
  for (const [type, count] of counts) {
    assert(count % 3 === 0, `Level ${level.id}: ${type} no longer forms triples`);
  }
}

assert(DRAWER_POWER_ORDER.every((power) => seenPowers.has(power)), 'Not every power appears in the campaign');

const stageBands = [
  LEVELS.slice(0, 50),
  LEVELS.slice(100, 150),
  LEVELS.slice(250, 300),
  LEVELS.slice(450, 500),
];
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
const bandDifficulty = stageBands.map((band) => average(band.map((level) => level.difficulty)));
const bandItems = stageBands.map((band) => average(band.map((level) => level.items.length)));
for (let index = 1; index < bandDifficulty.length; index += 1) {
  assert(bandDifficulty[index] > bandDifficulty[index - 1], `Stage difficulty band ${index + 1} did not rise`);
  assert(bandItems[index] > bandItems[index - 1], `Stage item load band ${index + 1} did not rise`);
}
assert(Math.max(...LEVELS.slice(80).map((level) => Math.max(...level.items.map((item) => item.layer + 1)))) === 5, 'Late stages lost the five-layer cap');
assert(LEVELS.slice(194).some((level) => (level.drawerCount ?? 1) === 3), 'Late stages lost three-drawer challenges');

const expectedFamilies = ['iron', 'bronze', 'silver', 'gold', 'platinum', 'diamond', 'master', 'challenger'];
assert(TIERS.length === 22, `Expected 22 league tiers, got ${TIERS.length}`);
assert(expectedFamilies.every((family) => TIERS.some((tier) => tier.id.startsWith(family))), 'A league family is missing');
for (let index = 1; index < TIERS.length; index += 1) {
  assert(TIERS[index].difficulty > TIERS[index - 1].difficulty, `League difficulty did not rise at ${TIERS[index].name}`);
}

const fixedNow = Date.UTC(2026, 7, 24, 6, 0, 0);
const familyTargetAverages = expectedFamilies.map((family) => {
  const familyTiers = TIERS.filter((tier) => tier.id.startsWith(family));
  return average(familyTiers.flatMap((tier, index) => {
    const league = createLeague(tier.id, fixedNow + index * 101, 0.55);
    assert(league.bots.length === 49, `${tier.name}: bot count changed`);
    return league.bots.map((bot) => bot.targetScore);
  }));
});
for (let index = 1; index < familyTargetAverages.length; index += 1) {
  assert(familyTargetAverages[index] > familyTargetAverages[index - 1], `Average bot target did not rise for ${expectedFamilies[index]}`);
}

const independenceLeague = createLeague('bronze-i', fixedNow, 0.55);
const botScoresLowUser = calcRanking({ ...independenceLeague, userScore: 0 }, fixedNow + 12 * 60 * 60_000)
  .filter((entry) => !entry.isUser)
  .map((entry) => `${entry.id}:${entry.score}`)
  .sort();
const botScoresHighUser = calcRanking({ ...independenceLeague, userScore: 999 }, fixedNow + 12 * 60 * 60_000)
  .filter((entry) => !entry.isUser)
  .map((entry) => `${entry.id}:${entry.score}`)
  .sort();
assert(botScoresLowUser.join('|') === botScoresHighUser.join('|'), 'Bots started reading the live user score');

const familyLeague = createLeague('bronze-i', fixedNow, 0.55);
const familyRanking = calcFamilyRanking(familyLeague, [
  { userId: 'player-me', nickname: '나', role: 'host', score: 41, scoreReachedAt: fixedNow + 1000 },
  { userId: 'player-mom', nickname: '엄마', role: 'family', score: 47, scoreReachedAt: fixedNow + 2000 },
], 'player-me', fixedNow + 12 * 60 * 60_000);
assert(familyRanking.length === 50, `Family league size changed to ${familyRanking.length}`);
assert(familyRanking.filter((entry) => entry.isFamily).length === 2, 'Family league lost a real player');
assert(familyRanking.filter((entry) => !entry.isFamily).length === 48, 'Family league did not replace exactly one bot');
assert(familyRanking.find((entry) => entry.isUser)?.name === '나', 'Family league cannot identify the current device');
assert(familyRanking.some((entry) => entry.isFamily && !entry.isUser && entry.name === '엄마'), 'Mom is missing from the shared ranking');

const openingSource = readFileSync('src/components/DresserOpening.tsx', 'utf8');
assert(openingSource.includes('const onFinishedRef = useRef(onFinished)'), 'Opening callback is not render-stable');
assert(!openingSource.includes('[onFinished, level.id]'), 'Opening timer can still restart on every parent render');
assert(openingSource.includes('className="dresser-opening__skip"'), 'Opening scene lost its manual escape hatch');

const boardSource = readFileSync('src/components/GameBoard.tsx', 'utf8');
const itemSource = readFileSync('src/components/DrawerItem.tsx', 'utf8');
const realisticItemSource = readFileSync('src/components/RealisticItemImage.tsx', 'utf8');
const traySource = readFileSync('src/components/StorageTray.tsx', 'utf8');
const introSource = readFileSync('src/components/StageFeatureIntro.tsx', 'utf8');
const styles = readFileSync('src/index.css', 'utf8');
assert(boardSource.includes('data-renderer="photo"'), 'Drawer no longer declares the photo renderer');
assert(!boardSource.includes('drawer-stage-camera') && !boardSource.includes('open-drawer-wall--back'), 'CSS 3D scene is still active');
assert(itemSource.includes('RealisticItemImage') && !itemSource.includes('drawer-object__depth--'), 'Drawer items are not using flat realistic photos');
assert(itemSource.includes('width: hitW') && itemSource.includes('height: hitH'), 'Logical item hit boxes changed');
assert(traySource.includes('RealisticItemImage') && introSource.includes('RealisticItemImage'), 'Photo items are inconsistent outside the drawer');
assert(styles.includes('v8.5: photoreal photo mode') && styles.includes('--drawer-photo'), 'Photoreal drawer styles are missing');

const photoItemIds = ['sock', 'key', 'glasses', 'wallet', 'mug', 'perfume', 'comb', 'book', 'plant', 'remote', 'lipstick', 'accessory'];
const photoDrawerIds = ['walnut', 'oak', 'cream', 'sage', 'rose', 'charcoal'];
for (const id of photoItemIds) {
  assert(existsSync(`public/items-realistic/${id}.webp`), `Missing realistic item photo: ${id}`);
  assert(realisticItemSource.includes(`/items-realistic/${id}.webp`), `Realistic item map is missing ${id}`);
}
for (const id of photoDrawerIds) {
  assert(existsSync(`public/drawers-realistic/${id}.webp`), `Missing realistic drawer photo: ${id}`);
  assert(styles.includes(`/drawers-realistic/${id}.webp`), `Drawer photo style is missing ${id}`);
}

console.log(
  `v8.5.0 validation passed: ${photoItemIds.length} realistic items + ${photoDrawerIds.length} photographed drawers, flat stable hit boxes, opening timer stable, ${LEVELS.length} stages, 2 family players + 48 bots, powers ${[...seenPowers].join(', ')}, `
  + `stage difficulty ${bandDifficulty.map((value) => value.toFixed(1)).join(' < ')}, `
  + `league targets ${familyTargetAverages.map((value) => value.toFixed(1)).join(' < ')}.`,
);
