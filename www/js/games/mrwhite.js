// مستر وايت — لعبة جماعية على نفس الجهاز: الجميع يعرفون الكلمة السرية إلا مستر وايت، ومتخفٍّ معه كلمة مختلفة
import { getLang } from '../i18n.js';
import { sfx } from '../sfx.js';

// نصوص اللعبة: [العربية، الإنجليزية، الفرنسية]
const TXT = {
  gtitle: ['مستر وايت', 'Mr. White', 'M. White'],
  lead: ['العبوا معاً على نفس الجهاز. أغلب اللاعبين يعرفون الكلمة السرية. واحد منهم مستر وايت لا يعرف الكلمة، وواحد متخفٍّ معه كلمة مختلفة قليلاً.', 'Play together on one device. Most players know the secret word. One is Mr. White and does not know it, and one is Undercover with a slightly different word.', 'Jouez ensemble sur un appareil. La plupart connaissent le mot secret. Un joueur est M. White et ne le connaît pas, un autre est infiltré avec un mot légèrement différent.'],
  rolesLine: ['🕵️ مستر وايت  •  🎭 متخفٍّ  •  👥 الباقي أبرياء', '🕵️ Mr. White  •  🎭 Undercover  •  👥 The rest are civilians', '🕵️ M. White  •  🎭 Infiltré  •  👥 Les autres sont civils'],
  count: ['عدد اللاعبين', 'Number of players', 'Nombre de joueurs'],
  start: ['ابدأ اللعبة', 'Start game', 'Commencer'],
  player: ['اللاعب {n}', 'Player {n}', 'Joueur {n}'],
  revealProgress: ['اللاعب {i} من {n}', 'Player {i} of {n}', 'Joueur {i} sur {n}'],
  handTo: ['مرّر الجهاز إلى {name} ثم اضغط لكشف الكلمة.', 'Pass the device to {name}, then tap to reveal the word.', 'Passe l’appareil à {name}, puis touche pour voir le mot.'],
  show: ['اكشف الكلمة', 'Reveal word', 'Voir le mot'],
  secret: ['الكلمة السرية', 'Secret word', 'Mot secret'],
  remember: ['تذكّرها ولا تُظهرها لأحد.', 'Remember it and show nobody.', 'Retiens-le et ne le montre à personne.'],
  youAreWhite: ['🕵️ أنت مستر وايت!', '🕵️ You are Mr. White!', '🕵️ Tu es M. White !'],
  whiteHint: ['لا تعرف الكلمة السرية. اسمع وصف الآخرين وتصرّف كأنك تعرفها!', 'You do not know the secret word. Listen to the others and act like you know it!', 'Tu ne connais pas le mot secret. Écoute les autres et fais comme si tu le savais !'],
  youAreUnder: ['🎭 أنت المتخفي!', '🎭 You are Undercover!', '🎭 Tu es l’infiltré !'],
  underHint: ['كلمتك مختلفة قليلاً عن كلمة بقية اللاعبين. اسمع وصفهم وتصرّف كأن كلمتك هي الصحيحة!', 'Your word is slightly different from the others. Listen to them and act like your word is the right one!', 'Ton mot est légèrement différent de celui des autres. Écoute-les et fais comme si ton mot était le bon !'],
  hideNext: ['أخفِ ومرّر للاعب التالي', 'Hide and pass to next player', 'Cacher et passer au joueur suivant'],
  hideDone: ['أخفِ وابدأ الوصف', 'Hide and start describing', 'Cacher et commencer'],
  describeTitle: ['🗣️ دور الوصف', '🗣️ Describing round', '🗣️ Tour de description'],
  describeDesc: ['كل لاعب يقول كلمة واحدة فقط تصف كلمته. لا تقل الكلمة نفسها!', 'Each player says one word that describes their word. Do not say the word itself!', 'Chaque joueur dit un seul mot qui décrit son mot. Ne dis pas le mot lui-même !'],
  starts: ['يبدأ {name} ثم الباقون بالترتيب.', '{name} starts, then the others in order.', '{name} commence, puis les autres dans l’ordre.'],
  toVote: ['انتقل إلى التصويت', 'Go to voting', 'Passer au vote'],
  voteTitle: ['🗳️ التصويت', '🗳️ Voting', '🗳️ Vote'],
  voteDesc: ['اتفقوا معاً: من هو مستر وايت أو المتخفي؟ اضغطوا على اسمه.', 'Agree together: who is Mr. White or the Undercover? Tap their name.', 'Mettez-vous d’accord : qui est M. White ou l’infiltré ? Touchez son nom.'],
  caughtTitle: ['🕵️ تم كشف مستر وايت!', '🕵️ Mr. White is caught!', '🕵️ M. White est démasqué !'],
  caughtDesc: ['{name} هو مستر وايت. لديه محاولة أخيرة: خمّن الكلمة السرية.', '{name} is Mr. White. One last chance: guess the secret word.', '{name} est M. White. Une dernière chance : devine le mot secret.'],
  caughtUnderTitle: ['🎭 تم كشف المتخفي!', '🎭 The Undercover is caught!', '🎭 L’infiltré est démasqué !'],
  caughtUnderDesc: ['{name} هو المتخفي. لديه محاولة أخيرة: خمّن الكلمة السرية.', '{name} is the Undercover. One last chance: guess the secret word.', '{name} est l’infiltré. Une dernière chance : devine le mot secret.'],
  guessRight: ['✅ خمّن الكلمة الصحيحة', '✅ Guessed the word right', '✅ A deviné le mot'],
  guessWrong: ['❌ لم يعرف الكلمة', '❌ Did not guess the word', '❌ N’a pas trouvé le mot'],
  rImpostorsCiv: ['🎭 فاز المحتالان! مستر وايت ({w}) والمتخفي ({u})', '🎭 The two impostors win! Mr. White ({w}) and the Undercover ({u})', '🎭 Les deux imposteurs gagnent ! M. White ({w}) et l’infiltré ({u})'],
  rWhiteGuess: ['🎭 خمّن مستر وايت ({w}) الكلمة الصحيحة — فاز المحتالان معاً!', '🎭 Mr. White ({w}) guessed the word right — the two impostors win!', '🎭 M. White ({w}) a deviné le mot — les deux imposteurs gagnent !'],
  rUnderGuess: ['🎭 خمّن المتخفي ({u}) الكلمة الصحيحة — فاز المحتالان معاً!', '🎭 The Undercover ({u}) guessed the word right — the two impostors win!', '🎭 L’infiltré ({u}) a deviné le mot — les deux imposteurs gagnent !'],
  rWhiteVote: ['🎉 فاز اللاعبون! مستر وايت ({w}) لم يخمّن الكلمة، والمتخفي ({u}) لم يُكشف.', '🎉 The players win! Mr. White ({w}) did not guess the word, and the Undercover ({u}) was not caught.', '🎉 Les joueurs gagnent ! M. White ({w}) n’a pas trouvé le mot et l’infiltré ({u}) n’a pas été démasqué.'],
  rUnderVote: ['🎉 فاز اللاعبون! المتخفي ({u}) لم يخمّن الكلمة، ومستر وايت ({w}) لم يُكشف.', '🎉 The players win! The Undercover ({u}) did not guess the word, and Mr. White ({w}) was not caught.', '🎉 Les joueurs gagnent ! L’infiltré ({u}) n’a pas trouvé le mot et M. White ({w}) n’a pas été démasqué.'],
  wasWord: ['الكلمة السرية', 'Secret word', 'Mot secret'],
  wasUnderWord: ['كلمة المتخفي', 'Undercover word', 'Mot de l’infiltré'],
  wasWhite: ['مستر وايت', 'Mr. White', 'M. White'],
  wasUnder: ['المتخفي', 'Undercover', 'Infiltré'],
  scores: ['النقاط', 'Scores', 'Scores'],
  nextRound: ['جولة جديدة', 'New round', 'Nouvelle manche'],
  changePlayers: ['تغيير اللاعبين', 'Change players', 'Changer les joueurs'],
};
const LOCS = ['ar', 'en', 'fr'];
// دالة T المحلية: لمفاتيح هذا الملف فقط
function T(key, vars) {
  const short = key === 'g.mrwhite.title' ? 'gtitle' : key.replace(/^mw\./, '');
  const row = TXT[short];
  let s = row ? row[LOCS.indexOf(getLang())] || row[1] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s;
}
// كلمة بثلاث لغات: [العربية، الإنجليزية، الفرنسية]
function W(arr) {
  return arr[LOCS.indexOf(getLang())] || arr[0];
}

