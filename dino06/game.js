import { canPlay, choices, completeRow, enemyLineup, layoutFor, makeRound, opponentAt, regionName, stageById, stages } from './kuku.js';
import { cancelVoice, playEffect, preloadRound, readProblem, setAudio, unlockAudio } from './audio.js';

const el = id => document.getElementById(id);
const ui = Object.fromEntries([
  'home', 'fullscreen', 'sound', 'sound-label', 'title-screen', 'start', 'map', 'map-title',
  'cleared-count', 'stage-total', 'paths', 'map-nodes', 'map-rex', 'map-message', 'stage-list', 'play',
  'back', 'stage-title', 'lives', 'track', 'count', 'arena', 'landscape', 'rex', 'enemy', 'enemy-name',
  'prompt', 'formula', 'read', 'choose', 'answers', 'feedback', 'win', 'win-title', 'win-summary',
  'unlock', 'next', 'again', 'win-back', 'loss', 'loss-title', 'loss-summary', 'retry', 'loss-back',
].map(id => [id, el(id)]));

const STORAGE_KEY = 'tyranno-kuku-progress-v1';
const stored = load();
const cleared = new Set(stored.cleared);
let soundOn = stored.sound;
let session = null;
let transition = 0;
let lastStage = null;
let pendingUnlock = null;
let mapAnimation = null;
let mapAnimationTarget = null;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const points = [[142,490],[378,508],[663,518],[841,348],[605,343],[328,315],[133,157],[453,132],[785,115]];
const spurs = { 2:[513,578], 3:[772,557], 4:[934,428], 5:[555,420], 6:[223,412], 7:[77,226], 8:[543,65], 9:[906,182] };

function load() {
  try {
    const record = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      cleared: Array.isArray(record?.cleared) ? record.cleared.filter(id => stageById.has(id)) : [],
      sound: record?.sound !== false,
    };
  } catch {
    return { cleared: [], sound: true };
  }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ cleared: [...cleared], sound: soundOn })); }
  catch { /* The tab still tracks progress. */ }
}

function syncSound() {
  ui['sound-label'].textContent = soundOn ? 'おと ON' : 'おと OFF';
  ui.sound.setAttribute('aria-pressed', String(soundOn));
  setAudio(soundOn);
}

function imagePath(enemy, frame = 0) {
  return 'assets/' + enemy + '-' + (enemy === 'rex' && frame === 0 ? 8 : frame) + '.webp';
}

function sprite(image, source) {
  if (image.getAttribute('src') !== source) image.src = source;
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function ruby(base, reading, className = '') {
  const node = make('ruby', className, base);
  node.append(make('rt', '', reading));
  return node;
}

function modeLabel(stage) {
  return stage.mode === 'order' ? 'じゅんばん' : 'ランダム';
}

function stageHeading(stage) {
  return [stage.mode === 'mix' ? '1〜' + stage.row + 'の' : stage.row + 'の',
    ruby('段', 'だん'), '・' + modeLabel(stage)];
}

function furthestRow() {
  return [...Array(9)].reduce((row, _, index) => canPlay(stageById.get((index + 1) + '-order'), cleared) ? index + 1 : row, 1);
}

function locate(node, [x, y]) {
  node.style.left = (x / 10) + '%';
  node.style.top = (y / 6.4) + '%';
}

function routeBetween(a, b) {
  const [x, y] = a;
  const [nx, ny] = b;
  const bend = (y + ny) / 2;
  return 'M ' + x + ' ' + y + ' C ' + x + ' ' + bend + ', ' + nx + ' ' + bend + ', ' + nx + ' ' + ny;
}

function drawPath(from, to, kind) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', routeBetween(from, to));
  path.setAttribute('class', kind);
  ui.paths.append(path);
  return path;
}

function renderStages(row, mixOnly = false) {
  ui['stage-list'].replaceChildren();
  const header = make('div', 'chapter-title');
  const title = make('h3');
  title.append(mixOnly ? '1〜' + row + 'の' : row + 'の', ruby('段', 'だん'));
  const note = make('p', '', mixOnly ? 'ランダムで ふくしゅう' : regionName(row));
  header.append(title, note);
  ui['stage-list'].append(header);
  for (const stage of stages.filter(item => item.row === row && (item.mode === 'mix') === mixOnly)) {
    const button = make('button', 'stage');
    button.type = 'button';
    button.dataset.stage = stage.id;
    button.disabled = !canPlay(stage, cleared);
    const done = cleared.has(stage.id);
    button.classList.toggle('is-done', done);
    const lineup = enemyLineup(stage);
    const image = make('img');
    image.src = imagePath(lineup.boss.enemy);
    image.alt = '';
    image.dataset.variant = lineup.boss.variant || '';
    const copy = make('span', 'stage-copy');
    copy.append(make('strong', '', modeLabel(stage)), make('small', '', 'ボス ' + lineup.boss.name));
    const state = make('span', 'stage-state', done ? '★' : button.disabled ? '🔒' : 'あそぶ');
    if (done) state.setAttribute('aria-label', 'クリア');
    button.append(image, copy, state);
    button.addEventListener('click', () => start(stage));
    ui['stage-list'].append(button);
  }
}

