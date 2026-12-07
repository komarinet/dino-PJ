const factors = ['', 'いち', 'に', 'さん', 'し', 'ご', 'ろく', 'しち', 'はち', 'く'];
const heads = [...factors];
heads[1] = 'いん';
const fused = new Map([
  ['2-2', 'ににん'], ['3-3', 'さざん'], ['3-6', 'さぶろく'],
  ['3-8', 'さんぱ'], ['4-8', 'しは'], ['5-8', 'ごは'], ['5-9', 'ごっく'],
  ['6-8', 'ろくは'], ['6-9', 'ろっく'], ['7-8', 'しちは'],
  ['8-8', 'はっぱ'], ['8-9', 'はっく'],
]);

function productReading(value) {
  if (value < 10) return factors[value];
  const tens = Math.floor(value / 10);
  return (tens > 1 ? factors[tens] : '') + 'じゅう' + (factors[value % 10] || '');
}

export function problem(a, b) {
  const value = a * b;
  const spoken = fused.get(a + '-' + b) || heads[a] + factors[b];
  const prefix = spoken + (value < 10 ? 'が' : '');
  return { a, b, value, prefix, ending: productReading(value) };
}

const enemies = [
  ['small','コエロフィシス'], ['compy','コンプソグナトゥス'], ['pachy','パキケファロサウルス'],
  ['raptor','ヴェロキラプトル'], ['ovi','オヴィラプトル'], ['stego','ステゴサウルス'],
  ['armor','アンキロサウルス'], ['dilo','ディロフォサウルス'], ['trike','トリケラトプス'],
  ['para','パラサウロロフス'], ['iguano','イグアノドン'], ['kentro','ケントロサウルス'],
  ['bary','バリオニクス'], ['spino','スピノサウルス'], ['cerato','ケラトサウルス'],
  ['theri','テリジノサウルス'], ['allo','アロサウルス'], ['mosa','モササウルス'],
  ['carno','カルノタウルス'], ['giga','ギガノトサウルス'], ['rex','ティラノサウルス'],
  ['trike','きんのトリケラトプス','gold'], ['stego','みどりのステゴサウルス','leaf'],
  ['spino','あおのスピノサウルス','ice'], ['carno','ほのおのカルノタウルス','fire'],
  ['giga','よるのギガノトサウルス','night'],
];
const scenes = ['valley', 'forest', 'badlands', 'wetlands', 'forest', 'shore', 'ash', 'badlands', 'ash'];

export const stages = [];
for (let row = 1; row <= 9; row++) {
  const modes = row === 1 ? ['order','shuffle'] : ['order','shuffle','mix'];
  for (const mode of modes) {
    const [enemy, name, variant] = enemies[stages.length];
    stages.push({ id: row + '-' + mode, row, mode, enemy, name, variant, scene: enemy === 'mosa' ? 'shore' : scenes[row - 1] });
  }
}
export const stageById = new Map(stages.map(stage => [stage.id, stage]));
export const completeRow = (row, cleared) => cleared.has(row + '-order') && cleared.has(row + '-shuffle');
export function canPlay(stage, cleared) {
  for (let row = 1; row < stage.row; row++) {
    if (!completeRow(row, cleared)) return false;
  }
  return stage.mode !== 'mix' || completeRow(stage.row, cleared);
}

export function shuffle(values, random = Math.random) {
  const items = [...values];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
const allFactors = factors.slice(1).map((_, index) => index + 1);
export function makeRound(stage, random = Math.random) {
  const rowProblems = row => allFactors.map(b => problem(row, b));
  if (stage.mode === 'order') return rowProblems(stage.row);
  if (stage.mode === 'shuffle') return shuffle(rowProblems(stage.row), random);
  const rows = allFactors.slice(0, stage.row).map(row => shuffle(rowProblems(row), random));
  const required = rows.map(row => row.shift());
  const extra = shuffle(rows.flat(), random).slice(0, 9 - required.length);
  return shuffle([...required, ...extra], random);
}
export function choices(question, random = Math.random) {
  const { a, b, value } = question;
  const neighbors = new Set([value]);
  for (const distance of shuffle([-1, 1, -2, 2], random)) {
    const adjacent = b + distance;
    if (adjacent >= 1 && adjacent <= 9) neighbors.add(a * adjacent);
    if (neighbors.size === 3) break;
  }
  return shuffle(neighbors, random);
}

// For each region, the other modes change the order and the final rival.
const regionRivals = [
  ['small','pachy','raptor','carno'],
  ['compy','ovi','dilo','cerato'],
  ['armor','kentro','pachy','stego'],
  ['para','iguano','armor','trike'],
  ['small','bary','raptor','spino'],
  ['ovi','dilo','cerato','allo'],
  ['bary','iguano','spino','mosa'],
  ['stego','trike','kentro','theri'],
  ['raptor','cerato','carno','giga'],
];
const species = new Map(enemies.filter(([, , variant]) => !variant).map(
  ([enemy, name]) => [enemy, { enemy, name }],
));
const terrainNames = ['たまごの谷','こもれびの森','赤い岩山','しずかな沼','とげの谷','風の海岸','ふるえる岬','夕焼けの峡谷','火の山'];
export const regionName = row => terrainNames[row - 1];

export function layoutFor(stage) {
  const mirror = (stage.row + (stage.mode === 'shuffle' ? 1 : 0)) % 2 === 0;
  const slopes = ['up','down','up','flat','down','flat','down','up','up'];
  return { mirror, slope: slopes[stage.row - 1] };
}

export function enemyLineup(stage) {
  const pool = regionRivals[stage.row - 1];
  let boss = pool[3];
  if (stage.mode === 'shuffle') boss = pool[2];
  if (stage.mode === 'mix') boss = stage.enemy;
  const bossArt = stage.enemy === boss && stage.variant
    ? { enemy: boss, name: stage.name, variant: stage.variant, boss: true }
    : { ...species.get(boss), boss: true };
  const initial = [stage.enemy, ...pool, ...regionRivals[stage.row % 9]]
    .filter((id, index, all) => id !== boss && all.indexOf(id) === index)
    .slice(0, 3)
    .map(id => species.get(id));
  return { initial, boss: bossArt };
}

export function opponentAt(lineup, index, length) {
  return index >= length - 2 ? lineup.boss : lineup.initial[index % lineup.initial.length];
}