// تنسيقات اللعبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('mwStyles')) {
  const st = document.createElement('style');
  st.id = 'mwStyles';
  st.textContent =
    '.mw-wrap{display:flex;flex-direction:column;align-items:center;width:100%}' +
    '.mw-card{width:100%;max-width:460px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;padding:20px 16px;border-radius:18px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08)}' +
    '.mw-card h3{margin:0;font-size:20px;line-height:1.5}' +
    '.mw-icon{font-size:44px;line-height:1}' +
    '.mw-lead{margin:0;color:#cbd5e1;font-size:14px;line-height:1.7}' +
    '.mw-label{color:#94a3b8;font-size:13px;font-weight:700;margin-top:4px}' +
    '.mw-count-bar{margin-bottom:0}' +
    '.mw-progress{color:#94a3b8;font-size:13px;font-weight:600}' +
    '.mw-secret{width:100%;border-radius:16px;padding:18px 14px;display:flex;flex-direction:column;align-items:center;gap:8px;border:2px solid transparent}' +
    '.mw-word-card{background:rgba(52,211,153,0.12);border-color:rgba(52,211,153,0.5)}' +
    '.mw-white-card{background:rgba(244,63,94,0.12);border-color:rgba(244,63,94,0.55)}' +
    '.mw-under-card{background:rgba(168,85,247,0.14);border-color:rgba(168,85,247,0.55)}' +
    '.mw-secret-tag{font-size:13px;color:#94a3b8;font-weight:700}' +
    '.mw-secret-word{font-size:30px;font-weight:800;color:#fff;line-height:1.3}' +
    '.mw-secret-word.mw-under-word{font-size:26px}' +
    '.mw-players{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;width:100%}' +
    '.mw-player{padding:10px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.07);color:#e2e8f0;font-size:15px;font-weight:700;transition:background 0.15s,transform 0.1s}' +
    '.mw-player:hover{background:rgba(255,255,255,0.14)}' +
    '.mw-player:active{transform:scale(0.96)}' +
    '.mw-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}' +
    '.mw-badge-line{padding:8px 14px;border-radius:999px;background:rgba(129,140,248,0.15);color:#c7d2fe;font-size:13px;font-weight:700}' +
    '.mw-reveal{width:100%;display:flex;flex-direction:column;gap:8px}' +
    '.mw-reveal-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(255,255,255,0.06);font-size:14px;color:#94a3b8}' +
    '.mw-reveal-row b{color:#fff;font-size:16px}' +
    '.mw-score-list{width:100%;display:flex;flex-direction:column;gap:6px}' +
    '.mw-score-row{display:flex;align-items:center;gap:10px;padding:8px 14px;border-radius:10px;background:rgba(255,255,255,0.05);font-size:14px}' +
    '.mw-score-row.impostor{background:rgba(168,85,247,0.16)}' +
    '.mw-rank{width:20px;color:#94a3b8;font-weight:700}' +
    '.mw-name{flex:1;text-align:start;color:#e2e8f0;font-weight:600}' +
    '.mw-score-row b{color:#fff}';
  document.head.appendChild(st);
}

