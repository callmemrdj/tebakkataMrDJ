/* =====================================================
       DATABASE KOSAKATA (dengan kategori)
       ===================================================== */

const CAT_LABELS = { 'kata-benda': 'Kata Benda', 'kata-kerja': 'Kata Kerja', 'kata-sifat': 'Kata Sifat', 'kata-keterangan': 'Kata Keterangan' };

document.addEventListener('contextmenu', (event) => event.preventDefault());

/* =====================================================
       STATE
       ===================================================== */
const S = {
  mode: 'normal',
  targetCount: 20,
  timeLimit: 90,
  currentQuestion: 0,
  correctCount: 0,
  wrongCount: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  timeLeft: 90,
  endTime: 0,
  timerInterval: null,
  currentWord: null,
  options: [],
  correctOptionIndex: -1,
  isLocked: false,
  usedIndices: [],
  questionStartTime: 0,
  totalAnswerTime: 0,
  totalAnswered: 0,
};

/* =====================================================
       AUDIO
       ===================================================== */
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function tone(f1, f2, d, t, v) {
  try {
    initAudio();
    const o = audioCtx.createOscillator(),
      g = audioCtx.createGain();
    o.type = t || 'sine';
    o.connect(g);
    g.connect(audioCtx.destination);
    o.frequency.setValueAtTime(f1, audioCtx.currentTime);
    if (f2) o.frequency.setValueAtTime(f2, audioCtx.currentTime + d * 0.4);
    g.gain.setValueAtTime(v || 0.15, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + d);
    o.start(audioCtx.currentTime);
    o.stop(audioCtx.currentTime + d);
  } catch (e) {}
}

/*============SUARA KENTUT =====*/

function suarakentut() {
  initAudio();
  // 2. Buat osilator utama dan osilator modulasi
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  // 3. Atur bentuk gelombang & frekuensi rendah (bass/flabby)
  osc1.type = 'sawtooth';
  osc1.frequency.setValueAtTime(50, audioCtx.currentTime);

  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(40, audioCtx.currentTime);

  // 4. Efek 'slap' dan getaran (Flappy sound)
  osc1.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.1);
  osc2.frequency.exponentialRampToValueAtTime(70, audioCtx.currentTime + 0.1);

  // 5. Atur amplop volume (attack & decay)
  gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
  gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.05); // Serangan cepat
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3); // Peluruhan

  // 6. Hubungkan node
  osc1.connect(gainNode);
  osc2.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  // 7. Mainkan suara dan hentikan secara otomatis
  osc1.start();
  osc2.start();
  osc1.stop(audioCtx.currentTime + 0.3);
  osc2.stop(audioCtx.currentTime + 0.3);
}

function sfxOk() {
  tone(523, 784, 0.3, 'sine', 0.12);
}
function sfxKentut() {
  suarakentut();
}
function sfxNo() {
  tone(220, 160, 0.3, 'sawtooth', 0.08);
}
function sfxCmb() {
  tone(659, 1047, 0.25, 'sine', 0.1);
  setTimeout(() => tone(1047, 1319, 0.2, 'sine', 0.08), 100);
}
function sfxEnd() {
  tone(440, 220, 0.5, 'triangle', 0.1);
  setTimeout(() => tone(330, 165, 0.6, 'triangle', 0.08), 200);
}

/* =====================================================
       PARTIKEL
       ===================================================== */
const pC = document.getElementById('particles-canvas'),
  pX = pC.getContext('2d');
let parts = [];
const mob = /Mobi|Android/i.test(navigator.userAgent) || window.innerWidth < 600;
function rzC() {
  pC.width = innerWidth;
  pC.height = innerHeight;
}
class P {
  constructor() {
    this.r(true);
  }
  r(i) {
    this.x = Math.random() * pC.width;
    this.y = i ? Math.random() * pC.height : pC.height + 10;
    this.s = Math.random() * 1.6 + 0.4;
    this.vy = -(Math.random() * 0.35 + 0.08);
    this.vx = (Math.random() - 0.5) * 0.15;
    this.o = Math.random() * 0.3 + 0.05;
    this.ph = Math.random() * Math.PI * 2;
    this.ps = Math.random() * 0.02 + 0.005;
  }
  u() {
    this.y += this.vy;
    this.x += this.vx;
    this.ph += this.ps;
    if (this.y < -15) this.r(false);
  }
  d() {
    const o = this.o * (0.6 + 0.4 * Math.sin(this.ph));
    pX.beginPath();
    pX.arc(this.x, this.y, Math.max(0.1, this.s), 0, Math.PI * 2);
    pX.fillStyle = `rgba(0,255,136,${o})`;
    pX.fill();
  }
}
function initP() {
  rzC();
  parts = [];
  const n = mob ? 25 : Math.min(65, Math.floor((innerWidth * innerHeight) / 16000));
  for (let i = 0; i < n; i++) parts.push(new P());
}
function animP() {
  pX.clearRect(0, 0, pC.width, pC.height);
  parts.forEach((p) => {
    p.u();
    p.d();
  });
  requestAnimationFrame(animP);
}
addEventListener('resize', rzC);

