// الدومينو - ضد الكمبيوتر أو لاعبان على نفس الجهاز (قواعد البلوك البسيطة)
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const PIP_POS = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function pips(n) {
  const pos = PIP_POS[n];
  let cells = '';
  for (let i = 0; i < 9; i++) cells += `<i class="${pos.includes(i) ? 'dot' : ''}"></i>`;
  return `<span class="half">${cells}</span>`;
}

function tileHTML(a, b, { v = false, sm = false } = {}) {
  return `<div class="domino ${v ? 'v' : ''} ${sm ? 'sm' : ''}">${pips(a)}${pips(b)}</div>`;
}

function backHTML() {
  return `<div class="domino v back">${'<span class="half">' + '<i class="dot"></i>'.repeat(4) + '</span>'}</div>`;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const dominoes = {
  id: 'dominoes',
  multiplayer: true,
  title: { ar: 'الدومينو', en: 'Dominoes', fr: 'Dominos' },
  icon: '🁫',
  desc: {
    ar: 'دومينو كلاسيكي ضد الكمبيوتر أو مع صديق',
    en: 'Classic dominoes against the computer or a friend',
    fr: 'Dominos classiques contre l’ordinateur ou un ami',
  },
  c1: '#dc2626',
  c2: '#7f1d1d',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    const wrap = document.createElement('div');
    wrap.className = 'dom-wrap';
    root.appendChild(wrap);

    let hands = { p1: [], p2: [] };
    let boneyard = [];
    let chain = [];
    let turn = 'p1'; // 'p1' | 'p2' | 'none'
    let passes = 0;
    let pendingTile = null;
    let over = false;
    let status = '';
    let aiTimer = null;
    let destroyed = false;
    let uid = 0;

    const nameOf = (who) => (who === 'p1' ? T('dm.p1') : T('dm.p2'));
    const isCpuMatch = () => mode === 'cpu';
    const canAct = () => !over && (turn === 'p1' || (mode === '2p' && turn === 'p2'));
    const currentHand = () => hands[turn] || [];

    function turnLabel(who) {
      if (isCpuMatch()) return who === 'p1' ? T('dm.youTurn') : T('dm.cpuTurn');
      return who === 'p1' ? T('dm.p1Turn') : T('dm.p2Turn');
    }

    function newGame() {
      clearTimeout(aiTimer);
      const deck = [];
      for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) deck.push({ id: ++uid, a, b });
      shuffle(deck);
      hands = { p1: deck.splice(0, 7), p2: deck.splice(0, 7) };
      boneyard = deck;
      chain = [];
      turn = 'p1';
      passes = 0;
      pendingTile = null;
      over = false;
      status = turnLabel('p1');
      render();
    }

    const ends = () => (chain.length ? { left: chain[0].a, right: chain[chain.length - 1].b } : null);

    function fitsSides(tile) {
      const e = ends();
      if (!e) return { left: true, right: true };
      return {
        left: tile.a === e.left || tile.b === e.left,
        right: tile.a === e.right || tile.b === e.right,
      };
    }

    const isPlayable = (tile) => {
      const f = fitsSides(tile);
      return f.left || f.right;
    };

    function orientFor(tile, side) {
      const e = ends();
      if (!e) return { a: tile.a, b: tile.b };
      if (side === 'left') {
        return tile.a === e.left ? { a: tile.b, b: tile.a } : { a: tile.a, b: tile.b };
      }
      return tile.b === e.right ? { a: tile.b, b: tile.a } : { a: tile.a, b: tile.b };
    }

    function placeOnChain(tile, side) {
      const oriented = orientFor(tile, side);
      if (chain.length === 0) chain.push(oriented);
      else if (side === 'left') chain.unshift(oriented);
      else chain.push(oriented);
      sfx.place();
    }

    const sum = (hand) => hand.reduce((s, t) => s + t.a + t.b, 0);

    function finishBlock() {
      over = true;
      turn = 'none';
      pendingTile = null;
      const p1 = sum(hands.p1);
      const p2 = sum(hands.p2);
      if (p1 === p2) sfx.draw();
      else if (isCpuMatch()) {
        if (p1 < p2) sfx.win();
        else sfx.lose();
      } else sfx.win();
      if (isCpuMatch()) {
        if (p1 < p2) status = T('dm.closedWin', { mine: p1, theirs: p2 });
        else if (p2 < p1) status = T('dm.closedLose', { mine: p1, theirs: p2 });
        else status = T('dm.closedDraw', { mine: p1 });
      } else {
        if (p1 < p2) status = T('dm.closedWin2', { winner: T('dm.p1'), mine: p1, theirs: p2 });
        else if (p2 < p1) status = T('dm.closedWin2', { winner: T('dm.p2'), mine: p2, theirs: p1 });
        else status = T('dm.closedDraw2', { mine: p1 });
      }
      render();
    }

    function nextTurn(from) {
      const other = from === 'p1' ? 'p2' : 'p1';
      turn = other;
      pendingTile = null;
      status = turnLabel(other);
      render();
      if (other === 'p2' && isCpuMatch()) aiTimer = setTimeout(aiTurn, 750);
    }

    function afterPlay(who) {
      passes = 0;
      pendingTile = null;
      if (hands[who].length === 0) {
        over = true;
        turn = 'none';
        if (isCpuMatch() && who !== 'p1') sfx.lose();
        else sfx.win();
        if (isCpuMatch()) status = who === 'p1' ? T('dm.win') : T('dm.lose');
        else status = T('dm.pWon', { name: nameOf(who) });
        render();
        return;
      }
      nextTurn(who);
    }

    function aiTurn() {
      if (destroyed || over) return;
      turn = 'p2';
      let playable = hands.p2.filter(isPlayable);
      while (playable.length === 0 && boneyard.length > 0) {
        hands.p2.push(boneyard.pop());
        playable = hands.p2.filter(isPlayable);
      }
      if (playable.length > 0) {
        // اختر الحجر الأثقل
        playable.sort((x, y) => (y.a + y.b) - (x.a + x.b) || (y.a === y.b ? 1 : 0) - (x.a === x.b ? 1 : 0));
        const tile = playable[0];
        hands.p2 = hands.p2.filter((t) => t.id !== tile.id);
        const f = fitsSides(tile);
        placeOnChain(tile, f.right ? 'right' : 'left');
        afterPlay('p2');
        return;
      }
      // لا يوجد حجر قابل للعب
      passes++;
      if (passes >= 2) {
        finishBlock();
        return;
      }
      status = T('dm.cpuNoMove');
      turn = 'p1';
      render();
    }

    function onTileClick(id) {
      if (!canAct() || pendingTile) return;
      const tile = currentHand().find((t) => t.id === id);
      if (!tile) return;
      const f = fitsSides(tile);
      if (!f.left && !f.right) return;
      if (f.left && f.right && chain.length > 0) {
        pendingTile = tile;
        sfx.click();
        render();
        return;
      }
      playTile(turn, tile, f.right ? 'right' : 'left');
    }

    function playTile(who, tile, side) {
      hands[who] = hands[who].filter((t) => t.id !== tile.id);
      placeOnChain(tile, side);
      passes = 0;
      afterPlay(who);
    }

    function playerDraw() {
      if (!canAct() || boneyard.length === 0 || pendingTile) return;
      if (currentHand().some(isPlayable)) return;
      hands[turn].push(boneyard.pop());
      sfx.flip();
      const playable = currentHand().some(isPlayable);
      status = playable ? T('dm.drewPlayable') : T('dm.drewNot');
      render();
    }

    function playerPass() {
      if (!canAct() || pendingTile) return;
      if (boneyard.length > 0 && !currentHand().some(isPlayable)) return; // يجب السحب أولاً
      if (currentHand().some(isPlayable)) return;
      sfx.click();
      passes++;
      if (passes >= 2) {
        finishBlock();
        return;
      }
      const who = turn;
      if (isCpuMatch()) {
        status = T('dm.passed');
        turn = 'p2';
        render();
        aiTimer = setTimeout(aiTurn, 700);
      } else {
        status = T('dm.passNotice', { name: nameOf(who) });
        nextTurn(who);
      }
    }

    function handHTML(who) {
      const hand = hands[who];
      const active = canAct() && turn === who && !over;
      let html = '';
      for (const t of hand) {
        const playable = active && !pendingTile && isPlayable(t);
        const sel = pendingTile && pendingTile.id === t.id ? 'selected' : '';
        html += `<button class="dom-btn ${playable ? 'playable' : ''} ${sel}" data-id="${t.id}" ${active && !pendingTile ? '' : 'disabled'} aria-label="${T('dm.tileAria', { a: t.a, b: t.b })}">${tileHTML(t.a, t.b)}</button>`;
      }
      if (!hand.length) html = `<span class="empty-msg" style="color:#94a3b8;font-size:14px">${T('dm.emptyHand')}</span>`;
      return html;
    }

    function render() {
      const e = chain.length > 0 ? ends() : null;

      let chainHTML = '';
      if (chain.length === 0) {
        chainHTML = `<span class="empty-msg">${T('dm.firstTile')}</span>`;
      } else {
        for (const t of chain) {
          chainHTML += tileHTML(t.a, t.b, { v: t.a === t.b, sm: true });
        }
      }

      let sidePick = '';
      if (pendingTile && e) {
        sidePick = `
          <div class="dom-side-pick">
            <span>${T('dm.sidePick')}</span>
            <button class="btn small" data-side="left">${T('dm.left', { n: e.left })}</button>
            <button class="btn small" data-side="right">${T('dm.right', { n: e.right })}</button>
            <button class="btn small ghost" data-side="cancel">${T('dm.cancel')}</button>
          </div>`;
      }

      const playerCanPlay = currentHand().some(isPlayable);
      let actions = '';
      if (canAct() && !pendingTile && !playerCanPlay) {
        if (boneyard.length > 0) {
          actions = `<div style="display:flex;justify-content:center"><button class="btn small" id="domDraw">${T('dm.draw', { n: boneyard.length })}</button></div>`;
        } else {
          actions = `<div style="display:flex;justify-content:center"><button class="btn small ghost" id="domPass">${T('dm.pass')}</button></div>`;
        }
      }

      const p1Active = canAct() && turn === 'p1' && !over;
      const p2Active = canAct() && turn === 'p2' && !over;

      const opponentArea = isCpuMatch()
        ? `
          <div class="dom-label">${T('dm.oppTiles')}</div>
          <div class="dom-hand" style="min-height:0">${hands.p2.map(backHTML).join('') || `<span style="color:#64748b;font-size:13px">—</span>`}</div>`
        : `
          <div class="dom-label ${p2Active ? 'active-hand' : ''}">${T('dm.p2Tiles', { n: hands.p2.length })}</div>
          <div class="dom-hand" style="min-height:0">${handHTML('p2')}</div>`;

      const myArea = isCpuMatch()
        ? `
          <div class="dom-label ${p1Active ? 'active-hand' : ''}">${T('dm.yourTiles', { n: hands.p1.length })}</div>
          <div class="dom-hand">${handHTML('p1')}</div>`
        : `
          <div class="dom-label ${p1Active ? 'active-hand' : ''}">${T('dm.p1Tiles', { n: hands.p1.length })}</div>
          <div class="dom-hand">${handHTML('p1')}</div>`;

      wrap.innerHTML = `
        <div class="mode-bar">
          <button class="mode-btn ${mode === 'cpu' ? 'active' : ''}" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn ${mode === '2p' ? 'active' : ''}" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        <div class="hud">
          <div class="chip">${T('dm.opp')}: <b>${hands.p2.length}</b></div>
          <div class="chip">${T('dm.stock')}: <b>${boneyard.length}</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="domNew">${T('c.newGame')}</button>
        </div>
        ${opponentArea}
        <div class="dom-board-area">
          <div class="dom-chain">${chainHTML}</div>
        </div>
        <div class="ttt-status">${status}</div>
        ${sidePick}
        ${actions}
        <div class="dom-hand-area">
          ${myArea}
        </div>`;
    }

    function onClick(e) {
      const modeBtn = e.target.closest('.mode-btn');
      if (modeBtn) {
        if (mode !== modeBtn.dataset.mode) {
          sfx.click();
          mode = modeBtn.dataset.mode;
          newGame();
        }
        return;
      }
      const tileBtn = e.target.closest('button.dom-btn');
      if (tileBtn) {
        onTileClick(Number(tileBtn.dataset.id));
        return;
      }
      const sideBtn = e.target.closest('button[data-side]');
      if (sideBtn) {
        const side = sideBtn.dataset.side;
        if (side === 'cancel') {
          pendingTile = null;
          render();
        } else if (pendingTile) {
          const tile = pendingTile;
          pendingTile = null;
          playTile(turn, tile, side);
        }
        return;
      }
      if (e.target.closest('#domDraw')) playerDraw();
      else if (e.target.closest('#domPass')) playerPass();
      else if (e.target.closest('#domNew')) {
        sfx.click();
        newGame();
      }
    }

    wrap.addEventListener('click', onClick);
    newGame();

    return () => {
      destroyed = true;
      clearTimeout(aiTimer);
    };
  },
};
