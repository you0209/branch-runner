// ============================================================
// ui.js — レンダリング & HUD
// ============================================================

const LANE_H   = 80;   // 1レーンの高さ(px)
const PLAYER_X = 90;   // プレイヤーの固定X座標
const GAME_W   = 660;  // ゲームエリア幅
const OBJ_CY   = 22;   // オブジェクト中心Y（レーン上端からのオフセット）

// ---- レーン初期化 ----------------------------------------

function initLanes() {
  const area = document.getElementById('game-area');
  area.innerHTML = '';

  BRANCHES.forEach((b, i) => {
    const row = document.createElement('div');
    row.className = 'lane-row';
    row.id = `row-${i}`;
    row.style.top = (i * LANE_H) + 'px';
    row.style.borderLeftColor = b.color;

    const label = document.createElement('div');
    label.className = 'lane-label';
    label.textContent = b.label;
    label.style.color = b.color;
    row.appendChild(label);

    // 地面ライン
    const ground = document.createElement('div');
    ground.className = 'lane-ground';
    row.appendChild(ground);

    area.appendChild(row);
  });

  renderPlayer();
}

// ---- プレイヤー ----------------------------------------

let _playerEl = null;

function renderPlayer() {
  if (_playerEl) _playerEl.remove();

  const area = document.getElementById('game-area');
  _playerEl = document.createElement('div');
  _playerEl.className = 'player' + (isInvincible() ? ' invincible' : '');
  _playerEl.textContent = '🏃';
  _playerEl.style.left = PLAYER_X + 'px';
  _playerEl.style.top  = (State.currentLane * LANE_H + OBJ_CY) + 'px';
  area.appendChild(_playerEl);

  // レーンのアクティブ表示
  BRANCHES.forEach((b, i) => {
    const row = document.getElementById(`row-${i}`);
    if (row) row.classList.toggle('lane-active', i === State.currentLane);
  });
}

// ---- 障害物 & 収集物 ----------------------------------------

function renderObjects() {
  document.querySelectorAll('.obstacle, .collectible').forEach(e => e.remove());

  const area = document.getElementById('game-area');

  State.obstacles.forEach(o => {
    const el = document.createElement('div');
    el.className = 'obstacle' + (isFrozen() ? ' frozen' : '');
    el.textContent = OBSTACLE_TYPES[o.type].emoji;
    el.style.left = o.x + 'px';
    el.style.top  = (o.lane * LANE_H + OBJ_CY) + 'px';
    area.appendChild(el);
  });

  State.collectibles.forEach(c => {
    const el = document.createElement('div');
    el.className = 'collectible';
    el.textContent = COLLECTIBLE_TYPES[c.type].emoji;
    el.style.left = c.x + 'px';
    el.style.top  = (c.lane * LANE_H + OBJ_CY) + 'px';
    area.appendChild(el);
  });
}

// ---- スクロール背景 ----------------------------------------

let _bgOffset = 0;

function updateBackground() {
  if (!isFrozen()) _bgOffset = (_bgOffset + getCurrentSpeed()) % 60;
  const area = document.getElementById('game-area');
  area.style.backgroundPositionX = `-${_bgOffset}px`;
}

// ---- HUD ----------------------------------------

function updateHUD() {
  document.getElementById('hud-dist').textContent  = Math.floor(State.distance) + 'm';
  document.getElementById('hud-score').textContent = State.score;
  document.getElementById('hud-branch').textContent = BRANCHES[State.currentLane].label;
  document.getElementById('hud-branch').style.color = BRANCHES[State.currentLane].color;
  document.getElementById('hud-lives').textContent  = '❤️'.repeat(State.lives) + '🖤'.repeat(Math.max(0, 3 - State.lives));

  const pct = Math.min(100, (State.distance / 3000) * 100);
  document.getElementById('dist-fill').style.width = pct + '%';

  const speedLabel = document.getElementById('hud-speed');
  if (speedLabel) {
    speedLabel.textContent = 'x' + getCurrentSpeed().toFixed(1);
    speedLabel.style.color = isBoost() ? '#e3b341' : '#7d8590';
  }

  // クールダウンバッジ
  ['stash', 'commit', 'rebase'].forEach(cmd => {
    const badge = document.getElementById(`cd-${cmd}`);
    if (!badge) return;
    const rem = State.cooldowns[cmd] - Date.now();
    if (rem > 0) {
      badge.textContent = `${Math.ceil(rem / 1000)}s`;
      badge.className = 'cd-badge cd-busy';
    } else {
      badge.textContent = 'READY';
      badge.className = 'cd-badge cd-ready';
    }
  });
}