// أزواج الكلمات: [كلمة الأبرياء، كلمة المتخفي] بثلاث لغات
const PAIRS = [
  { civ: ['تفاحة', 'Apple', 'Pomme'], und: ['كمثرى', 'Pear', 'Poire'] },
  { civ: ['شمس', 'Sun', 'Soleil'], und: ['قمر', 'Moon', 'Lune'] },
  { civ: ['قطار', 'Train', 'Train'], und: ['طائرة', 'Plane', 'Avion'] },
  { civ: ['مدرسة', 'School', 'École'], und: ['جامعة', 'University', 'Université'] },
  { civ: ['بحر', 'Sea', 'Mer'], und: ['نهر', 'River', 'Rivière'] },
  { civ: ['ملعب', 'Stadium', 'Stade'], und: ['صالة رياضية', 'Gym', 'Salle de sport'] },
  { civ: ['هاتف', 'Phone', 'Téléphone'], und: ['حاسوب', 'Computer', 'Ordinateur'] },
  { civ: ['كتاب', 'Book', 'Livre'], und: ['قصة', 'Story', 'Histoire'] },
  { civ: ['مطر', 'Rain', 'Pluie'], und: ['ثلج', 'Snow', 'Neige'] },
  { civ: ['حذاء', 'Shoe', 'Chaussure'], und: ['جوارب', 'Socks', 'Chaussettes'] },
  { civ: ['جبل', 'Mountain', 'Montagne'], und: ['تل', 'Hill', 'Colline'] },
  { civ: ['سمكة', 'Fish', 'Poisson'], und: ['دلفين', 'Dolphin', 'Dauphin'] },
  { civ: ['بيت', 'House', 'Maison'], und: ['خيمة', 'Tent', 'Tente'] },
  { civ: ['قلم', 'Pen', 'Stylo'], und: ['قلم رصاص', 'Pencil', 'Crayon'] },
  { civ: ['باب', 'Door', 'Porte'], und: ['نافذة', 'Window', 'Fenêtre'] },
  { civ: ['عصير', 'Juice', 'Jus'], und: ['حليب', 'Milk', 'Lait'] },
  { civ: ['جسر', 'Bridge', 'Pont'], und: ['نفق', 'Tunnel', 'Tunnel'] },
  { civ: ['ساعة', 'Clock', 'Horloge'], und: ['منبه', 'Alarm clock', 'Réveil'] },
  { civ: ['شاي', 'Tea', 'Thé'], und: ['قهوة', 'Coffee', 'Café'] },
  { civ: ['كرة قدم', 'Football', 'Football'], und: ['كرة سلة', 'Basketball', 'Basket'] },
];