function selectNode(row, mix, button) {
  for (const marker of ui['map-nodes'].querySelectorAll('button')) marker.setAttribute('aria-pressed', String(marker === button));
  renderStages(row, mix);
  locate(ui['map-rex'], mix ? spurs[row] : points[row-1]);
}

function renderMap(selected, animateTo) {
  ui['cleared-count'].textContent = cleared.size;
  ui['stage-total'].textContent = ' / ' + stages.length + ' クリア';
  ui.paths.replaceChildren();
  ui['map-nodes'].replaceChildren();
  const mainButtons = [];
  const routePaths = [];
  for (const [i, point] of points.entries()) {
    const row = i + 1;
    const available = canPlay(stageById.get(row + '-order'), cleared) && row !== animateTo;
    if (i > 0) routePaths[i] = drawPath(points[i - 1], point, available ? 'main-path open' : 'main-path');
    if (row > 1) {
      const mix = stageById.get(row + '-mix');
      const open = canPlay(mix, cleared);
      drawPath(point, spurs[row], open ? 'side-path open' : 'side-path');
      const side = make('button', 'map-node side-node', open ? (cleared.has(mix.id) ? '★' : '↺') : '🔒');
      side.type = 'button';
      side.disabled = !open;
      side.setAttribute('aria-label', '1から' + row + 'の段ランダム' + (open ? '' : '、かぎ'));
      side.setAttribute('aria-pressed', 'false');
      locate(side, spurs[row]);
      side.addEventListener('click', () => selectNode(row, true, side));
      ui['map-nodes'].append(side);
    }
    const stars = Number(cleared.has(row + '-order')) + Number(cleared.has(row + '-shuffle'));
    const button = make('button', 'map-node main-node');
    button.type = 'button';
    button.disabled = !available;
    button.dataset.row = row;
    button.setAttribute('aria-label', row + 'の段 ' + regionName(row) + (available ? '' : '、かぎ'));
    button.setAttribute('aria-pressed', 'false');
    button.append(make('strong', '', String(row)), make('span', 'node-state', available ? '★'.repeat(stars) : '🔒'));
    locate(button, point);
    button.addEventListener('click', () => selectNode(row, false, button));
    ui['map-nodes'].append(button);
    mainButtons.push(button);
  }
  selectNode(selected, false, mainButtons[selected - 1]);
  if (animateTo) {
    const path = routePaths[animateTo - 1];
    const target = mainButtons[animateTo - 1];
    const length = path.getTotalLength();
    const began = performance.now() + 220;
    mapAnimationTarget = animateTo;
    const advance = now => {
      const fraction = motion.matches ? 1 : Math.min(1, Math.max(0, (now - began) / 1120));
      const { x, y } = path.getPointAtLength(length * fraction);
      locate(ui['map-rex'], [x, y]);
      if (fraction < 1) { mapAnimation = requestAnimationFrame(advance); return; }
      mapAnimation = mapAnimationTarget = null;
      target.disabled = false;
      target.setAttribute('aria-label', animateTo + 'の段 ' + regionName(animateTo));
      target.querySelector('.node-state').textContent = '';
      target.classList.add('just-opened');
      path.classList.add('open');
      selectNode(animateTo, false, target);
      ui['map-message'].textContent = animateTo + 'の段がひらいたよ！';
    };
    mapAnimation = requestAnimationFrame(advance);
  }
}

function stopRound() {
  clearTimeout(transition);
  cancelVoice();
  if (mapAnimation !== null) {
    cancelAnimationFrame(mapAnimation);
    mapAnimation = mapAnimationTarget = null;
  }
}

function screen(name) {
  ui['title-screen'].hidden = name !== 'title';
  ui.map.hidden = name !== 'map';
  ui.play.hidden = name !== 'play';
  document.body.classList.toggle('battling', name === 'play');
  window.scrollTo(0, 0);
}

function titleScreen() {
  stopRound();
  session = null;
  screen('title');
  ui.start.focus({ preventScroll: true });
}

function mapScreen() {
  const interrupted = mapAnimationTarget;
  stopRound();
  session = null;
  ui.win.hidden = ui.loss.hidden = true;
  screen('map');
  const target = pendingUnlock || interrupted;
  pendingUnlock = null;
  renderMap(target ? target - 1 : (lastStage?.row || furthestRow()), target);
  ui['map-title'].focus({ preventScroll: true });
}