// ---- コマンドパネル ----------------------------------------

function initCommandPanel() {
  const ul = document.getElementById('cmd-list');
  ul.innerHTML = '';
  COMMANDS_INFO.forEach(info => {
    const li = document.createElement('li');
    li.className = 'cmd-item';

    const codeEl = document.createElement('code');
    codeEl.textContent = info.cmd;
    const descEl = document.createElement('span');
    descEl.textContent = info.desc;
    li.appendChild(codeEl);
    li.appendChild(descEl);

    if (info.key) {
      const badge = document.createElement('span');
      badge.id = `cd-${info.key}`;
      badge.className = 'cd-badge cd-ready';
      badge.textContent = 'READY';
      li.appendChild(badge);
    }
    ul.appendChild(li);
  });
}

// ---- ゲームログ ----------------------------------------

function gameLog(text, type = 'info') {
  const log = document.getElementById('game-log');
  const el = document.createElement('div');
  el.className = `glog glog-${type}`;
  el.textContent = text;
  log.prepend(el);
  while (log.children.length > 12) log.removeChild(log.lastChild);
}

// ---- エフェクト ----------------------------------------

function flashRow(laneIndex, color) {
  const row = document.getElementById(`row-${laneIndex}`);
  if (!row) return;
  row.style.backgroundColor = color + '44';
  setTimeout(() => row.style.backgroundColor = '', 300);
}

function showMilestoneBanner(dist) {
  const el = document.getElementById('milestone-banner');
  if (!el) return;
  el.textContent = `🎉 ${Math.floor(dist)}m 突破！`;
  el.classList.remove('hidden');
  el.classList.add('banner-pop');
  setTimeout(() => { el.classList.add('hidden'); el.classList.remove('banner-pop'); }, 2000);
}

function showBoostEffect(active) {
  const area = document.getElementById('game-area');
  area.classList.toggle('boost-overlay', active);
}

// ---- オーバーレイ ----------------------------------------

function showGameOver() {
  if (State.score > State.highScore) State.highScore = State.score;

  document.getElementById('overlay-icon').textContent = '💀';
  document.getElementById('overlay-title').textContent = 'GAME OVER';
  document.getElementById('overlay-sub').textContent = 'バグに捕まってしまいました...';
  document.getElementById('overlay-dist').textContent = `走行距離: ${Math.floor(State.distance)}m`;
  document.getElementById('overlay-score').textContent = `スコア: ${State.score}`;
  document.getElementById('overlay-hi').textContent = `ハイスコア: ${State.highScore}`;
  _fillLearnedCmds();
  document.getElementById('overlay').classList.remove('hidden');
}

function _fillLearnedCmds() {
  const ul = document.getElementById('overlay-cmds');
  ul.innerHTML = '';
  const descs = {
    'git checkout': 'ブランチを切り替えてレーン移動',
    'git stash':    '一時退避→無敵状態',
    'git commit':   '変更を固定→障害物フリーズ',
    'git rebase':   'コミット履歴整理→スピードアップ',
  };
  State.learnedCommands.forEach(cmd => {
    const li = document.createElement('li');
    li.innerHTML = `<code>${cmd}</code><span>${descs[cmd] || ''}</span>`;
    ul.appendChild(li);
  });
}

// ---- 全体描画 ----------------------------------------

function renderAll() {
  renderObjects();
  renderPlayer();
  updateBackground();
  updateHUD();
}