export const mrwhite = {
  id: 'mrwhite',
  multiplayer: true,
  mpBadge: { ar: '3+ لاعبين', en: '3+ players', fr: '3+ joueurs' },
  title: { ar: 'مستر وايت', en: 'Mr. White', fr: 'M. White' },
  icon: '🕵️',
  desc: {
    ar: 'لعبة جماعية: مستر وايت لا يعرف الكلمة، ومتخفٍّ معه كلمة مغايرة — اكتشفوهم!',
    en: 'Party game: Mr. White does not know the word, and an Undercover has a different one — find them!',
    fr: 'Jeu à plusieurs : M. White ignore le mot et un infiltré en a un autre — démasquez-les !',
  },
  c1: '#f43f5e',
  c2: '#7f1d1d',
  mount(root) {
    let count = 4;
    let players = [];
    let phase = 'setup'; // setup | reveal | describe | vote | guess | result
    let revealIdx = 0;
    let revealed = false;
    let whiteIdx = 0;
    let underIdx = 1;
    let lastWhite = -1;
    let civWord = PAIRS[0].civ;
    let undWord = PAIRS[0].und;
    let starter = 0;

    const wrap = document.createElement('div');
    wrap.className = 'mw-wrap';
    root.appendChild(wrap);

    function nameOf(i) {
      return T('mw.player', { n: i + 1 });
    }

    function paintSetup() {
      phase = 'setup';
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-icon">🕵️</div>
          <h3>${T('g.mrwhite.title')}</h3>
          <p class="mw-lead">${T('mw.lead')}</p>
          <div class="mw-badge-line">${T('mw.rolesLine')}</div>
          <div class="mw-label">${T('mw.count')}</div>
          <div class="mode-bar mw-count-bar">
            ${[3, 4, 5, 6, 7, 8, 9, 10]
              .map((n) => `<button class="mode-btn ${n === count ? 'active' : ''}" data-count="${n}">${n}</button>`)
              .join('')}
          </div>
          <button class="btn" id="mwStart">${T('mw.start')}</button>
        </div>`;
      wrap.querySelectorAll('.mode-btn[data-count]').forEach((b) => {
        b.addEventListener('click', () => {
          if (count === Number(b.dataset.count)) return;
          sfx.click();
          count = Number(b.dataset.count);
          paintSetup();
        });
      });
      wrap.querySelector('#mwStart').addEventListener('click', () => {
        sfx.click();
        players = Array.from({ length: count }, (_, i) => ({ name: nameOf(i), score: 0 }));
        lastWhite = -1;
        newRound();
      });
    }

    function newRound() {
      const pair = PAIRS[Math.floor(Math.random() * PAIRS.length)];
      civWord = pair.civ;
      undWord = pair.und;
      const n = players.length;
      let w = Math.floor(Math.random() * n);
      if (n > 1 && w === lastWhite) w = (w + 1 + Math.floor(Math.random() * (n - 1))) % n;
      whiteIdx = w;
      lastWhite = w;
      underIdx = (w + 1 + Math.floor(Math.random() * (n - 1))) % n;
      starter = Math.floor(Math.random() * n);
      revealIdx = 0;
      revealed = false;
      paintReveal();
    }

    function paintReveal() {
      phase = 'reveal';
      const name = players[revealIdx].name;
      const isWhite = revealIdx === whiteIdx;
      const isUnder = revealIdx === underIdx;
      const last = revealIdx === players.length - 1;
      let body = '';
      if (!revealed) {
        body = `
          <div class="mw-icon">🤫</div>
          <h3>${name}</h3>
          <p class="mw-lead">${T('mw.handTo', { name })}</p>
          <button class="btn" id="mwShow">${T('mw.show')}</button>`;
      } else if (isWhite) {
        body = `
          <div class="mw-secret mw-white-card">
            <div class="mw-secret-tag">${name}</div>
            <div class="mw-secret-word">${T('mw.youAreWhite')}</div>
            <p class="mw-lead">${T('mw.whiteHint')}</p>
          </div>
          <button class="btn" id="mwNext">${last ? T('mw.hideDone') : T('mw.hideNext')}</button>`;
      } else if (isUnder) {
        body = `
          <div class="mw-secret mw-under-card">
            <div class="mw-secret-tag">${name}</div>
            <div class="mw-secret-word">${T('mw.youAreUnder')}</div>
            <div class="mw-secret-word mw-under-word">${W(undWord)}</div>
            <p class="mw-lead">${T('mw.underHint')}</p>
          </div>
          <button class="btn" id="mwNext">${last ? T('mw.hideDone') : T('mw.hideNext')}</button>`;
      } else {
        body = `
          <div class="mw-secret mw-word-card">
            <div class="mw-secret-tag">${name} • ${T('mw.secret')}</div>
            <div class="mw-secret-word">${W(civWord)}</div>
            <p class="mw-lead">${T('mw.remember')}</p>
          </div>
          <button class="btn" id="mwNext">${last ? T('mw.hideDone') : T('mw.hideNext')}</button>`;
      }
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-progress">${T('mw.revealProgress', { i: revealIdx + 1, n: players.length })}</div>
          ${body}
        </div>`;
      const showBtn = wrap.querySelector('#mwShow');
      if (showBtn) {
        showBtn.addEventListener('click', () => {
          sfx.flip();
          revealed = true;
          paintReveal();
        });
      }
      const nextBtn = wrap.querySelector('#mwNext');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          sfx.click();
          revealed = false;
          if (revealIdx < players.length - 1) {
            revealIdx++;
            paintReveal();
          } else {
            paintDescribe();
          }
        });
      }
    }

    function paintDescribe() {
      phase = 'describe';
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-icon">🗣️</div>
          <h3>${T('mw.describeTitle')}</h3>
          <p class="mw-lead">${T('mw.describeDesc')}</p>
          <div class="mw-badge-line">${T('mw.starts', { name: players[starter].name })}</div>
          <button class="btn" id="mwVote">${T('mw.toVote')}</button>
        </div>`;
      wrap.querySelector('#mwVote').addEventListener('click', () => {
        sfx.click();
        paintVote();
      });
    }

    function paintVote() {
      phase = 'vote';
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-icon">🗳️</div>
          <h3>${T('mw.voteTitle')}</h3>
          <p class="mw-lead">${T('mw.voteDesc')}</p>
          <div class="mw-players">
            ${players.map((p, i) => `<button class="mw-player" data-i="${i}">${p.name}</button>`).join('')}
          </div>
        </div>`;
      wrap.querySelectorAll('.mw-player').forEach((b) => {
        b.addEventListener('click', () => {
          sfx.click();
          const accused = Number(b.dataset.i);
          if (accused === whiteIdx) paintGuess('white');
          else if (accused === underIdx) paintGuess('under');
          else resolve('civilian');
        });
      });
    }

    function paintGuess(role) {
      phase = 'guess';
      const w = players[role === 'white' ? whiteIdx : underIdx];
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-icon">${role === 'white' ? '🕵️' : '🎭'}</div>
          <h3>${T(role === 'white' ? 'mw.caughtTitle' : 'mw.caughtUnderTitle')}</h3>
          <p class="mw-lead">${T(role === 'white' ? 'mw.caughtDesc' : 'mw.caughtUnderDesc', { name: w.name })}</p>
          <div class="mw-actions">
            <button class="btn" id="mwRight">${T('mw.guessRight')}</button>
            <button class="btn ghost" id="mwWrong">${T('mw.guessWrong')}</button>
          </div>
        </div>`;
      wrap.querySelector('#mwRight').addEventListener('click', () => resolve(role === 'white' ? 'whiteRight' : 'underRight'));
      wrap.querySelector('#mwWrong').addEventListener('click', () => resolve(role === 'white' ? 'whiteWrong' : 'underWrong'));
    }

    function resolve(kind) {
      const w = players[whiteIdx].name;
      const u = players[underIdx].name;
      const impostors = [whiteIdx, underIdx];
      if (kind === 'civilian' || kind === 'whiteRight' || kind === 'underRight') {
        for (const i of impostors) players[i].score += 1;
        paintResult(T(kind === 'civilian' ? 'mw.rImpostorsCiv' : kind === 'whiteRight' ? 'mw.rWhiteGuess' : 'mw.rUnderGuess', { w, u }));
      } else if (kind === 'whiteWrong') {
        for (let i = 0; i < players.length; i++) if (i !== whiteIdx && i !== underIdx) players[i].score += 1;
        players[underIdx].score += 1;
        paintResult(T('mw.rWhiteVote', { w, u }));
      } else {
        for (let i = 0; i < players.length; i++) if (i !== whiteIdx && i !== underIdx) players[i].score += 1;
        players[whiteIdx].score += 1;
        paintResult(T('mw.rUnderVote', { w, u }));
      }
    }

    function paintResult(headline) {
      phase = 'result';
      sfx.win();
      const sorted = players
        .map((p, i) => ({ name: p.name, score: p.score, i }))
        .sort((a, b) => b.score - a.score || a.i - b.i);
      wrap.innerHTML = `
        <div class="mw-card">
          <div class="mw-icon">🏁</div>
          <h3>${headline}</h3>
          <div class="mw-reveal">
            <div class="mw-reveal-row"><span>${T('mw.wasWord')}</span><b>${W(civWord)}</b></div>
            <div class="mw-reveal-row"><span>${T('mw.wasUnderWord')}</span><b>🎭 ${W(undWord)}</b></div>
            <div class="mw-reveal-row"><span>${T('mw.wasWhite')}</span><b>🕵️ ${players[whiteIdx].name}</b></div>
            <div class="mw-reveal-row"><span>${T('mw.wasUnder')}</span><b>🎭 ${players[underIdx].name}</b></div>
          </div>
          <div class="mw-label">${T('mw.scores')}</div>
          <div class="mw-score-list">
            ${sorted
              .map(
                (p, r) => `
              <div class="mw-score-row ${p.i === whiteIdx || p.i === underIdx ? 'impostor' : ''}">
                <span class="mw-rank">${r + 1}</span>
                <span class="mw-name">${p.name}${p.i === whiteIdx ? ' 🕵️' : p.i === underIdx ? ' 🎭' : ''}</span>
                <b>${p.score}</b>
              </div>`
              )
              .join('')}
          </div>
          <div class="mw-actions">
            <button class="btn" id="mwNextRound">${T('mw.nextRound')}</button>
            <button class="btn ghost" id="mwChange">${T('mw.changePlayers')}</button>
          </div>
        </div>`;
      wrap.querySelector('#mwNextRound').addEventListener('click', () => {
        sfx.click();
        newRound();
      });
      wrap.querySelector('#mwChange').addEventListener('click', () => {
        sfx.click();
        paintSetup();
      });
    }

    paintSetup();

    return () => {
      phase = 'setup';
    };
  },
};
