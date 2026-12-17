// الدومينو - اللاعب ضد الكمبيوتر (قواعد البلوك البسيطة)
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
  title: 'الدومينو',
  icon: '🁫',
  desc: 'دومينو كلاسيكي ضد الكمبيوتر — صِل الحجارة المتشابهة',
  c1: '#dc2626',
  c2: '#7f1d1d',
  mount(root) {
    const wrap = document.createElement('div');
    wrap.className = 'dom-wrap';
    root.appendChild(wrap);

    let deck = [];
    let playerHand = [];
    let aiHand = [];
    let boneyard = [];
    let chain = [];
    let turn = 'player';
    let passes = 0;
    let pendingTile = null;
    let lastPlacedId = null;
    let over = false;
    let status = '';
    let aiTimer = null;
    let destroyed = false;
    let uid = 0;

    function newGame() {
      clearTimeout(aiTimer);
      deck = [];
      for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) deck.push({ id: ++uid, a, b });
      shuffle(deck);
      playerHand = deck.splice(0, 7);
      aiHand = deck.splice(0, 7);
      boneyard = deck;
      chain = [];
      turn = 'player';
      passes = 0;
      pendingTile = null;
      lastPlacedId = null;
      over = false;
      status = 'دورك! اختر حجراً من يدك.';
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
      lastPlacedId = tile.id;
    }

    const sum = (hand) => hand.reduce((s, t) => s + t.a + t.b, 0);

    function finishBlock() {
      over = true;
      pendingTile = null;
      const ps = sum(playerHand);
      const as = sum(aiHand);
      if (ps < as) status = `🚫 اللعبة مغلقة! حجارتك (${ps}) أقل من الخصم (${as}) — فزت! 🏆`;
      else if (as < ps) status = `🚫 اللعبة مغلقة! حجارة الخصم (${as}) أقل منك (${ps}) — خسرت.`;
      else status = `🚫 اللعبة مغلقة! مجموعكما متساوٍ (${ps}) — تعادل.`;
      turn = 'none';
      render();
    }

    function afterPlace(byPlayer) {
      passes = 0;
      pendingTile = null;
      const hand = byPlayer ? playerHand : aiHand;
      if (hand.length === 0) {
        over = true;
        turn = 'none';
        status = byPlayer ? '🎉 فزت! تخلّصت من كل حجارتك.' : '😅 خسرت! الخصم تخلّص من كل حجارته أولاً.';
        render();
        return;
      }
      if (byPlayer) {
        turn = 'ai';
        status = 'دور الخصم...';
        render();
        aiTimer = setTimeout(aiTurn, 750);
      } else {
        turn = 'player';
        passes = 0;
        status = 'دورك! اختر حجراً من يدك.';
        render();
      }
    }

    function aiTurn() {
      if (destroyed || over) return;
      turn = 'ai';
      // اسحب حتى تجد حجراً قابلاً للعب
      let playable = aiHand.filter(isPlayable);
      while (playable.length === 0 && boneyard.length > 0) {
        aiHand.push(boneyard.pop());
        playable = aiHand.filter(isPlayable);
      }
      if (playable.length > 0) {
        // اختر الحجر الأثقل
        playable.sort((x, y) => (y.a + y.b) - (x.a + x.b) || (y.a === y.b ? 1 : 0) - (x.a === x.b ? 1 : 0));
        const tile = playable[0];
        aiHand = aiHand.filter((t) => t.id !== tile.id);
        const f = fitsSides(tile);
        const side = f.right ? 'right' : 'left';
        placeOnChain(tile, side);
        afterPlace(false);
        return;
      }
      // لا يوجد حجر قابل للعب
      passes++;
      if (passes >= 2) {
        finishBlock();
        return;
      }
      status = 'لا يملك الخصم حجراً مناسباً — مرّر الدور. دورك الآن!';
      turn = 'player';
      render();
    }

    function onTileClick(id) {
      if (over || turn !== 'player') return;
      const tile = playerHand.find((t) => t.id === id);
      if (!tile) return;
      const f = fitsSides(tile);
      if (!f.left && !f.right) return;
      if (f.left && f.right && chain.length > 0) {
        pendingTile = tile;
        render();
        return;
      }
      playPlayer(tile, f.right ? 'right' : 'left');
    }

    function playPlayer(tile, side) {
      playerHand = playerHand.filter((t) => t.id !== tile.id);
      placeOnChain(tile, side);
      afterPlace(true);
    }

    function playerDraw() {
      if (over || turn !== 'player' || boneyard.length === 0) return;
      playerHand.push(boneyard.pop());
      const playable = playerHand.some(isPlayable);
      status = playable ? 'سحبت حجراً — يمكنك اللعب الآن.' : 'سحبت حجراً غير مناسب. اسحب مرة أخرى أو مرّر.';
      render();
    }

    function playerPass() {
      if (over || turn !== 'player') return;
      if (boneyard.length > 0 && !playerHand.some(isPlayable)) return; // يجب السحب أولاً
      passes++;
      if (passes >= 2) {
        finishBlock();
        return;
      }
      status = 'مرّرت الدور... دور الخصم.';
      turn = 'ai';
      render();
      aiTimer = setTimeout(aiTurn, 700);
    }

    function render() {
      const playableNow = turn === 'player' && !over;
      const playerCanPlay = playerHand.some(isPlayable);
      const e = chain.length > 0 ? ends() : null;

      // سلسلة الدومينو
      let chainHTML = '';
      if (chain.length === 0) {
        chainHTML = '<span class="empty-msg">ضع أول حجر هنا</span>';
      } else {
        for (const t of chain) {
          chainHTML += tileHTML(t.a, t.b, { v: t.a === t.b, sm: true });
        }
      }

      // يد اللاعب
      let handHTML = '';
      for (const t of playerHand) {
        const can = playableNow && isPlayable(t);
        const sel = pendingTile && pendingTile.id === t.id ? 'selected' : '';
        handHTML += `<button class="dom-btn ${can ? 'playable' : ''} ${sel}" data-id="${t.id}" aria-label="حجر ${t.a} و ${t.b}">${tileHTML(t.a, t.b)}</button>`;
      }
      if (playerHand.length === 0) handHTML = '<span class="empty-msg" style="color:#94a3b8;font-size:14px">لا حجارة في يدك</span>';

      // يد الخصم (مخفية)
      let aiHTML = '';
      for (let i = 0; i < aiHand.length; i++) aiHTML += backHTML();

      let sidePick = '';
      if (pendingTile) {
        sidePick = `
          <div class="dom-side-pick">
            <span>الحجر يناسب الطرفين — اختر الجهة:</span>
            <button class="btn small" data-side="left">◀ اليسار (${e.left})</button>
            <button class="btn small" data-side="right">اليمين (${e.right}) ▶</button>
            <button class="btn small ghost" data-side="cancel">إلغاء</button>
          </div>`;
      }

      let actions = '';
      if (turn === 'player' && !over && !playerCanPlay && !pendingTile) {
        if (boneyard.length > 0) {
          actions = `<div style="display:flex;justify-content:center"><button class="btn small" id="domDraw">اسحب من الكومة (${boneyard.length})</button></div>`;
        } else {
          actions = `<div style="display:flex;justify-content:center"><button class="btn small ghost" id="domPass">لا يوجد حجر مناسب — تمرير الدور</button></div>`;
        }
      }

      wrap.innerHTML = `
        <div class="hud">
          <div class="chip">الخصم: <b>${aiHand.length}</b> حجر</div>
          <div class="chip">الكومة: <b>${boneyard.length}</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="domNew">لعبة جديدة</button>
        </div>
        <div class="dom-label">حجارة الخصم</div>
        <div class="dom-hand" style="min-height:0">${aiHTML || '<span style="color:#64748b;font-size:13px">—</span>'}</div>
        <div class="dom-board-area">
          <div class="dom-chain">${chainHTML}</div>
        </div>
        <div class="ttt-status">${status}</div>
        ${sidePick}
        ${actions}
        <div class="dom-hand-area">
          <div class="dom-label">حجارتي (${playerHand.length}) — الأخضر قابل للعب</div>
          <div class="dom-hand">${handHTML}</div>
        </div>`;
    }

    function onClick(e) {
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
          playPlayer(tile, side);
        }
        return;
      }
      if (e.target.closest('#domDraw')) playerDraw();
      else if (e.target.closest('#domPass')) playerPass();
      else if (e.target.closest('#domNew')) newGame();
    }

    wrap.addEventListener('click', onClick);
    newGame();

    return () => {
      destroyed = true;
      clearTimeout(aiTimer);
    };
  },
};
