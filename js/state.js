// ============================================================
// state.js — ゲームステート
// ============================================================

const State = {
  running: false,
  over: false,

  currentLane: 0,
  lives: 3,
  score: 0,
  distance: 0,       // 走行距離カウンター
  speed: 3.5,        // 障害物の移動速さ (px/tick)

  obstacles:    [],  // { id, lane, x, type }
  collectibles: [],  // { id, lane, x, type }

  invincibleUntil: 0,
  frozenUntil: 0,
  boostUntil: 0,

  ticker: 0,
  spawnTimer: 0,
  milestoneNext: 300,  // 次のマイルストーン距離

  cooldowns: { stash: 0, commit: 0, rebase: 0 },

  learnedCommands: new Set(['git checkout']),
  commandHistory: [],
  historyIndex: -1,

  highScore: 0,

  _nextId: 1,
};

function nextId() { return State._nextId++; }

function isInvincible() { return Date.now() < State.invincibleUntil; }
function isFrozen()     { return Date.now() < State.frozenUntil; }
function isBoost()      { return Date.now() < State.boostUntil; }

function isCoolingDown(cmd) { return Date.now() < (State.cooldowns[cmd] || 0); }
function setCooldown(cmd, ms) { State.cooldowns[cmd] = Date.now() + ms; }

function getCurrentSpeed() {
  if (isBoost()) return State.speed * 1.6;
  return State.speed;
}

function pushCmdHistory(cmd) {
  if (cmd && State.commandHistory[State.commandHistory.length - 1] !== cmd) {
    State.commandHistory.push(cmd);
  }
  State.historyIndex = State.commandHistory.length;
}
function historyUp() {
  if (State.historyIndex > 0) State.historyIndex--;
  return State.commandHistory[State.historyIndex] ?? '';
}
function historyDown() {
  if (State.historyIndex < State.commandHistory.length - 1) State.historyIndex++;
  else State.historyIndex = State.commandHistory.length;
  return State.commandHistory[State.historyIndex] ?? '';
}