/* =====================================================
       TOAST
       ===================================================== */
function toast(m, t) {
  const c = document.getElementById('toastContainer'),
    e = document.createElement('div');
  e.className = `toast toast-${t}`;
  e.textContent = m;
  c.appendChild(e);
  setTimeout(() => {
    if (e.parentNode) e.remove();
  }, 1400);
}

/* =====================================================
       NAVIGASI
       ===================================================== */
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function fmtT(s) {
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

/* =====================================================
       MODE SWITCH
       ===================================================== */
const slider = document.getElementById('modeSlider');
const btnNormal = document.getElementById('modeNormal');
const btnReverse = document.getElementById('modeReverse');
function setMode(mode) {
  S.mode = mode;
  slider.className = 'slider ' + (mode === 'normal' ? 'left' : 'right');
  btnNormal.classList.toggle('active', mode === 'normal');
  btnReverse.classList.toggle('active', mode === 'reverse');
}
btnNormal.addEventListener('click', () => setMode('normal'));
btnReverse.addEventListener('click', () => setMode('reverse'));

/* =====================================================
       WORD LIST SCREEN
       ===================================================== */
let wlCurrentCat = 'all';
let wlSearchQuery = '';

// Hitung jumlah per kategori
function wlCountByCat(cat) {
  if (cat === 'all') return WORDS.length;
  return WORDS.filter((w) => w.cat === cat).length;
}

function wlUpdateCounts() {
  document.getElementById('wlCountAll').textContent = wlCountByCat('all');
  document.getElementById('wlCountNoun').textContent = wlCountByCat('kata-benda');
  document.getElementById('wlCountVerb').textContent = wlCountByCat('kata-kerja');
  document.getElementById('wlCountAdj').textContent = wlCountByCat('kata-sifat');
  document.getElementById('wlCountAdv').textContent = wlCountByCat('kata-keterangan');
  document.getElementById('wlTotalCount').textContent = WORDS.length;
}

function wlFilter() {
  const q = wlSearchQuery.toLowerCase().trim();
  let filtered = WORDS;

  // Filter kategori
  if (wlCurrentCat !== 'all') filtered = filtered.filter((w) => w.cat === wlCurrentCat);

  // Filter pencarian
  if (q) {
    filtered = filtered.filter((w) => w.word.toLowerCase().includes(q) || w.reading.includes(q) || w.meaning.toLowerCase().includes(q));
  }
  return filtered;
}

function wlRender() {
  const list = document.getElementById('wlList');
  const filtered = wlFilter();
  const countEl = document.getElementById('wlVisibleCount');
  countEl.textContent = `Menampilkan ${filtered.length} kata`;

  if (filtered.length === 0) {
    list.innerHTML = `<div class="wl-empty"><i class="fa-solid fa-ghost" style="font-size:28px;opacity:.3;display:block;margin-bottom:10px"></i>Tidak ada kata ditemukan</div>`;
    return;
  }

  // Kelompokkan berdasarkan kategori jika "Semua" dipilih
  if (wlCurrentCat === 'all' && !wlSearchQuery.trim()) {
    let html = '';
    const order = ['kata-benda', 'kata-kerja', 'kata-sifat', 'kata-keterangan'];
    order.forEach((cat) => {
      const items = filtered.filter((w) => w.cat === cat);
      if (!items.length) return;
      html += `<div class="wl-cat-label"><span class="wl-cat-dot"></span>${CAT_LABELS[cat]} (${items.length})</div>`;
      items.forEach((w, i) => {
        html += wlItemHTML(w, i * 0.02);
      });
    });
    list.innerHTML = html;
  } else {
    let html = '';
    filtered.forEach((w, i) => {
      html += wlItemHTML(w, i * 0.02);
    });
    list.innerHTML = html;
  }
}

function wlItemHTML(w, delay) {
  return `<div class="wl-item" style="animation-delay:${delay}s">
            <div class="wl-kanji">${w.word}</div>
            <div class="wl-reading">${w.reading}</div>
            <div class="wl-meaning-wrap"><span class="wl-meaning">${w.meaning}</span></div>
        </div>`;
}

// Event: kategori
document.getElementById('wlCats').addEventListener('click', (e) => {
  const btn = e.target.closest('.wl-cat');
  if (!btn) return;
  document.querySelectorAll('.wl-cat').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  wlCurrentCat = btn.dataset.cat;
  wlRender();
});

// Event: pencarian (debounced)
let wlSearchTimer = null;
document.getElementById('wlSearch').addEventListener('input', (e) => {
  clearTimeout(wlSearchTimer);
  wlSearchTimer = setTimeout(() => {
    wlSearchQuery = e.target.value;
    wlRender();
  }, 150);
});

// Event: tombol buka daftar
document.getElementById('btnWordList').addEventListener('click', () => {
  wlSearchQuery = '';
  document.getElementById('wlSearch').value = '';
  wlCurrentCat = 'all';
  document.querySelectorAll('.wl-cat').forEach((b) => b.classList.remove('active'));
  document.querySelector('.wl-cat[data-cat="all"]').classList.add('active');
  wlUpdateCounts();
  wlRender();
  show('screenWordList');
});

// Event: tombol kembali
document.getElementById('wlBack').addEventListener('click', () => show('screenStart'));
document.getElementById('toMenu').addEventListener('click', () => show('screenStart'));

// Keyboard: Escape untuk kembali
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('screenWordList').classList.contains('active')) {
    show('screenStart');
  }
});

