// ============================================================
// game.js — ゲームループ・物理・アクション
// ============================================================

const TICK_MS  = 50;
const SPAWN_X  = GAME_W + 60;
const PLAYER_HIT_W = 30;  // 当たり判定の幅

let _intervalId = null;

// ---- 起動 / リセット ----------------------------------------

function startGame() {
  Object.assign(State, {
    running: true, over: false,
    currentLane: 0, lives: 3, score: 0, distance: 0, speed: 3.5,
    obstacles: [], collectibles: [],
    invincibleUntil: 0, frozenUntil: 0, boostUntil: 0,
    ticker: 0, spawnTimer: 0, milestoneNext: 300,
    cooldowns: { stash: 0, commit: 0, rebase: 0 },
    learnedCommands: new Set(['git checkout']),
    commandHistory: [], historyIndex: -1,
    _nextId: 1,
  });

  initLanes();
  initCommandPanel();
  enableTerminal();

  clearInterval(_intervalId);
  _intervalId = setInterval(tick, TICK_MS);
}

function stopGame() {
  clearInterval(_intervalId);
  _intervalId = null;
  State.running = false;
}

// ---- メインループ ----------------------------------------

function tick() {
  State.ticker++;

  if (!isFrozen()) {
    moveObjects();
    State.distance += 0.4;
  }

  checkCollisions();
  spawnObjects();
  updateSpeed();
  checkMilestone();
  renderAll();
}

// ---- オブジェクト移動 ----------------------------------------

function moveObjects() {
  const spd = getCurrentSpeed();
  State.obstacles.forEach(o => { o.x -= spd; });
  State.collectibles.forEach(c => { c.x -= spd; });

  State.obstacles    = State.obstacles.filter(o => o.x > -60);
  State.collectibles = State.collectibles.filter(c => c.x > -60);
}

// ---- スポーン ----------------------------------------

function spawnObjects() {
  State.spawnTimer++;

  // 距離が増えるほど頻繁にスポーン
  const interval = Math.max(12, Math.floor(38 - State.distance / 80));
  if (State.spawnTimer < interval) return;
  State.spawnTimer = 0;

  // 障害物: ランダムレーン
  const obsLane = Math.floor(Math.random() * LANE_COUNT);
  const obsTypes = Object.keys(OBSTACLE_TYPES);
  const obsType  = obsTypes[Math.floor(Math.random() * obsTypes.length)];
  State.obstacles.push({ id: nextId(), lane: obsLane, x: SPAWN_X, type: obsType });

  // 連続障害物（距離が延びると2個セット）
  if (State.distance > 800 && Math.random() < 0.3) {
    const lane2 = (obsLane + 1 + Math.floor(Math.random() * 3)) % LANE_COUNT;
    State.obstacles.push({ id: nextId(), lane: lane2, x: SPAWN_X + 80, type: obsTypes[Math.floor(Math.random() * obsTypes.length)] });
  }

  // 収集物: 別のレーンに出す（安全なルートを示す）
  if (Math.random() < 0.5) {
    // 障害物と違うレーン
    const cLane = (obsLane + 1 + Math.floor(Math.random() * 3)) % LANE_COUNT;
    const ctypes = Object.keys(COLLECTIBLE_TYPES);
    const ctype  = ctypes[Math.floor(Math.random() * ctypes.length)];
    State.collectibles.push({ id: nextId(), lane: cLane, x: SPAWN_X + 40, type: ctype });
  }
}

// ---- 当たり判定 ----------------------------------------

