// الترجمات: العربية والإنجليزية والفرنسية
export const LANGS = [
  { id: 'ar', name: 'العربية', flag: '🇸🇦', dir: 'rtl' },
  { id: 'en', name: 'English', flag: '🇬🇧', dir: 'ltr' },
  { id: 'fr', name: 'Français', flag: '🇫🇷', dir: 'ltr' },
];

// كل مفتاح: [العربية، الإنجليزية، الفرنسية]
const DICT = {
  'app.title': ['صالة الألعاب', 'Games Hall', 'Salle de jeux'],
  'app.badge': ['{n} ألعاب في مكان واحد', '{n} games in one place', '{n} jeux au même endroit'],
  'app.subtitle': ['اختر لعبة وابدأ اللعب', 'Choose a game and start playing', 'Choisis un jeu et commence à jouer'],
  'app.play': ['العب ←', 'Play →', 'Jouer →'],
  'app.footer': ['أفضل النتائج تُحفظ تلقائياً في متصفحك', 'Best scores are saved automatically in your browser', 'Tes meilleurs scores sont enregistrés automatiquement dans ton navigateur'],
  'app.version': ['الإصدار {v}', 'Version {v}', 'Version {v}'],
  'app.back': ['رجوع', 'Back', 'Retour'],
  'nav.language': ['اللغة', 'Language', 'Langue'],
  'nav.settings': ['الإعدادات', 'Settings', 'Paramètres'],
  'nav.friends': ['لعب جماعي', 'Play with friends', 'Jouer avec des amis'],
  'nav.sound': ['الصوت', 'Sound', 'Son'],

  'lang.title': ['اللغة', 'Language', 'Langue'],
  'lang.subtitle': ['اختر لغة التطبيق', 'Choose the app language', 'Choisis la langue de l’application'],

  'friends.title': ['👥 لعب جماعي مع الأصحاب', '👥 Play with friends', '👥 Jouer avec des amis'],
  'friends.desc': ['على نفس الجهاز — بدون إنترنت ولا حساب', 'On the same device — no internet, no account', 'Sur le même appareil — sans internet ni compte'],
  'friends.badge': ['لاعبان', '2 players', '2 joueurs'],

  'set.title': ['الإعدادات', 'Settings', 'Paramètres'],
  'set.car': ['التحكم في السيارة', 'Car controls', 'Contrôles de la voiture'],
  'set.style': ['أسلوب التحكم', 'Control style', 'Type de contrôle'],
  'set.buttons': ['أزرار', 'Buttons', 'Boutons'],
  'set.buttonsDesc': ['أزرار يسار ويمين وتشغيل وفرامل', 'Left, right, gas and brake buttons', 'Boutons gauche, droite, accélérer et freiner'],
  'set.wheel': ['مقود', 'Steering wheel', 'Volant'],
  'set.wheelDesc': ['أدر المقود بإصبعك', 'Turn the wheel with your finger', 'Tourne le volant avec ton doigt'],
  'set.drag': ['سحب', 'Drag', 'Glisser'],
  'set.dragDesc': ['اسحب على الشاشة للانحراف', 'Drag on the screen to steer', 'Glisse sur l’écran pour tourner'],
  'set.size': ['حجم الأزرار', 'Button size', 'Taille des boutons'],
  'set.small': ['صغير', 'Small', 'Petit'],
  'set.medium': ['متوسط', 'Medium', 'Moyen'],
  'set.large': ['كبير', 'Large', 'Grand'],
  'set.swap': ['تبديل جهة الأزرار', 'Swap button sides', 'Inverser les côtés des boutons'],
  'set.swapDesc': ['اجعل أزرار التوجيه في اليمين', 'Put the steering buttons on the right', 'Mettre la direction à droite'],
  'set.sens': ['حساسية التوجيه', 'Steering sensitivity', 'Sensibilité de la direction'],
  'set.low': ['منخفضة', 'Low', 'Faible'],
  'set.normal': ['عادية', 'Normal', 'Normale'],
  'set.high': ['عالية', 'High', 'Élevée'],
  'set.reset': ['إعادة الافتراضي', 'Reset to default', 'Réinitialiser'],
  'set.done': ['تم', 'Done', 'Terminé'],
  'set.note': ['تُحفظ الإعدادات تلقائياً', 'Settings are saved automatically', 'Les réglages sont enregistrés automatiquement'],

  'g.snake.title': ['الثعبان', 'Snake', 'Serpent'],
  'g.snake.desc': ['اجمع التفاح وانمُ، ولا تصطدم بالحواف أو بنفسك', 'Eat apples and grow. Do not hit the walls or yourself', 'Mange des pommes et grandis. Ne touche ni les murs ni ton corps'],
  'g.pool.title': ['حوض الكور', 'Ball Pit', 'Bac à balles'],
  'g.pool.desc': ['كور ملوّنة تتقافز وتتصادم — اسحب وارمِ وأضف كوراً', 'Colorful balls bounce and collide. Drag, throw and add balls', 'Des balles colorées rebondissent. Glisse, lance et ajoute des balles'],
  'g.chess.title': ['الشطرنج', 'Chess', 'Échecs'],
  'g.chess.desc': ['شطرنج كلاسيكي للاعبَين على نفس الشاشة', 'Classic chess for two players on one screen', 'Échecs classiques pour deux joueurs sur un écran'],
  'g.dominoes.title': ['الدومينو', 'Dominoes', 'Dominos'],
  'g.dominoes.desc': ['دومينو كلاسيكي ضد الكمبيوتر أو مع صديق', 'Classic dominoes against the computer or a friend', 'Dominos classiques contre l’ordinateur ou un ami'],
  'g.memory.title': ['لعبة الذاكرة', 'Memory', 'Memory'],
  'g.memory.desc': ['اقلب البطاقات واعثر على كل الأزواج المتشابهة', 'Flip the cards and find all matching pairs', 'Retourne les cartes et trouve toutes les paires'],
  'g.tictactoe.title': ['إكس أو', 'Tic-Tac-Toe', 'Morpion'],
  'g.tictactoe.desc': ['تحدَّ الكمبيوتر أو العب مع صديق على نفس الجهاز', 'Play against the computer or a friend on the same device', 'Joue contre l’ordinateur ou un ami sur le même appareil'],
  'g.drive.title': ['قيادة السيارات', 'Car Driving', 'Conduite de voiture'],
  'g.drive.desc': ['سُق بين السيارات بثلاثة منظورات وتحكم قابل للتخصيص', 'Drive through traffic with three views and custom controls', 'Conduis dans la circulation avec trois vues et des contrôles personnalisables'],
  'g.glowhockey.title': ['Glow Hockey', 'Glow Hockey', 'Glow Hockey'],
  'g.glowhockey.desc': ['هوكي هوائي متوهج — ضد الكمبيوتر أو لاعبَين على نفس الجهاز', 'Neon air hockey — against the computer or two players on one device', 'Air hockey néon — contre l’ordinateur ou deux joueurs sur un appareil'],
  'g.ballpool.title': ['Ball Pool', 'Ball Pool', 'Ball Pool'],
  'g.ballpool.desc': ['بلياردو الكور — صوّب واضرب الكور في الثقوب: تدريب أو لاعبَين', 'Billiards — aim and shoot balls into the pockets: practice or two players', 'Billard — vise et rentre les billes dans les trous : entraînement ou deux joueurs'],
  'g.ludo.title': ['اللودو', 'Ludo', 'Ludo'],
  'g.ludo.desc': ['لودو كلاسيكي — ضد الكمبيوتر أو منفرد أو مع الأصدقاء: لاعبان أو 3 أو 4 لاعبين', 'Classic Ludo — vs computer, solo, or with friends: 2, 3 or 4 players', 'Ludo classique — contre l’ordinateur, solo ou entre amis : 2, 3 ou 4 joueurs'],

  'c.score': ['النقاط', 'Score', 'Score'],
  'c.best': ['الأفضل', 'Best', 'Record'],
  'c.restart': ['إعادة', 'Restart', 'Recommencer'],
  'c.newGame': ['لعبة جديدة', 'New game', 'Nouvelle partie'],
  'c.playAgain': ['إعادة اللعب', 'Play again', 'Rejouer'],
  'c.pause': ['إيقاف مؤقت', 'Pause', 'Pause'],
  'c.resume': ['متابعة', 'Resume', 'Reprendre'],
  'c.player1': ['اللاعب 1', 'Player 1', 'Joueur 1'],
  'c.player2': ['اللاعب 2', 'Player 2', 'Joueur 2'],
  'c.cpu': ['الكمبيوتر', 'Computer', 'Ordinateur'],
  'c.draw': ['تعادل', 'Draw', 'Match nul'],
  'c.twoPlayers': ['لاعبان', '2 players', '2 joueurs'],
  'c.vsCpu': ['ضد الكمبيوتر', 'Vs computer', 'Contre l’ordinateur'],
  'c.pauseHint': ['اضغط متابعة أو مسافة للحل', 'Press Resume or Space to continue', 'Appuie sur Reprendre ou Espace pour continuer'],

  'sn.hint': ['استخدم الأسهم أو WASD أو الأزرار بالأسفل • اسحب على الشاشة أيضاً', 'Use arrows, WASD or the buttons below • You can also swipe on the screen', 'Utilise les flèches, WASD ou les boutons • Tu peux aussi glisser sur l’écran'],
  'sn.pausedTitle': ['⏸ متوقف مؤقتاً', '⏸ Paused', '⏸ En pause'],
  'sn.over': ['💥 انتهت اللعبة', '💥 Game over', '💥 Partie terminée'],
  'sn.wall': ['اصطدمت بالحائط', 'You hit the wall', 'Tu as touché le mur'],
  'sn.self': ['اصطدمت بنفسك', 'You hit yourself', 'Tu t’es mordu'],
  'sn.msg': ['{reason} — نقاطك: {score}{record}', '{reason} — Score: {score}{record}', '{reason} — Score : {score}{record}'],
  'sn.record': [' (رقم قياسي جديد!)', ' (new record!)', ' (nouveau record !)'],

  'pl.count': ['عدد الكور', 'Balls', 'Balles'],
  'pl.add': ['+ إضافة 10', '+ Add 10', '+ Ajouter 10'],
  'pl.refill': ['إعادة تعبئة', 'Refill', 'Remplir'],
  'pl.hint': ['اسحب أي كرة وارمِها • اضغط في الفراغ لإضافة كرة • الكور تتفاعل مع بعضها', 'Drag a ball and throw it • Tap empty space to add a ball • Balls collide with each other', 'Glisse une balle pour la lancer • Touche le vide pour ajouter une balle • Les balles rebondissent entre elles'],

  'ch.white': ['الأبيض', 'White', 'Blancs'],
  'ch.black': ['الأسود', 'Black', 'Noirs'],
  'ch.turn': ['دور {who} {icon}', '{who} to move {icon}', 'Aux {who} de jouer {icon}'],
  'ch.check': ['⚠️ كش! دور {who} {icon}', '⚠️ Check! {who} to move {icon}', '⚠️ Échec ! Aux {who} de jouer {icon}'],
  'ch.mate': ['كش مات! فاز {winner} 🏆', 'Checkmate! {winner} wins 🏆', 'Échec et mat ! Les {winner} gagnent 🏆'],
  'ch.noMoves': ['تعادل — لا حركات متاحة', 'Draw — no moves left', 'Match nul — aucun coup possible'],
  'ch.kingWon': ['فاز {winner} 🏆', '{winner} wins 🏆', 'Les {winner} gagnent 🏆'],
  'ch.undo': ['↩ تراجع', '↩ Undo', '↩ Annuler'],
  'ch.hint': ['اضغط على القطعة ثم على المربع المطلوب • الأبيض يبدأ من الأسفل • البيادق تترقّى تلقائياً إلى وزير', 'Tap a piece then a square • White starts from the bottom • Pawns promote to queen automatically', 'Touche une pièce puis une case • Les blancs commencent en bas • Les pions deviennent dame automatiquement'],

  'dm.youTurn': ['دورك! اختر حجراً من يدك.', 'Your turn! Pick a tile from your hand.', 'À toi ! Choisis un domino dans ta main.'],
  'dm.p1Turn': ['دور اللاعب 1! اختر حجراً من يدك.', 'Player 1’s turn! Pick a tile from your hand.', 'Au tour du joueur 1 ! Choisis un domino.'],
  'dm.p2Turn': ['دور اللاعب 2! اختر حجراً من يدك.', 'Player 2’s turn! Pick a tile from your hand.', 'Au tour du joueur 2 ! Choisis un domino.'],
  'dm.cpuTurn': ['دور الخصم...', 'Computer’s turn...', 'Au tour de l’ordinateur...'],
  'dm.closedWin': ['🚫 اللعبة مغلقة! حجارتك ({mine}) أقل من الخصم ({theirs}) — فزت! 🏆', '🚫 Game closed! Your pips ({mine}) are fewer than the opponent’s ({theirs}) — you win! 🏆', '🚫 Partie bloquée ! Tes points ({mine}) sont moins que ceux de l’adversaire ({theirs}) — tu gagnes ! 🏆'],
  'dm.closedLose': ['🚫 اللعبة مغلقة! حجارة الخصم ({theirs}) أقل منك ({mine}) — خسرت.', '🚫 Game closed! Opponent’s pips ({theirs}) are fewer than yours ({mine}) — you lose.', '🚫 Partie bloquée ! L’adversaire a moins de points ({theirs}) que toi ({mine}) — tu perds.'],
  'dm.closedDraw': ['🚫 اللعبة مغلقة! مجموعكما متساوٍ ({mine}) — تعادل.', '🚫 Game closed! Equal points ({mine}) — draw.', '🚫 Partie bloquée ! Égalité ({mine}).'],
  'dm.closedWin2': ['🚫 اللعبة مغلقة! فاز {winner} بمجموع أقل ({mine} مقابل {theirs}) 🏆', '🚫 Game closed! {winner} wins with fewer pips ({mine} vs {theirs}) 🏆', '🚫 Partie bloquée ! {winner} gagne avec moins de points ({mine} contre {theirs}) 🏆'],
  'dm.closedDraw2': ['🚫 اللعبة مغلقة! تعادل ({mine} لكل لاعب).', '🚫 Game closed! Draw ({mine} each).', '🚫 Partie bloquée ! Égalité ({mine} chacun).'],
  'dm.win': ['🎉 فزت! تخلّصت من كل حجارتك.', '🎉 You win! You played all your tiles.', '🎉 Tu gagnes ! Tu as posé tous tes dominos.'],
  'dm.lose': ['😅 خسرت! الخصم تخلّص من كل حجارته أولاً.', '😅 You lose! The opponent played all tiles first.', '😅 Tu perds ! L’adversaire a posé tous ses dominos en premier.'],
  'dm.pWon': ['🎉 فاز {name}! تخلّص من كل حجارته.', '🎉 {name} wins! All tiles played.', '🎉 {name} gagne ! Tous ses dominos sont posés.'],
  'dm.cpuNoMove': ['لا يملك الخصم حجراً مناسباً — مرّر الدور. دورك الآن!', 'The computer has no playable tile — pass. Your turn!', 'L’ordinateur n’a pas de domino jouable — il passe. À toi !'],
  'dm.drewPlayable': ['سحبت حجراً — يمكنك اللعب الآن.', 'You drew a tile — you can play now.', 'Tu as pioché — tu peux jouer.'],
  'dm.drewNot': ['سحبت حجراً غير مناسب. اسحب مرة أخرى أو مرّر.', 'You drew an unusable tile. Draw again or pass.', 'Tu as pioché un domino inutilisable. Pioche encore ou passe.'],
  'dm.passed': ['مرّرت الدور... دور الخصم.', 'You passed... opponent’s turn.', 'Tu passes... au tour de l’adversaire.'],
  'dm.passNotice': ['{name} لا يملك حجراً مناسباً — مرّر الدور.', '{name} has no playable tile — pass.', '{name} n’a pas de domino jouable — passe.'],
  'dm.draw': ['اسحب من الكومة ({n})', 'Draw from the stock ({n})', 'Piocher ({n})'],
  'dm.pass': ['لا يوجد حجر مناسب — تمرير الدور', 'No playable tile — pass turn', 'Aucun domino jouable — passer'],
  'dm.opp': ['الخصم', 'Opponent', 'Adversaire'],
  'dm.p1': ['اللاعب 1', 'Player 1', 'Joueur 1'],
  'dm.p2': ['اللاعب 2', 'Player 2', 'Joueur 2'],
  'dm.stock': ['الكومة', 'Stock', 'Pioche'],
  'dm.oppTiles': ['حجارة الخصم', 'Opponent’s tiles', 'Dominos de l’adversaire'],
  'dm.yourTiles': ['حجارتي ({n}) — الأخضر قابل للعب', 'My tiles ({n}) — green can be played', 'Mes dominos ({n}) — vert = jouable'],
  'dm.p1Tiles': ['حجار اللاعب 1 ({n})', 'Player 1’s tiles ({n})', 'Dominos du joueur 1 ({n})'],
  'dm.p2Tiles': ['حجار اللاعب 2 ({n})', 'Player 2’s tiles ({n})', 'Dominos du joueur 2 ({n})'],
  'dm.emptyHand': ['لا حجارة في يدك', 'No tiles in hand', 'Aucun domino en main'],
  'dm.noTiles': ['لا حجارة', 'No tiles', 'Aucun domino'],
  'dm.firstTile': ['ضع أول حجر هنا', 'Place the first tile here', 'Pose le premier domino ici'],
  'dm.sidePick': ['الحجر يناسب الطرفين — اختر الجهة:', 'This tile fits both ends — choose a side:', 'Ce domino va des deux côtés — choisis :'],
  'dm.left': ['◀ اليسار ({n})', '◀ Left ({n})', '◀ Gauche ({n})'],
  'dm.right': ['اليمين ({n}) ▶', 'Right ({n}) ▶', 'Droite ({n}) ▶'],
  'dm.cancel': ['إلغاء', 'Cancel', 'Annuler'],
  'dm.tileAria': ['حجر {a} و {b}', 'Tile {a} and {b}', 'Domino {a} et {b}'],

  'mem.moves': ['الحركات', 'Moves', 'Coups'],
  'mem.pairs': ['الأزواج', 'Pairs', 'Paires'],
  'mem.time': ['الوقت', 'Time', 'Temps'],
  'mem.sec': ['ث', 's', 's'],
  'mem.find': ['اعثر على كل الأزواج!', 'Find all matching pairs!', 'Trouve toutes les paires !'],
  'mem.card': ['بطاقة', 'Card', 'Carte'],
  'mem.win': ['🎉 مبروك! أكملت اللعبة في {moves} حركة و {sec} ثانية.', '🎉 Well done! You finished in {moves} moves and {sec} seconds.', '🎉 Bravo ! Terminé en {moves} coups et {sec} secondes.'],
  'mem.good': ['زوج صحيح! أكمل...', 'Match! Keep going...', 'Bonne paire ! Continue...'],
  'mem.bad': ['ليست متطابقتين، جرّب مجدداً.', 'Not a match, try again.', 'Pas une paire, réessaie.'],
  'mem.turn1': ['دور اللاعب 1', 'Player 1’s turn', 'Au tour du joueur 1'],
  'mem.turn2': ['دور اللاعب 2', 'Player 2’s turn', 'Au tour du joueur 2'],
  'mem.p1Score': ['اللاعب 1', 'Player 1', 'Joueur 1'],
  'mem.p2Score': ['اللاعب 2', 'Player 2', 'Joueur 2'],
  'mem.win1': ['🎉 فاز اللاعب 1! ({a} مقابل {b})', '🎉 Player 1 wins! ({a} to {b})', '🎉 Le joueur 1 gagne ! ({a} à {b})'],
  'mem.win2': ['🎉 فاز اللاعب 2! ({a} مقابل {b})', '🎉 Player 2 wins! ({a} to {b})', '🎉 Le joueur 2 gagne ! ({a} à {b})'],
  'mem.draw': ['🤝 تعادل! ({a} لكل لاعب)', '🤝 Draw! ({a} each)', '🤝 Égalité ! ({a} chacun)'],
  'mem.p1Good': ['زوج صحيح للاعب 1! أكمل...', 'Match for Player 1! Keep going...', 'Bonne paire pour le joueur 1 ! Continue...'],
  'mem.p2Good': ['زوج صحيح للاعب 2! أكمل...', 'Match for Player 2! Keep going...', 'Bonne paire pour le joueur 2 ! Continue...'],

  'tt.yourTurn': ['دورك — أنت ❌', 'Your turn — you are ❌', 'À toi — tu es ❌'],
  'tt.cpuThinking': ['الخصم يفكر...', 'Computer is thinking...', 'L’ordinateur réfléchit...'],
  'tt.turnP1': ['دور اللاعب 1 — ❌', 'Player 1’s turn — ❌', 'Au tour du joueur 1 — ❌'],
  'tt.turnP2': ['دور اللاعب 2 — ⭕', 'Player 2’s turn — ⭕', 'Au tour du joueur 2 — ⭕'],
  'tt.youWin': ['🎉 فزت! أحسنت.', '🎉 You win! Well done.', '🎉 Tu gagnes ! Bravo.'],
  'tt.youLose': ['😅 الخصم فاز هذه المرة. حاول مجدداً.', '😅 The computer won this time. Try again.', '😅 L’ordinateur gagne cette fois. Réessaie.'],
  'tt.p1Win': ['🎉 فاز اللاعب 1 (❌)!', '🎉 Player 1 (❌) wins!', '🎉 Le joueur 1 (❌) gagne !'],
  'tt.p2Win': ['🎉 فاز اللاعب 2 (⭕)!', '🎉 Player 2 (⭕) wins!', '🎉 Le joueur 2 (⭕) gagne !'],
  'tt.draw': ['🤝 تعادل!', '🤝 Draw!', '🤝 Égalité !'],
  'tt.wins': ['فوزك', 'Wins', 'Victoires'],
  'tt.draws': ['تعادل', 'Draws', 'Nuls'],
  'tt.losses': ['خسارتك', 'Losses', 'Défaites'],
  'tt.p1Wins': ['فوز اللاعب 1', 'Player 1 wins', 'Victoires J1'],
  'tt.p2Wins': ['فوز اللاعب 2', 'Player 2 wins', 'Victoires J2'],
  'tt.hintCpu': ['أنت تلعب بـ ❌ والكمبيوتر بـ ⭕', 'You play ❌ and the computer plays ⭕', 'Tu joues ❌ et l’ordinateur joue ⭕'],
  'tt.hint2p': ['اللاعب 1 يلعب ❌ واللاعب 2 يلعب ⭕', 'Player 1 plays ❌ and Player 2 plays ⭕', 'Le joueur 1 joue ❌ et le joueur 2 joue ⭕'],
  'tt.cell': ['مربع {n}', 'Square {n}', 'Case {n}'],

  'dr.speed': ['السرعة', 'Speed', 'Vitesse'],
  'dr.kmh': ['كم/س', 'km/h', 'km/h'],
  'dr.dist': ['المسافة', 'Distance', 'Distance'],
  'dr.m': ['م', 'm', 'm'],
  'dr.crashTitle': ['💥 حادث!', '💥 Crash!', '💥 Accident !'],
  'dr.crashMsg': ['اصطدمت بسيارة — المسافة: {dist} م • النقاط: {score}', 'You hit a car — Distance: {dist} m • Score: {score}', 'Tu as percuté une voiture — Distance : {dist} m • Score : {score}'],
  'dr.camChase': ['خلف السيارة', 'Behind the car', 'Derrière la voiture'],
  'dr.camHood': ['من الداخل', 'From inside', 'De l’intérieur'],
  'dr.camTop': ['من الأعلى', 'From above', 'Vue du dessus'],
  'dr.left': ['يسار', 'Left', 'Gauche'],
  'dr.right': ['يمين', 'Right', 'Droite'],
  'dr.brake': ['🛑 فرامل', '🛑 Brake', '🛑 Frein'],
  'dr.accel': ['⏫ تسريع', '⏫ Gas', '⏫ Accélérer'],
  'dr.controls': ['⚙️ التحكم', '⚙️ Controls', '⚙️ Contrôles'],
  'dr.hintButtons': ['الأسهم أو WASD للقيادة • C لتغيير المنظور • غيّر أسلوب التحكم من زر «التحكم»', 'Arrows or WASD to drive • C to change view • Change the control style from the “Controls” button', 'Flèches ou WASD pour conduire • C pour changer de vue • Change le style de contrôle avec le bouton « Contrôles »'],
  'dr.hintWheel': ['أدر المقود بإصبعك • الأزرار للتسريع والفرامل • C لتغيير المنظور', 'Turn the wheel with your finger • Buttons for gas and brake • C to change view', 'Tourne le volant avec ton doigt • Boutons pour accélérer et freiner • C pour changer de vue'],
  'dr.hintDrag': ['اسحب يميناً أو يساراً على الطريق للانحراف • الفرامل لإبطاء السيارة • C لتغيير المنظور', 'Drag left or right on the road to steer • Brake to slow down • C to change view', 'Glisse à gauche ou à droite sur la route pour tourner • Frein pour ralentir • C pour changer de vue'],

  'gh.firstTo': ['أول من يسجّل {n} أهداف', 'First to {n} goals', 'Premier à {n} buts'],
  'gh.you': ['أنت', 'You', 'Toi'],
  'gh.p2': ['اللاعب 2', 'Player 2', 'Joueur 2'],
  'gh.cpu': ['الكمبيوتر', 'Computer', 'Ordinateur'],
  'gh.winYou': ['🏆 فزت!', '🏆 You win!', '🏆 Tu gagnes !'],
  'gh.winP1Short': ['🏆 فاز اللاعب 1!', '🏆 Player 1 wins!', '🏆 Le joueur 1 gagne !'],
  'gh.winP2': ['🏆 فاز اللاعب 2!', '🏆 Player 2 wins!', '🏆 Le joueur 2 gagne !'],
  'gh.winCpu': ['🏆 فاز الكمبيوتر!', '🏆 Computer wins!', '🏆 L’ordinateur gagne !'],
  'gh.hintCpu': ['حرّك مضربك بإصبعك في نصفك السفلي • أول من يسجّل {n} أهداف يفوز', 'Move your paddle with your finger in your bottom half • First to {n} goals wins', 'Déplace ta raquette avec ton doigt dans ta moitié • Premier à {n} buts gagne'],
  'gh.hint2p': ['اللاعب 1 في النصف السفلي (أزرق) واللاعب 2 في النصف العلوي (وردي) • كل واحد يحرّك مضربه بإصبعه', 'Player 1 plays in the blue bottom half, Player 2 in the pink top half • Each moves their paddle with a finger', 'Le joueur 1 joue en bas (bleu), le joueur 2 en haut (rose) • Chacun déplace sa raquette avec le doigt'],

  'bp.balls': ['الكور المتبقية', 'Balls left', 'Balles restantes'],
  'bp.shots': ['التسديدات', 'Shots', 'Tirs'],
  'bp.solo': ['تدريب', 'Practice', 'Entraînement'],
  'bp.hintSolo': ['اضغط واسحب للخلف قرب الكرة البيضاء ثم أفلت للتسديد • الهدف: إدخال كل الكور في الثقوب بأقل عدد تسديدات', 'Press and pull back near the cue ball, then release to shoot • Goal: pocket all balls with the fewest shots', 'Appuie et tire en arrière près de la bille blanche, puis relâche • But : rentrer toutes les billes avec le moins de tirs'],
  'bp.hint2p': ['اضغط واسحب للخلف ثم أفلت للتسديد • من يدخل كرة يكمل دوره، والخطأ (الكرة البيضاء في الثقب) يمرر الدور', 'Press and pull back, then release to shoot • Pocket a ball and play again; a foul (cue ball in a pocket) passes the turn', 'Appuie et tire en arrière puis relâche • Une bille rentrée = rejoue ; faute (blanche dans un trou) = passe le tour'],
  'bp.yourShot': ['دورك في التسديد', 'Your shot', 'À toi de tirer'],
  'bp.turn2': ['دور اللاعب 2', 'Player 2’s shot', 'Au tour du joueur 2'],
  'bp.soloDone': ['🎉 انتهيت! أدخلت كل الكور في {n} تسديدة.', '🎉 Done! You pocketed all balls in {n} shots.', '🎉 Terminé ! Toutes les billes rentrées en {n} tirs.'],
  'bp.win1': ['🏆 فاز اللاعب 1! ({a} مقابل {b})', '🏆 Player 1 wins! ({a} to {b})', '🏆 Le joueur 1 gagne ! ({a} à {b})'],
  'bp.win2': ['🏆 فاز اللاعب 2! ({a} مقابل {b})', '🏆 Player 2 wins! ({a} to {b})', '🏆 Le joueur 2 gagne ! ({a} à {b})'],
  'bp.draw': ['🤝 تعادل! ({a} لكل لاعب)', '🤝 Draw! ({a} each)', '🤝 Égalité ! ({a} chacun)'],
  'bp.foul': ['⚠️ خطأ! الكرة البيضاء في الثقب — ينتقل الدور', '⚠️ Foul! Cue ball in a pocket — turn passes', '⚠️ Faute ! Bille blanche dans un trou — le tour passe'],
  'bp.pocketed': ['🎯 كرة في الثقب!', '🎯 Ball pocketed!', '🎯 Bille rentrée !'],

  'lu.solo': ['منفرد', 'Solo', 'Solo'],
  'lu.m3': ['3 لاعبين', '3 players', '3 joueurs'],
  'lu.m4': ['4 لاعبين', '4 players', '4 joueurs'],
  'lu.you': ['أنت', 'You', 'Toi'],
  'lu.cpu': ['الكمبيوتر', 'Computer', 'Ordinateur'],
  'lu.pn': ['اللاعب {n}', 'Player {n}', 'Joueur {n}'],
  'lu.turn': ['الدور', 'Turn', 'Tour'],
  'lu.turnNext': ['دور {name}', '{name}’s turn', 'Au tour de {name}'],
  'lu.rollPrompt': ['اضغط الزهر للرمي', 'Tap the die to roll', 'Touche le dé pour lancer'],
  'lu.movePrompt': ['رميت {n} — اختر قطعة لتحريكها', 'You rolled {n} — pick a token to move', 'Tu as fait {n} — choisis une pièce à déplacer'],
  'lu.cpuTurn': ['{name} يفكر...', '{name} is thinking...', '{name} réfléchit...'],
  'lu.noMoves': ['لا حركة ممكنة لـ {name} ({n}) — الدور ينتقل', 'No move for {name} ({n}) — turn passes', 'Aucun coup pour {name} ({n}) — le tour passe'],
  'lu.cpuNoMoves': ['{name} لا يستطيع التحرك ({n}) — الدور ينتقل', '{name} cannot move ({n}) — turn passes', '{name} ne peut pas jouer ({n}) — le tour passe'],
  'lu.capture': ['💥 {name} أعاد قطعة الخصم إلى قاعدتها — رمي مرة أخرى', '💥 {name} sent an opponent token home — roll again', '💥 {name} renvoie une pièce adverse à sa base — relance'],
  'lu.home': ['🏠 {name} أدخل قطعة إلى البيت — رمي مرة أخرى', '🏠 {name} brought a token home — roll again', '🏠 {name} a rentré une pièce — relance'],
  'lu.enter': ['🎲 {name} أخرج قطعة إلى الملعب — رمي مرة أخرى', '🎲 {name} brought a token out — roll again', '🎲 {name} a sorti une pièce — relance'],
  'lu.six': ['🎲 جاء 6 — {name} يرمي مرة أخرى', '🎲 A 6! {name} rolls again', '🎲 Un 6 ! {name} relance'],
  'lu.win': ['🏆 فاز {name}! أدخل كل قطعه إلى البيت.', '🏆 {name} wins! All tokens are home.', '🏆 {name} gagne ! Toutes ses pièces sont à la maison.'],
  'lu.winYou': ['🏆 مبروك! فزت باللعبة.', '🏆 Well done! You win the game.', '🏆 Bravo ! Tu gagnes la partie.'],
  'lu.hint': ['اضغط الزهر ثم اختر القطعة • 6 تُخرج قطعة من القاعدة وتمنح رمياً إضافياً • إرسال قطعة خصم إلى قاعدتها يمنح رمياً إضافياً • تحتاج رقماً مضبوطاً لدخول البيت', 'Tap the die, then pick a token • A 6 brings a token out and gives an extra roll • Sending an opponent token home gives an extra roll • You need the exact number to enter home', 'Touche le dé puis choisis une pièce • Un 6 sort une pièce et donne un lancer en plus • Renvoyer une pièce adverse donne un lancer en plus • Il faut le nombre exact pour entrer à la maison'],
  'lu.boardAria': ['لوحة اللودو', 'Ludo board', 'Plateau de Ludo'],
  'lu.rollAria': ['رمي الزهر', 'Roll the die', 'Lancer le dé'],

  't2048.hint': ['استخدم الأسهم أو WASD أو الأزرار • اسحب على اللوحة أيضاً', 'Use arrows, WASD or the buttons • You can also swipe on the board', 'Utilise les flèches, WASD ou les boutons • Tu peux aussi glisser sur le plateau'],
  't2048.win': ['🎉 وصلت إلى 2048! يمكنك المتابعة.', '🎉 You reached 2048! You can keep going.', '🎉 Tu as atteint 2048 ! Tu peux continuer.'],
  't2048.over': ['انتهت اللعبة', 'Game over', 'Partie terminée'],
  't2048.overMsg': ['نقاطك: {score}', 'Score: {score}', 'Score : {score}'],

  'c4.turn1': ['دور اللاعب الأحمر', 'Red’s turn', 'Aux rouges de jouer'],
  'c4.turn2': ['دور اللاعب الأصفر', 'Yellow’s turn', 'Aux jaunes de jouer'],
  'c4.yourTurn': ['دورك — الأحمر', 'Your turn — Red', 'À toi — rouge'],
  'c4.thinking': ['الكمبيوتر يفكر...', 'Computer is thinking...', 'L’ordinateur réfléchit...'],
  'c4.youWin': ['🏆 فزت! أربعة على التوالي.', '🏆 You win! Connect four.', '🏆 Tu gagnes ! Quatre alignés.'],
  'c4.youLose': ['😅 الكمبيوتر فاز هذه المرة.', '😅 The computer wins this time.', '😅 L’ordinateur gagne cette fois.'],
  'c4.p1Win': ['🏆 فاز اللاعب الأحمر!', '🏆 Red wins!', '🏆 Les rouges gagnent !'],
  'c4.p2Win': ['🏆 فاز اللاعب الأصفر!', '🏆 Yellow wins!', '🏆 Les jaunes gagnent !'],
  'c4.draw': ['🤝 تعادل!', '🤝 Draw!', '🤝 Égalité !'],
  'c4.hint': ['اضغط على أي عمود لإسقاط قطعتك • صفّ أربع قطع أفقياً أو عمودياً أو قطرياً لتفوز', 'Tap a column to drop your piece • Line up four in a row, column or diagonal to win', 'Touche une colonne pour lâcher ton jeton • Aligne quatre jetons en ligne, colonne ou diagonale pour gagner'],

  'ms.best': ['الأفضل', 'Best', 'Record'],
  'ms.flag': ['وضع العلم', 'Flag mode', 'Mode drapeau'],
  'ms.win': ['🎉 فزت! أنهيت اللعبة في {sec} ثانية.', '🎉 You win! Finished in {sec} seconds.', '🎉 Tu gagnes ! Terminé en {sec} secondes.'],
  'ms.lose': ['💥 انفجرت! حاول مجدداً.', '💥 Boom! Try again.', '💥 Boom ! Réessaie.'],
  'ms.easy': ['سهل', 'Easy', 'Facile'],
  'ms.medium': ['متوسط', 'Medium', 'Moyen'],
  'ms.hard': ['صعب', 'Hard', 'Difficile'],
  'ms.hint': ['اضغط لكشف المربع • اضغط مطولاً أو بزر الفأرة الأيمن لوضع علم 🚩 • الأرقام تدل على عدد الألغام المجاورة', 'Tap to open a square • Long-press or right-click to place a flag 🚩 • Numbers show adjacent mines', 'Touche pour ouvrir une case • Appui long ou clic droit pour poser un drapeau 🚩 • Les nombres indiquent les mines voisines'],

  'pg.you': ['أنت', 'You', 'Toi'],
  'pg.p2': ['اللاعب 2', 'Player 2', 'Joueur 2'],
  'pg.cpu': ['الكمبيوتر', 'Computer', 'Ordinateur'],
  'pg.firstTo': ['أول من يسجّل {n} أهداف', 'First to {n} goals', 'Premier à {n} buts'],
  'pg.winYou': ['🏆 فزت!', '🏆 You win!', '🏆 Tu gagnes !'],
  'pg.winP1': ['🏆 فاز اللاعب 1!', '🏆 Player 1 wins!', '🏆 Le joueur 1 gagne !'],
  'pg.winP2': ['🏆 فاز اللاعب 2!', '🏆 Player 2 wins!', '🏆 Le joueur 2 gagne !'],
  'pg.winCpu': ['🏆 فاز الكمبيوتر!', '🏆 Computer wins!', '🏆 L’ordinateur gagne !'],
  'pg.hintCpu': ['حرّك مضربك باللمس أو بالفأرة أو بمفتاحَي W/S • أول من يسجّل 7 أهداف يفوز', 'Move your paddle by touch, mouse or W/S keys • First to 7 goals wins', 'Déplace ta raquette au doigt, à la souris ou avec W/S • Premier à 7 buts gagne'],
  'pg.hint2p': ['اللاعب 1 (يسار): W/S أو لمس النصف الأيسر • اللاعب 2 (يمين): الأسهم أو لمس النصف الأيمن', 'Player 1 (left): W/S or touch the left half • Player 2 (right): arrow keys or touch the right half', 'Joueur 1 (gauche) : W/S ou toucher la moitié gauche • Joueur 2 (droite) : flèches ou toucher la moitié droite'],

  'br.level': ['المستوى', 'Level', 'Niveau'],
  'br.over': ['💥 انتهت اللعبة', '💥 Game over', '💥 Partie terminée'],
  'br.overMsg': ['نقاطك: {score} • المستوى: {level}', 'Score: {score} • Level: {level}', 'Score : {score} • Niveau : {level}'],
  'br.tapStart': ['اضغط أو اضغط مسافة لإطلاق الكرة', 'Tap or press Space to launch the ball', 'Touche ou appuie sur Espace pour lancer la balle'],
  'br.hint': ['حرّك المضرب باللمس أو بالفأرة أو بالأسهم • اكسر كل الطوب لترتقي للمستوى التالي دون أن تسقط الكرة', 'Move the paddle by touch, mouse or arrow keys • Break all bricks to reach the next level without dropping the ball', 'Déplace la raquette au doigt, à la souris ou avec les flèches • Casse toutes les briques pour passer au niveau suivant sans perdre la balle'],

  'diff.easy': ['سهل', 'Easy', 'Facile'],
  'diff.medium': ['متوسط', 'Medium', 'Moyen'],
  'diff.hard': ['صعب', 'Hard', 'Difficile'],
  'diff.impossible': ['مستحيل', 'Impossible', 'Impossible'],

  'dm.p3': ['اللاعب 3', 'Player 3', 'Joueur 3'],
  'dm.p4': ['اللاعب 4', 'Player 4', 'Joueur 4'],
  'dm.p3Turn': ['دور اللاعب 3! اختر حجراً من يدك.', 'Player 3’s turn! Pick a tile from your hand.', 'Au tour du joueur 3 ! Choisis un domino.'],
  'dm.p4Turn': ['دور اللاعب 4! اختر حجراً من يدك.', 'Player 4’s turn! Pick a tile from your hand.', 'Au tour du joueur 4 ! Choisis un domino.'],
  'dm.twoVsTwo': ['2 ضد 2', '2 vs 2', '2 contre 2'],
  'dm.handOf': ['حجار {name} ({n})', '{name}’s tiles ({n})', 'Dominos de {name} ({n})'],
  'dm.teamA': ['الفريق الأول', 'Team 1', 'Équipe 1'],
  'dm.teamB': ['الفريق الثاني', 'Team 2', 'Équipe 2'],
  'dm.teamWon': ['🏆 فاز {team}! ({name} تخلّص من كل حجارته.)', '🏆 {team} wins! ({name} played all tiles.)', '🏆 {team} gagne ! ({name} a posé tous ses dominos.)'],
  'dm.closedTeam': ['🚫 اللعبة مغلقة! فاز {team} بمجموع أقل ({mine} مقابل {theirs}) 🏆', '🚫 Game closed! {team} wins with fewer pips ({mine} vs {theirs}) 🏆', '🚫 Partie bloquée ! {team} gagne avec moins de points ({mine} contre {theirs}) 🏆'],
  'dm.closedDrawTeams': ['🚫 اللعبة مغلقة! تعادل ({mine} لكل فريق).', '🚫 Game closed! Draw ({mine} each team).', '🚫 Partie bloquée ! Égalité ({mine} par équipe).'],
  'dm.teams': ['{a}: {x} • {b}: {y}', '{a}: {x} • {b}: {y}', '{a}: {x} • {b}: {y}'],
  'dm.teamPlayer': ['{team} · {name}', '{team} · {name}', '{team} · {name}'],
};

const ORDER = ['ar', 'en', 'fr'];
const KEY = 'hub_lang';
let lang = 'ar';
try {
  const saved = localStorage.getItem(KEY);
  if (saved && ORDER.includes(saved)) lang = saved;
} catch (e) { /* ignore */ }

export function getLang() {
  return lang;
}

export function langInfo() {
  return LANGS.find((l) => l.id === lang) || LANGS[0];
}

export function applyLang() {
  if (typeof document === 'undefined') return;
  const info = langInfo();
  document.documentElement.lang = info.id;
  document.documentElement.dir = info.dir;
}

export function setLang(id) {
  if (!LANGS.some((l) => l.id === id)) return;
  lang = id;
    try { localStorage.setItem(KEY, id); } catch (e) { /* ignore */ }
  applyLang();
}

export function T(key, vars) {
  const row = DICT[key];
  let s = row ? (row[ORDER.indexOf(lang)] || row[1] || row[0]) : key;
  if (vars) {
    for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  }
  return s;
}

// obj = { ar: '...', en: '...', fr: '...' } أو نص عادي
export function loc(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.en || obj.ar || '';
}

export function isRTL() {
  return langInfo().dir === 'rtl';
}

applyLang();