/* =====================================================
       GAME LOGIC
       ===================================================== */
function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function pickIdx() {
  const av = [];
  for (let i = 0; i < WORDS.length; i++) if (!S.usedIndices.includes(i)) av.push(i);
  if (!av.length) {
    S.usedIndices = [];
    return pickIdx();
  }
  const idx = av[Math.floor(Math.random() * av.length)];
  S.usedIndices.push(idx);
  if (S.usedIndices.length > Math.floor(WORDS.length * 0.7)) S.usedIndices = S.usedIndices.slice(-Math.floor(WORDS.length * 0.4));
  return idx;
}

function genOptions(ci) {
  const cw = WORDS[ci];
  if (S.mode === 'normal') {
    const pool = [];
    for (let i = 0; i < WORDS.length; i++) if (i !== ci && WORDS[i].meaning !== cw.meaning) pool.push(WORDS[i].meaning);
    const wrong = shuffle(pool).slice(0, 8);
    const all = shuffle([cw.meaning, ...wrong]);
    return { options: all.map((m) => ({ main: m, sub: null })), correctIndex: all.indexOf(cw.meaning) };
  } else {
    const pool = [];
    for (let i = 0; i < WORDS.length; i++) if (i !== ci && WORDS[i].meaning !== cw.meaning) pool.push(WORDS[i]);
    const wrong = shuffle(pool).slice(0, 8);
    const all = shuffle([cw, ...wrong]);
    return { options: all.map((w) => ({ main: w.word, sub: w.reading })), correctIndex: all.findIndex((w) => w.word === cw.word) };
  }
}

function renderQuestion(word) {
  const qa = document.getElementById('questionArea');
  const lbl = document.getElementById('questionLabel');
  if (S.mode === 'normal') {
    lbl.innerHTML = '<i class="fa-solid fa-crosshairs mr-1"></i> Tebak Arti Kata';
    qa.innerHTML = `<div class="q-jp-word font-orbitron glow-text">${word.word}</div><div class="q-jp-reading">${word.reading}</div>`;
  } else {
    lbl.innerHTML = '<i class="fa-solid fa-crosshairs mr-1"></i> Temukan Kata Jepangnya';
    qa.innerHTML = `<div class="q-id-word">${word.meaning}</div><div class="q-hint">Pilih kata Jepang yang sesuai</div>`;
  }
}