function preload(stage, lineup, round) {
  const paths = [
    'assets/' + stage.scene + '.webp',
    ...Array.from({length: 10}, (_, frame) => 'assets/rex-' + frame + '.webp'),
    ...[...lineup.initial, lineup.boss].flatMap(item => [0, 1, 2].map(frame => imagePath(item.enemy, frame))),
  ];
  for (const path of paths) {
    const image = new Image();
    image.src = path;
  }
  preloadRound(round);
}

function start(stage) {
  if (!stage || !canPlay(stage, cleared) || (mapAnimationTarget && stage.row >= mapAnimationTarget)) return;
  stopRound();
  unlockAudio();
  const round = makeRound(stage);
  const lineup = enemyLineup(stage);
  session = {
    stage, round, lineup, index: 0, hearts: 3, phase: 'run',
    phaseStart: performance.now(), offset: 0, opponent: null, solved: false,
  };
  lastStage = stage;
  preload(stage, lineup, round);
  ui.win.hidden = ui.loss.hidden = true;
  screen('play');
  ui['stage-title'].replaceChildren(...stageHeading(stage));
  const { mirror, slope } = layoutFor(stage);
  ui.arena.dataset.mirror = String(mirror);
  ui.arena.dataset.slope = slope;
  ui.landscape.style.backgroundImage = 'url("assets/' + (lineup.boss.enemy === 'mosa' ? 'shore' : stage.scene) + '.webp")';
  ui.track.replaceChildren(...round.map(() => make('i')));
  ui.lives.replaceChildren(...Array.from({ length: 3 }, () => make('span', '', '♥')));
  ui.back.focus({ preventScroll: true });
  travel(960);
}

function phase(name) {
  session.phase = name;
  session.phaseStart = performance.now();
  ui.arena.dataset.phase = name;
}

function progress() {
  const { index, round, hearts } = session;
  ui.count.textContent = index + ' / ' + round.length;
  for (const [i, item] of [...ui.track.children].entries()) item.classList.toggle('done', i < index);
  for (const [i, item] of [...ui.lives.children].entries()) item.classList.toggle('empty', i >= hearts);
  ui.lives.setAttribute('aria-label', 'のこりハート ' + hearts);
}

function setOpponent() {
  const foe = opponentAt(session.lineup, session.index, session.round.length);
  session.opponent = foe;
  ui.enemy.alt = foe.name;
  ui.enemy.dataset.variant = foe.variant || '';
  ui.arena.dataset.boss = String(Boolean(foe.boss));
  ui.arena.dataset.foeRex = String(foe.enemy === 'rex');
  ui['enemy-name'].replaceChildren();
  if (foe.boss) ui['enemy-name'].append(make('b', 'boss-tag', 'ボス'), ' ');
  ui['enemy-name'].append(foe.name);
  sprite(ui.enemy, imagePath(foe.enemy));
}

function travel(delay) {
  progress();
  setOpponent();
  phase('run');
  ui.prompt.hidden = ui.choose.hidden = true;
  ui.feedback.textContent = '';
  transition = setTimeout(ask, motion.matches ? 180 : delay);
}

function displayFormula(question, solved = false) {
  const result = solved ? ruby(question.value, question.ending, 'missing') : make('span', 'missing', '？');
  ui.formula.replaceChildren(ruby(question.a + ' × ' + question.b + ' ＝', question.prefix), ' ', result);
}

function ask() {
  const question = session.round[session.index];
  phase('ask');
  displayFormula(question);
  ui.feedback.textContent = '';
  ui.answers.replaceChildren();
  for (const value of choices(question)) {
    const button = make('button', '', value);
    button.type = 'button';
    button.addEventListener('click', () => void answer(value, button, question));
    ui.answers.append(button);
  }
  ui.read.disabled = false;
  ui.prompt.hidden = ui.choose.hidden = false;
  if (session.keyboard) ui.answers.firstElementChild.focus({ preventScroll: true });
  void readProblem(question);
}

function lose() {
  phase('defeated');
  ui.prompt.hidden = ui.choose.hidden = true;
  ui['loss-summary'].textContent = session.index + 'もん せいかい。もういちど いどもう！';
  ui.loss.hidden = false;
  ui['loss-title'].focus();
}

