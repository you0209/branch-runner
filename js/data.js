// ============================================================
// data.js — ゲーム設定データ
// ============================================================

const BRANCHES = [
  { id: 'main',    label: 'main',    color: '#58a6ff' },
  { id: 'develop', label: 'develop', color: '#56d364' },
  { id: 'feature', label: 'feature', color: '#e3b341' },
  { id: 'hotfix',  label: 'hotfix',  color: '#ff7b72' },
];

const LANE_COUNT = BRANCHES.length;

const OBSTACLE_TYPES = {
  bug:      { emoji: '🐛', w: 36, label: 'バグ' },
  conflict: { emoji: '⚡', w: 40, label: 'コンフリクト' },
  build:    { emoji: '💥', w: 36, label: 'ビルド失敗' },
};

const COLLECTIBLE_TYPES = {
  commit: { emoji: '💾', score: 50,  label: 'コミット' },
  tag:    { emoji: '🏷️', score: 120, label: 'タグ' },
};

// 距離に応じたスピード
const SPEED_STEPS = [
  { dist: 0,    speed: 3.5 },
  { dist: 300,  speed: 4.5 },
  { dist: 700,  speed: 5.5 },
  { dist: 1200, speed: 6.5 },
  { dist: 1800, speed: 7.5 },
  { dist: 2500, speed: 8.5 },
];

const COMMANDS_INFO = [
  { cmd: 'git checkout <branch>', desc: 'レーン切り替え（↑↓キーでも可）', key: null },
  { cmd: 'git stash',             desc: '2秒無敵（CD: 8s）',              key: 'stash' },
  { cmd: 'git commit',            desc: '全障害物を2秒フリーズ（CD: 6s）', key: 'commit' },
  { cmd: 'git rebase',            desc: '5秒スピードアップ+2倍得点（CD: 12s）', key: 'rebase' },
];