function renderAnswers() {
  const grid = document.getElementById('answersGrid');
  grid.innerHTML = '';
  const isNormal = S.mode === 'normal';
  S.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'answer-btn' + (isNormal ? ' mode-normal' : '');
    let html = `<span class="key-hint">${i + 1}</span><span class="ans-main">${opt.main}</span>`;
    if (opt.sub) html += `<span class="ans-sub">${opt.sub}</span>`;
    btn.innerHTML = html;
    btn.addEventListener('click', () => selectAnswer(i));
    btn.setAttribute('aria-label', `Jawaban ${i + 1}: ${opt.main}${opt.sub ? ' (' + opt.sub + ')' : ''}`);
    grid.appendChild(btn);
  });
}

function loadQuestion() {
  if (S.targetCount > 0 && S.currentQuestion >= S.targetCount) {
    endGame('completed');
    return;
  }
  const wi = pickIdx();
  S.currentWord = WORDS[wi];
  const { options, correctIndex } = genOptions(wi);
  S.options = options;
  S.correctOptionIndex = correctIndex;
  S.isLocked = false;
  S.questionStartTime = Date.now();

  const qa = document.getElementById('questionArea');
  qa.parentElement.classList.remove('question-fade-in');
  qa.parentElement.classList.add('question-fade-out');
  setTimeout(() => {
    renderQuestion(S.currentWord);
    qa.parentElement.classList.remove('question-fade-out');
    qa.parentElement.classList.add('question-fade-in');
  }, 180);

  renderAnswers();
  updateProgress();
}

function selectAnswer(idx) {
  if (S.isLocked) return;
  S.isLocked = true;
  S.totalAnswered++;
  const btns = document.querySelectorAll('.answer-btn');
  const at = (Date.now() - S.questionStartTime) / 1000;
  S.totalAnswerTime += at;
  btns.forEach((b) => (b.disabled = true));

  if (idx === S.correctOptionIndex) {
    S.correctCount++;
    S.combo++;
    if (S.combo > S.bestCombo) S.bestCombo = S.combo;
    let pts = 100;
    pts += Math.min(S.combo - 1, 10) * 20;
    if (at < 1.5) pts += 50;
    else if (at < 3) pts += 25;
    S.score += pts;
    btns[idx].classList.add('correct');
    sfxOk();
    if (S.combo >= 5) {
      toast(`COMBO x${S.combo}! +${pts}`, 'combo');
      sfxCmb();
    } else if (S.combo === 3) toast(`Combo x${S.combo}!`, 'combo');
    updateScore();
    updateCombo();
    setTimeout(() => {
      S.currentQuestion++;
      loadQuestion();
    }, 350);
  } else {
    S.wrongCount++;
    S.combo = 0;
    btns[idx].classList.add('wrong');
    btns[S.correctOptionIndex].classList.add('reveal-correct');
    sfxKentut();
    toast('Salah!', 'error');
    updateCombo();
    setTimeout(() => {
      S.currentQuestion++;
      loadQuestion();
    }, 950);
  }
}

function startGame() {
  S.currentQuestion = 0;
  S.correctCount = 0;
  S.wrongCount = 0;
  S.score = 0;
  S.combo = 0;
  S.bestCombo = 0;
  S.isLocked = false;
  S.usedIndices = [];
  S.totalAnswerTime = 0;
  S.totalAnswered = 0;
  S.timeLeft = S.timeLimit;
  S.endTime = Date.now() + S.timeLimit * 1000;

  updateScore();
  updateCombo();
  updateTimerDisplay();
  const pt = document.getElementById('progressTotal'),
    ps = document.getElementById('progressSeparator');
  if (S.targetCount === 0) {
    pt.textContent = '∞';
    ps.textContent = '/';
  } else {
    pt.textContent = S.targetCount;
    ps.textContent = '/';
  }
  document.getElementById('modeTagText').textContent = S.mode === 'normal' ? 'JP → ID' : 'ID → JP';

  show('screenGame');
  if (S.timerInterval) clearInterval(S.timerInterval);
  S.timerInterval = setInterval(updateTimer, 100);
  loadQuestion();
}

function updateTimer() {
  const r = Math.max(0, Math.ceil((S.endTime - Date.now()) / 1000));
  S.timeLeft = r;
  updateTimerDisplay();
  if (r <= 0) endGame('timeout');
}