function checkCollisions() {
  // 障害物
  if (!isInvincible()) {
    const hit = State.obstacles.filter(o =>
      o.lane === State.currentLane &&
      Math.abs(o.x - PLAYER_X) < PLAYER_HIT_W
    );

    if (hit.length > 0) {
      const o = hit[0];
      State.lives--;
      State.invincibleUntil = Date.now() + 1800;
      flashRow(State.currentLane, '#ff7b72');
      gameLog(`💔 ${OBSTACLE_TYPES[o.type].label} にぶつかった！ (残機 ${State.lives})`, 'danger');

      State.obstacles = State.obstacles.filter(o2 => o2.id !== o.id);

      if (State.lives <= 0) {
        stopGame();
        setTimeout(showGameOver, 600);
      }
    }
  }

  // 収集物
  const collected = State.collectibles.filter(c =>
    c.lane === State.currentLane &&
    Math.abs(c.x - PLAYER_X) < PLAYER_HIT_W
  );

  collected.forEach(c => {
    const pts = Math.floor(COLLECTIBLE_TYPES[c.type].score * (isBoost() ? 2 : 1));
    State.score += pts;
    gameLog(`✨ ${COLLECTIBLE_TYPES[c.type].label} 取得！ (+${pts})`, 'success');
  });

  if (collected.length > 0) {
    const ids = new Set(collected.map(c => c.id));
    State.collectibles = State.collectibles.filter(c => !ids.has(c.id));
  }
}

// ---- スピード更新 ----------------------------------------

function updateSpeed() {
  for (let i = SPEED_STEPS.length - 1; i >= 0; i--) {
    if (State.distance >= SPEED_STEPS[i].dist) {
      State.speed = SPEED_STEPS[i].speed;
      break;
    }
  }
  showBoostEffect(isBoost());
}

// ---- マイルストーン ----------------------------------------

function checkMilestone() {
  if (State.distance >= State.milestoneNext) {
    showMilestoneBanner(State.milestoneNext);
    State.score += 200;
    gameLog(`🎉 ${Math.floor(State.milestoneNext)}m 突破！ ボーナス +200`, 'wave');
    State.milestoneNext += 300;
  }
}

// ---- コマンドアクション ----------------------------------------

function doCheckout(branchName) {
  const idx = BRANCHES.findIndex(b => b.id === branchName || b.label === branchName);
  if (idx === -1) {
    gameLog(`❌ ブランチ '${branchName}' が見つかりません。`, 'danger');
    gameLog('利用可能: main / develop / feature / hotfix', 'hint');
    return;
  }
  if (idx === State.currentLane) {
    gameLog(`⚠ すでに ${branchName} にいます。`, 'warn');
    return;
  }
  State.currentLane = idx;
  gameLog(`🌿 git checkout ${branchName}`, 'success');
  State.learnedCommands.add('git checkout');
}

function moveLane(dir) {
  // dir: -1(上) or +1(下)
  const newLane = Math.max(0, Math.min(LANE_COUNT - 1, State.currentLane + dir));
  if (newLane === State.currentLane) return;
  State.currentLane = newLane;
  gameLog(`🌿 → ${BRANCHES[newLane].label}`, 'info');
  State.learnedCommands.add('git checkout');
}

function doStash() {
  if (isCoolingDown('stash')) {
    gameLog(`⏳ git stash CD: ${Math.ceil((State.cooldowns.stash - Date.now()) / 1000)}s`, 'warn');
    return;
  }
  State.invincibleUntil = Date.now() + 2000;
  setCooldown('stash', 8000);
  flashRow(State.currentLane, '#58a6ff');
  gameLog('🛡 git stash — 2秒無敵！', 'success');
  State.learnedCommands.add('git stash');
}

function doCommit() {
  if (isCoolingDown('commit')) {
    gameLog(`⏳ git commit CD: ${Math.ceil((State.cooldowns.commit - Date.now()) / 1000)}s`, 'warn');
    return;
  }
  State.frozenUntil = Date.now() + 2000;
  setCooldown('commit', 6000);
  gameLog('🧊 git commit — 全障害物を2秒フリーズ！', 'success');
  State.learnedCommands.add('git commit');
}

function doRebase() {
  if (isCoolingDown('rebase')) {
    gameLog(`⏳ git rebase CD: ${Math.ceil((State.cooldowns.rebase - Date.now()) / 1000)}s`, 'warn');
    return;
  }
  State.boostUntil = Date.now() + 5000;
  setCooldown('rebase', 12000);
  gameLog('🚀 git rebase — 5秒スピードブースト＋2倍得点！', 'success');
  State.learnedCommands.add('git rebase');
}

function enableTerminal() {
  const input = document.getElementById('term-input');
  input.disabled = false;
  input.placeholder = 'git コマンドを入力（↑↓でレーン移動）...';
  input.focus();
}
