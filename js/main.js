// ============================================================
// main.js — 初期化・入力
// ============================================================

function setupInput() {
  const form  = document.getElementById('term-form');
  const input = document.getElementById('term-input');

  // コマンド送信
  form.addEventListener('submit', e => {
    e.preventDefault();
    const raw = input.value.trim();
    if (!raw) return;
    pushCmdHistory(raw);
    input.value = '';
    parseAndExecute(raw);
  });

  // 入力欄でのキー操作
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && input.value !== '') {
      e.preventDefault();
      input.value = historyUp();
      setTimeout(() => input.setSelectionRange(input.value.length, input.value.length), 0);
    } else if (e.key === 'ArrowDown' && input.value !== '') {
      e.preventDefault();
      input.value = historyDown();
    }
  });

  // ↑↓キーでレーン移動（document レベルでキャプチャ）
  document.addEventListener('keydown', e => {
    if (!State.running) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveLane(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveLane(+1);
    }
  });

  // ゲームエリアクリックでフォーカス
  document.getElementById('game-area').addEventListener('click', () => {
    if (!input.disabled) input.focus();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupInput();
  startGame();

  document.getElementById('btn-replay').addEventListener('click', () => {
    document.getElementById('overlay').classList.add('hidden');
    startGame();
  });
});