function updateTimerDisplay() {
  const d = document.getElementById('timerDisplay'),
    b = document.getElementById('timerBarFill');
  d.textContent = fmtT(S.timeLeft);
  const p = (S.timeLeft / S.timeLimit) * 100;
  b.style.width = p + '%';
  b.classList.remove('warning', 'critical');
  if (S.timeLeft <= 5) {
    b.classList.add('critical');
    d.style.color = 'var(--danger)';
  } else if (S.timeLeft <= 15) {
    b.classList.add('warning');
    d.style.color = 'var(--warning)';
  } else d.style.color = 'var(--fg-bright)';
}

function updateScore() {
  document.getElementById('scoreDisplay').textContent = S.score;
}
function updateCombo() {
  const b = document.getElementById('comboBadge'),
    t = document.getElementById('comboText');
  t.textContent = S.combo;
  b.classList.remove('active', 'fire');
  if (S.combo >= 5) b.classList.add('fire');
  else if (S.combo >= 2) b.classList.add('active');
}
function updateProgress() {
  document.getElementById('progressCurrent').textContent = S.currentQuestion;
}

function endGame() {
  if (S.timerInterval) {
    clearInterval(S.timerInterval);
    S.timerInterval = null;
  }
  S.isLocked = true;
  sfxEnd();
  const tot = S.correctCount + S.wrongCount;
  const acc = tot > 0 ? Math.round((S.correctCount / tot) * 100) : 0;
  const avg = tot > 0 ? (S.totalAnswerTime / tot).toFixed(1) : '0.0';
  let g, gc;
  if (acc >= 95 && S.correctCount >= 10) {
    g = 'S';
    gc = 'grade-s';
  } else if (acc >= 85) {
    g = 'A';
    gc = 'grade-a';
  } else if (acc >= 70) {
    g = 'B';
    gc = 'grade-b';
  } else if (acc >= 50) {
    g = 'C';
    gc = 'grade-c';
  } else {
    g = 'D';
    gc = 'grade-d';
  }
  const gl = document.getElementById('gradeLetter');
  gl.textContent = g;
  gl.className = 'grade-letter ' + gc;
  document.getElementById('finalScore').textContent = S.score;
  document.getElementById('statCorrect').textContent = S.correctCount;
  document.getElementById('statWrong').textContent = S.wrongCount;
  document.getElementById('statAccuracy').textContent = acc + '%';
  document.getElementById('statAvgTime').textContent = avg + 's';
  document.getElementById('statBestCombo').textContent = S.bestCombo;
  document.getElementById('statAnswered').textContent = tot;
  document.getElementById('resultModeText').textContent = S.mode === 'normal' ? 'JP → ID' : 'ID → JP';
  setTimeout(() => show('screenResult'), 400);
}

/* =====================================================
       EVENT HANDLERS
       ===================================================== */
function setupTG(id, cb) {
  const g = document.getElementById(id);
  g.querySelectorAll('.toggle-pill').forEach((p) => {
    p.addEventListener('click', () => {
      g.querySelectorAll('.toggle-pill').forEach((x) => x.classList.remove('selected'));
      p.classList.add('selected');
      cb(p.dataset.value);
    });
  });
}
setupTG('toggleCount', (v) => {
  S.targetCount = parseInt(v);
});
setupTG('toggleTime', (v) => {
  S.timeLimit = parseInt(v);
});

document.getElementById('btnNyerah').addEventListener('click', loadQuestion);
document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnPlayAgain').addEventListener('click', startGame);
document.getElementById('btnSwitchMode').addEventListener('click', () => {
  setMode(S.mode === 'normal' ? 'reverse' : 'normal');
  startGame();
});
document.getElementById('btnBackMenu').addEventListener('click', () => show('screenStart'));

document.addEventListener('keydown', (e) => {
  // Jangan tangkap jika sedang di search field
  if (document.activeElement && document.activeElement.id === 'wlSearch') return;
  if (!document.getElementById('screenGame').classList.contains('active')) return;
  if (S.isLocked) return;
  const k = parseInt(e.key);
  if (k >= 1 && k <= 9) selectAnswer(k - 1);
});

/* =====================================================
       INIT
       ===================================================== */
initP();
animP();
wlUpdateCounts();
