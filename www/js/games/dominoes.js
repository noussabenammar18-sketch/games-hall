// الدومينو - ضد الكمبيوتر (بمستويات صعوبة)، لاعبان على نفس الجهاز، أو 2 ضد 2 (فرق)
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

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
    ar: 'دومينو كلاسيكي: ضد الكمبيوتر، لاعب ضد لاعب، أو 2 ضد 2',
    en: 'Classic dominoes: against the computer, player vs player, or 2 vs 2',
    fr: 'Dominos classiques : contre l’ordinateur, joueur contre joueur ou 2 contre 2',
  },
  c1: '#dc2626',
  c2: '#7f1d1d',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    let diff = getDifficulty();
    const wrap = document.createElement('div');
    wrap.className = 'dom-wrap';
    root.appendChild(wrap);

    let hands = { p1: [], p2: [], p3: [], p4: [] };
    let boneyard = [];
    let chain = [];
    let turn = 'p1'; // 'p1' | 'p2' | 'p3' | 'p4' | 'none'
    let passes = 0;
    let pendingTile = null;
    let over = false;
    let status = '';
    let aiTimer = null;
    let destroyed = false;
    let uid = 0;

    // ترتيب الأدوار حسب الوضع
    const order = () => (mode === '2v2' ? ['p1', 'p2', 'p3', 'p4'] : ['p1', 'p2']);
    // الفرق في وضع 2 ضد 2: الفريق الأول = اللاعب 1 + اللاعب 3، الفريق الثاني = اللاعب 2 + اللاعب 4
    const TEAM = { p1: 'A', p3: 'A', p2: 'B', p4: 'B' };
    const teamName = (team) => (team === 'A' ? T('dm.teamA') : T('dm.teamB'));
    const nameOf = (who) => T('dm.' + who);
    const isCpu = (who) => mode === 'cpu' && who === 'p2';
    const isCpuMatch = () => mode === 'cpu';
    const canAct = () => !over && !isCpu(turn) && turn !== 'none';
    const currentHand = () => hands[turn] || [];

    function turnLabel(who) {
      if (isCpuMatch()) return who === 'p1' ? T('dm.youTurn') : T('dm.cpuTurn');
      return T(`dm.${who}Turn`);
    }

    function newGame() {
      clearTimeout(aiTimer);
      const deck = [];
      for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) deck.push({ id: ++uid, a, b });
      shuffle(deck);
      if (mode === '2v2') {
        // 4 لاعبين: 7 حجار لكل لاعب، ولا كومة
        hands = {
          p1: deck.splice(0, 7),
          p2: deck.splice(0, 7),
          p3: deck.splice(0, 7),
          p4: deck.splice(0, 7),
        };
        boneyard = [];
      } else {
        hands = { p1: deck.splice(0, 7), p2: deck.splice(0, 7), p3: [], p4: [] };
        boneyard = deck;
      }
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
      if (!e) return { id: tile.id, a: tile.a, b: tile.b };
      if (side === 'left') {
        return tile.a === e.left ? { id: tile.id, a: tile.b, b: tile.a } : { id: tile.id, a: tile.a, b: tile.b };
      }
      return tile.b === e.right ? { id: tile.id, a: tile.b, b: tile.a } : { id: tile.id, a: tile.a, b: tile.b };
    }

    function placeOnChain(tile, side) {
      const oriented = orientFor(tile, side);
      if (chain.length === 0) chain.push(oriented);
      else if (side === 'left') chain.unshift(oriented);
      else chain.push(oriented);
      sfx.place();
    }

    const sum = (hand) => hand.reduce((s, t) => s + t.a + t.b, 0);
    const teamPips = (team) =>
      order()
        .filter((who) => TEAM[who] === team)
        .reduce((s, who) => s + sum(hands[who]), 0);

    function finishBlock() {
      over = true;
      turn = 'none';
      pendingTile = null;
      if (isCpuMatch()) {
        const p1 = sum(hands.p1);
        const p2 = sum(hands.p2);
        if (p1 === p2) sfx.draw();
        else if (p1 < p2) sfx.win();
        else sfx.lose();
        if (p1 < p2) status = T('dm.closedWin', { mine: p1, theirs: p2 });
        else if (p2 < p1) status = T('dm.closedLose', { mine: p1, theirs: p2 });
        else status = T('dm.closedDraw', { mine: p1 });
      } else if (mode === '2v2') {
        const a = teamPips('A');
        const b = teamPips('B');
        if (a === b) {
          sfx.draw();
          status = T('dm.closedDrawTeams', { mine: a });
        } else {
          sfx.win();
          const win = a < b ? 'A' : 'B';
          status = T('dm.closedTeam', { team: teamName(win), mine: Math.min(a, b), theirs: Math.max(a, b) });
        }
      } else {
        const p1 = sum(hands.p1);
        const p2 = sum(hands.p2);
        if (p1 === p2) sfx.draw();
        else sfx.win();
        if (p1 < p2) status = T('dm.closedWin2', { winner: T('dm.p1'), mine: p1, theirs: p2 });
        else if (p2 < p1) status = T('dm.closedWin2', { winner: T('dm.p2'), mine: p2, theirs: p1 });
        else status = T('dm.closedDraw2', { mine: p1 });
      }
      render();
    }

    function nextTurn(from, customStatus) {
      const ids = order();
      const other = ids[(ids.indexOf(from) + 1) % ids.length];
      turn = other;
      pendingTile = null;
      status = customStatus || turnLabel(other);
      render();
      if (isCpu(other)) aiTimer = setTimeout(aiTurn, 750);
    }

    function afterPlay(who) {
      passes = 0;
      pendingTile = null;
      if (hands[who].length === 0) {
        over = true;
        turn = 'none';
        if (isCpuMatch()) {
          if (who !== 'p1') sfx.lose();
          else sfx.win();
          status = who === 'p1' ? T('dm.win') : T('dm.lose');
        } else if (mode === '2v2') {
          sfx.win();
          status = T('dm.teamWon', { team: teamName(TEAM[who]), name: nameOf(who) });
        } else {
          sfx.win();
          status = T('dm.pWon', { name: nameOf(who) });
        }
        render();
        return;
      }
      nextTurn(who);
    }

    // الحجارة التي لا يراها الكمبيوتر (يد الخصم + الكومة)
    function unseenTiles() {
      const out = [];
      for (let a = 0; a <= 6; a++) {
        for (let b = a; b <= 6; b++) {
          const inHand = hands.p2.some((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
          const inChain = chain.some((t) => (t.a === a && t.b === b) || (t.a === b && t.b === a));
          if (!inHand && !inChain) out.push({ a, b });
        }
      }
      return out;
    }

    // اختيار حركة الكمبيوتر حسب مستوى الصعوبة
    function aiChoose(playable) {
      if (diff === 'easy') {
        const tile = playable[Math.floor(Math.random() * playable.length)];
        const f = fitsSides(tile);
        const sides = [];
        if (f.left) sides.push('left');
        if (f.right) sides.push('right');
        return { tile, side: sides[Math.floor(Math.random() * sides.length)] };
      }
      const weights = {
        medium: { heavy: 1, block: 0, own: 0, out: 6 },
        hard: { heavy: 1, block: 2.4, own: 1.1, out: 18 },
        impossible: { heavy: 1, block: 4.2, own: 1.6, out: 30 },
      };
      const w = weights[diff] || weights.medium;
      const seen = w.block > 0 ? unseenTiles() : [];
      const e = ends();
      let best = null;
      let bestScore = -Infinity;
      for (const tile of playable) {
        const f = fitsSides(tile);
        const sides = [];
        if (!e) sides.push('right');
        else {
          if (f.left) sides.push('left');
          if (f.right) sides.push('right');
        }
        for (const side of sides) {
          const o = orientFor(tile, side);
          const newEnd = side === 'left' && chain.length > 0 ? o.a : o.b;
          const myRest = hands.p2.filter((t) => t.id !== tile.id);
          let own = 0;
          for (const t of myRest) own += (t.a === newEnd ? 1 : 0) + (t.b === newEnd ? 1 : 0);
          let un = 0;
          for (const t of seen) un += (t.a === newEnd ? 1 : 0) + (t.b === newEnd ? 1 : 0);
          let sc = (tile.a + tile.b) * w.heavy - un * w.block + own * w.own;
          if (myRest.length === 0) sc += w.out;
          if (sc > bestScore) {
            bestScore = sc;
            best = { tile, side };
          }
        }
      }
      return best;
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
        const pick = aiChoose(playable);
        hands.p2 = hands.p2.filter((t) => t.id !== pick.tile.id);
        placeOnChain(pick.tile, pick.side);
        afterPlay('p2');
        return;
      }
      // لا يوجد حجر قابل للعب
      passes++;
      if (passes >= order().length) {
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
      if (passes >= order().length) {
        finishBlock();
        return;
      }
      const who = turn;
      const msg = isCpuMatch() ? T('dm.passed') : T('dm.passNotice', { name: nameOf(who) });
      nextTurn(who, msg);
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

    function handBlock(who) {
      const active = canAct() && turn === who && !over;
      if (isCpu(who)) {
        const tiles = hands[who].map(backHTML).join('') || `<span style="color:#64748b;font-size:13px">—</span>`;
        return `
          <div class="dom-label ${active ? 'active-hand' : ''}">${T('dm.oppTiles')}</div>
          <div class="dom-hand" style="min-height:0">${tiles}</div>`;
      }
      const label =
        isCpuMatch() && who === 'p1'
          ? T('dm.yourTiles', { n: hands[who].length })
          : mode === '2v2'
            ? `${T('dm.teamPlayer', { team: teamName(TEAM[who]), name: nameOf(who) })} (${hands[who].length})`
            : T('dm.handOf', { name: nameOf(who), n: hands[who].length });
      return `
        <div class="dom-label ${active ? 'active-hand' : ''}">${label}</div>
        <div class="dom-hand">${handHTML(who)}</div>`;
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

      const topArea = mode === '2v2' ? `${handBlock('p2')}${handBlock('p4')}` : handBlock('p2');
      const bottomArea = mode === '2v2' ? `${handBlock('p3')}${handBlock('p1')}` : handBlock('p1');

      const teamsChips =
        mode === '2v2'
          ? `<div class="chip">${T('dm.teamA')}: <b>${teamPips('A')}</b></div>
             <div class="chip">${T('dm.teamB')}: <b>${teamPips('B')}</b></div>`
          : isCpuMatch()
            ? `<div class="chip">${T('dm.opp')}: <b>${hands.p2.length}</b></div>`
            : '';

      wrap.innerHTML = `
        <div class="mode-bar">
          <button class="mode-btn ${mode === 'cpu' ? 'active' : ''}" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn ${mode === '2p' ? 'active' : ''}" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
          <button class="mode-btn ${mode === '2v2' ? 'active' : ''}" data-mode="2v2">🤝 ${T('dm.twoVsTwo')}</button>
        </div>
        ${diffBar(diff)}
        <div class="hud">
          ${teamsChips}
          <div class="chip">${T('dm.stock')}: <b>${boneyard.length}</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="domNew">${T('c.newGame')}</button>
        </div>
        ${topArea}
        <div class="dom-board-area">
          <div class="dom-chain">${chainHTML}</div>
        </div>
        <div class="ttt-status">${status}</div>
        ${sidePick}
        ${actions}
        <div class="dom-hand-area">
          ${bottomArea}
        </div>`;
      const bar = wrap.querySelector('.diff-bar');
      if (bar) bar.hidden = !isCpuMatch();
    }

    function onClick(e) {
      const diffBtn = e.target.closest('.diff-bar .mode-btn');
      if (diffBtn) {
        const d = diffBtn.dataset.diff;
        if (d && d !== diff) {
          sfx.click();
          diff = d;
          setDifficulty(d);
          syncDiffBar(wrap, diff);
        }
        return;
      }
      const modeBtn = e.target.closest('.mode-btn[data-mode]');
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
