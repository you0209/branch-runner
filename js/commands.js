// ============================================================
// commands.js — Gitコマンドパーサー
// ============================================================

function parseAndExecute(raw) {
  const input = raw.trim();
  if (!input) return;

  const parts = input.split(/\s+/);

  if (parts[0] !== 'git') {
    gameLog(`command not found: ${parts[0]}`, 'danger');
    return;
  }

  const sub  = parts[1];
  const args = parts.slice(2);

  switch (sub) {
    case 'checkout':
    case 'switch':
      if (!args[0]) { gameLog('使い方: git checkout <branch>', 'hint'); return; }
      doCheckout(args[0]);
      break;

    case 'stash':
      doStash();
      break;

    case 'commit':
      doCommit();
      break;

    case 'rebase':
      doRebase();
      break;

    case 'status':
      gameLog(`ブランチ: ${BRANCHES[State.currentLane].label} | 距離: ${Math.floor(State.distance)}m | スコア: ${State.score}`, 'info');
      break;

    case 'help':
      gameLog('--- コマンド ---', 'hint');
      gameLog('git checkout <branch>  レーン切り替え', 'hint');
      gameLog('git stash              2秒無敵', 'hint');
      gameLog('git commit             障害物フリーズ2秒', 'hint');
      gameLog('git rebase             スピードブースト5秒', 'hint');
      break;

    default:
      gameLog(`git: '${sub}' は使えません。git help で確認。`, 'danger');
  }
}