async function answer(value, button, question) {
  if (session?.phase !== 'ask' || button.disabled) return;
  const current = session;
  session.keyboard = button.matches(':focus-visible');
  if (value !== question.value) {
    cancelVoice();
    session.hearts--;
    progress();
    phase('ouch');
    button.classList.add('miss');
    button.disabled = true;
    ui.read.disabled = true;
    ui.feedback.textContent = 'ブブー！';
    void playEffect('incorrect');
    transition = setTimeout(() => {
      if (current !== session) return;
      if (!session.hearts) { lose(); return; }
      phase('ask');
      ui.read.disabled = false;
      ui.feedback.textContent = 'もういちど えらぼう！';
      if (session.keyboard) ui.answers.querySelector('button:not(:disabled)')?.focus();
    }, 660);
    return;
  }

  phase('read-correct');
  ui.read.disabled = true;
  displayFormula(question, true);
  button.classList.add('correct');
  for (const choice of ui.answers.children) choice.disabled = true;
  ui.feedback.textContent = 'せいかい！';
  await readProblem(question, true);
  if (current !== session || session.phase !== 'read-correct') return;
  session.index++;
  progress();
  const stagger = current.opponent.boss && session.index === session.round.length - 1;
  phase(stagger ? 'stagger' : 'hit');
  void playEffect('correct');
  setTimeout(() => { if (current === session && ['hit','stagger'].includes(session.phase)) void playEffect('hit'); }, 285);
  transition = setTimeout(() => {
    if (session.index === session.round.length) finish();
    else if (stagger) ask();
    else travel(540);
  }, motion.matches ? 510 : 770);
}

function finish() {
  const { stage, round, hearts } = session;
  const rowWasDone = completeRow(stage.row, cleared);
  phase('victory');
  cleared.add(stage.id);
  save();
  void playEffect('win');
  ui.prompt.hidden = ui.choose.hidden = true;
  ui['win-summary'].textContent = round.length + 'もん せいかい！' + (hearts === 3 ? ' ぜんぶ いっぱつクリア！' : '');
  ui.unlock.replaceChildren();
  const unlocked = !rowWasDone && completeRow(stage.row, cleared);
  ui.next.hidden = !unlocked || stage.row === 9;
  if (!ui.next.hidden) {
    pendingUnlock = stage.row + 1;
    ui.unlock.append(pendingUnlock + 'の', ruby('段', 'だん'), 'がひらいたよ！');
  }
  if (unlocked && stage.row > 1) {
    if (ui.unlock.childNodes.length) ui.unlock.append(make('br'));
    ui.unlock.append('1〜' + stage.row + 'の', ruby('段', 'だん'), 'ランダムもひらいたよ！');
  }
  ui.win.hidden = false;
  ui['win-title'].focus();
}

function animate(time) {
  if (session) {
    const { phase: state, phaseStart, opponent } = session;
    const delta = session.frameTime ? Math.min(45, time - session.frameTime) : 0;
    session.frameTime = time;
    const elapsed = Math.max(0, time - phaseStart);
    let frame = 8;
    if (!motion.matches && state === 'run') {
      const direction = ui.arena.dataset.mirror === 'true' ? 1 : -1;
      session.offset += delta * .25 * direction;
      frame = Math.floor(elapsed / 92) % 4;
    } else if (state === 'hit' || state === 'stagger') {
      frame = 4 + Math.min(3, Math.floor(elapsed / 125));
    } else if (state === 'ouch' || state === 'defeated') {
      frame = state === 'defeated' ? 11 : 10;
    } else if (state === 'victory') {
      frame = 9;
    }
    ui.landscape.style.backgroundPositionX = session.offset + 'px';
    sprite(ui.rex, 'assets/rex-' + frame + '.webp');
    if (opponent) sprite(ui.enemy, imagePath(opponent.enemy, ['hit','stagger','ouch'].includes(state) ? 2 : 0));
  }
  requestAnimationFrame(animate);
}

ui.home.addEventListener('click', titleScreen);
ui.start.addEventListener('click', () => { unlockAudio(); mapScreen(); });
for (const id of ['back', 'win-back', 'loss-back', 'next']) ui[id].addEventListener('click', mapScreen);
for (const id of ['again', 'retry']) ui[id].addEventListener('click', () => start(lastStage));
ui.next.textContent = '地図でつぎへ';
ui.read.addEventListener('click', () => {
  if (session?.phase !== 'ask') return;
  unlockAudio();
  void readProblem(session.round[session.index]);
});
ui.sound.addEventListener('click', () => {
  soundOn = !soundOn;
  save();
  syncSound();
  if (soundOn) unlockAudio();
  if (soundOn && session?.phase === 'ask') void readProblem(session.round[session.index]);
});
if (document.fullscreenEnabled) {
  ui.fullscreen.hidden = false;
  ui.fullscreen.addEventListener('click', () => {
    const operation = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    operation.catch(() => {});
  });
}
ui.play.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || session?.phase !== 'ask') return;
  if (/^[1-3]$/.test(event.key)) {
    const button = ui.answers.children[Number(event.key) - 1];
    if (!button.disabled) {
      button.focus({ preventScroll: true });
      button.click();
      event.preventDefault();
    }
  }
});

syncSound();
requestAnimationFrame(animate);
