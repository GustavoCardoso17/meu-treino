const STORAGE_KEY = 'treino_pro_state_v3';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getDefaultState() {
  return {
    plan: JSON.parse(JSON.stringify(DEFAULT_WORKOUT_PLAN)),
    weights: {},
    reps: {},
    notes: {},
    prevWeights: {},
    maxWeights: {},
    completedSets: {},
    thursdayActive: false,
    thursdayMonthLog: {},
    restDefaultSec: 60,
    geminiApiKey: '',
    streakDates: [],
    history: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('treino_pro_state_v2');
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const base = getDefaultState();
    return {
      ...base,
      ...parsed,
      plan: (Array.isArray(parsed.plan) && parsed.plan.length === 6) ? parsed.plan : base.plan
    };
  } catch (e) {
    return getDefaultState();
  }
}

let appState = loadState();
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {}
}

function getAllExercises() {
  return appState.plan.flatMap(d =>
    d.exercises.map(ex => ({ ...ex, dayIndex: d.dayIndex, dayName: d.dayName, dayShort: d.short }))
  );
}

// IndexedDB for Offline GIFs
const GIF_DB_NAME = 'TreinoProGifsDB';
const GIF_STORE = 'gifs';
let gifCache = {};

function openGifDB() {
  return new Promise((resolve) => {
    if (!window.indexedDB) return resolve(null);
    const req = indexedDB.open(GIF_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(GIF_STORE)) req.result.createObjectStore(GIF_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function loadAllGifsFromDB() {
  const db = await openGifDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(GIF_STORE, 'readonly');
    const req = tx.objectStore(GIF_STORE).openCursor();
    req.onsuccess = (e) => {
      const c = e.target.result;
      if (c) { gifCache[c.key] = c.value; c.continue(); } else resolve();
    };
    req.onerror = () => resolve();
  });
}

async function saveGifToDB(exId, dataUrl) {
  gifCache[exId] = dataUrl;
  const db = await openGifDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(GIF_STORE, 'readwrite');
    tx.objectStore(GIF_STORE).put(dataUrl, exId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function deleteGifFromDB(exId) {
  delete gifCache[exId];
  const db = await openGifDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(GIF_STORE, 'readwrite');
    tx.objectStore(GIF_STORE).delete(exId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// App State Variables
let activeTab = 'hoje';
const jsDay = new Date().getDay();
let selectedDayIndex = (jsDay >= 1 && jsDay <= 6) ? jsDay : 1;
let selectedMapMuscle = 'peito';
let currentModalExId = null;

// Timers
let warmupRemaining = 600, warmupRunning = false, warmupInterval = null;
let restRemaining = 0, restPaused = false, restInterval = null;

function formatMMSS(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function playGentleBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.14, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.15);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now + idx * 0.16); osc.stop(now + idx * 0.16 + 0.16);
    });
  } catch (e) {}
}

function triggerAlertFeedback(msg) {
  if (navigator.vibrate) navigator.vibrate([180, 90, 180]);
  playGentleBeep();
  if (msg) showToast(msg);
}

function toggleWarmupTimer() {
  if (warmupRunning) { clearInterval(warmupInterval); warmupRunning = false; }
  else {
    if (warmupRemaining <= 0) warmupRemaining = 600;
    warmupRunning = true;
    warmupInterval = setInterval(() => {
      warmupRemaining--;
      updateWarmupDisplay();
      if (warmupRemaining <= 0) {
        clearInterval(warmupInterval); warmupRunning = false;
        triggerAlertFeedback('Aquecimento concluído! Bora treinar!');
        updateWarmupDisplay();
      }
    }, 1000);
  }
  updateWarmupDisplay();
}

function resetWarmupTimer() {
  clearInterval(warmupInterval); warmupRunning = false; warmupRemaining = 600;
  updateWarmupDisplay();
}

function updateWarmupDisplay() {
  const disp = document.getElementById('warmupDisplay');
  const btn = document.getElementById('warmupToggleBtn');
  if (disp) disp.textContent = formatMMSS(warmupRemaining);
  if (btn) btn.textContent = warmupRunning ? 'Pausar' : 'Iniciar';
}

function startRestTimer(seconds = appState.restDefaultSec || 60) {
  clearInterval(restInterval);
  restRemaining = seconds; restPaused = false;
  document.getElementById('restTimerBar').classList.remove('hidden');
  updateRestUI();
  restInterval = setInterval(() => {
    if (restPaused) return;
    restRemaining--; updateRestUI();
    if (restRemaining <= 0) { stopRestTimer(); triggerAlertFeedback('Descanso finalizado! Próxima série.'); }
  }, 1000);
}

function adjustRestTimer(delta) { restRemaining = Math.max(5, restRemaining + delta); updateRestUI(); }
function toggleRestTimerPause() { restPaused = !restPaused; updateRestUI(); }
function stopRestTimer() { clearInterval(restInterval); restInterval = null; document.getElementById('restTimerBar').classList.add('hidden'); }
function updateRestUI() {
  const d = document.getElementById('restTimerDisplay'), b = document.getElementById('restPauseBtn');
  if (d) d.textContent = formatMMSS(restRemaining);
  if (b) b.textContent = restPaused ? 'Retomar' : 'Pausar';
}
function setDefaultRest(sec) { appState.restDefaultSec = sec; saveState(); renderHoje(); showToast(`Descanso padrão: ${sec}s`); }

// Sets, Weights, Reps, Notes, Reorder
function getSetStates(ex) {
  const arr = appState.completedSets[ex.id];
  return (Array.isArray(arr) && arr.length === ex.sets) ? arr : Array(ex.sets).fill(false);
}

function toggleSet(exId, setIdx) {
  const ex = getAllExercises().find(e => e.id === exId);
  if (!ex) return;
  const arr = [...getSetStates(ex)];
  const wasDone = arr[setIdx];
  arr[setIdx] = !wasDone;
  appState.completedSets[exId] = arr;
  saveState();
  if (!wasDone) startRestTimer(appState.restDefaultSec || 60);
  renderHoje(); updateHeader();
}

function updateWeight(exId, val) {
  const num = parseFloat(val);
  if (val === '' || isNaN(num)) delete appState.weights[exId];
  else {
    appState.weights[exId] = num;
    if (!appState.maxWeights[exId] || num > appState.maxWeights[exId]) appState.maxWeights[exId] = num;
  }
  saveState();
}

function updateReps(exId, val) {
  if (val === '') delete appState.reps[exId];
  else appState.reps[exId] = val;
  saveState();
}

function updateNote(exId, val) {
  appState.notes[exId] = val;
  saveState();
}

function moveExercise(dayIndex, exIdx, direction) {
  const day = appState.plan.find(d => d.dayIndex === dayIndex);
  if (!day) return;
  const targetIdx = exIdx + direction;
  if (targetIdx < 0 || targetIdx >= day.exercises.length) return;
  const temp = day.exercises[exIdx];
  day.exercises[exIdx] = day.exercises[targetIdx];
  day.exercises[targetIdx] = temp;
  saveState();
  renderHoje();
  showToast('Ordem atualizada!');
}

function deleteExercise(dayIndex, exId) {
  if (!confirm('Remover este exercício do dia?')) return;
  const day = appState.plan.find(d => d.dayIndex === dayIndex);
  if (!day) return;
  day.exercises = day.exercises.filter(e => e.id !== exId);
  saveState();
  closeExerciseModal();
  renderHoje(); updateHeader();
  showToast('Exercício removido.');
}

function adjustSetsCount(dayIndex, exId, delta) {
  const day = appState.plan.find(d => d.dayIndex === dayIndex);
  if (!day) return;
  const ex = day.exercises.find(e => e.id === exId);
  if (!ex) return;
  const newCount = Math.max(1, Math.min(10, ex.sets + delta));
  ex.sets = newCount;
  if (ex.setLabels) delete ex.setLabels;
  saveState();
  if (currentModalExId === exId) openExerciseModal(exId);
  renderHoje(); updateHeader();
}

function toggleThursdayMode() { appState.thursdayActive = !appState.thursdayActive; saveState(); renderHoje(); updateHeader(); }
function selectDay(dayIndex) { selectedDayIndex = dayIndex; resetWarmupTimer(); renderHoje(); updateHeader(); }

function finalizeWorkout(dayIndex) {
  const day = appState.plan.find(d => d.dayIndex === dayIndex);
  if (!day) return;
  let doneSets = 0, totalVolume = 0;
  day.exercises.forEach(ex => {
    const count = getSetStates(ex).filter(Boolean).length;
    doneSets += count;
    const w = parseFloat(appState.weights[ex.id] || 0);
    const r = parseInt(appState.reps[ex.id] || 10, 10) || 10;
    totalVolume += count * w * r;
    if (w > 0) {
      appState.prevWeights[ex.id] = w;
      if (!appState.maxWeights[ex.id] || w > appState.maxWeights[ex.id]) appState.maxWeights[ex.id] = w;
    }
    appState.completedSets[ex.id] = Array(ex.sets).fill(false);
  });
  if (doneSets === 0) return showToast('Marque pelo menos 1 série antes de finalizar.');

  const monthKey = getCurrentMonthKey();
  if (day.isOptionalThursday && appState.thursdayActive) {
    appState.thursdayMonthLog[monthKey] = (appState.thursdayMonthLog[monthKey] || 0) + 1;
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  if (!appState.streakDates.includes(todayISO)) appState.streakDates.push(todayISO);

  appState.history.unshift({
    id: Date.now(),
    date: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    dayIndex: day.dayIndex, dayName: day.dayName, title: day.title,
    completedSets: doneSets,
    totalSets: day.exercises.reduce((a, b) => a + b.sets, 0),
    volumeKg: Math.round(totalVolume)
  });
  if (appState.history.length > 80) appState.history.pop();
  saveState(); stopRestTimer(); renderHoje(); updateHeader();
  showToast(`Treino salvo! Volume total: ${Math.round(totalVolume)} kg`);
}

function getDayProgress(day) {
  if (!day || (day.isOptionalThursday && !appState.thursdayActive)) return { done: 0, total: 0, pct: 0 };
  let done = 0, total = 0;
  day.exercises.forEach(ex => { total += ex.sets; done += getSetStates(ex).filter(Boolean).length; });
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
}

function updateHeader() {
  const day = appState.plan.find(d => d.dayIndex === selectedDayIndex) || appState.plan[0];
  const prog = getDayProgress(day);
  const titleEl = document.getElementById('headerTitle');
  const subEl = document.getElementById('headerSubtitle');
  const pctEl = document.getElementById('headerPercent');
  const setsEl = document.getElementById('headerSetsCount');
  const barEl = document.getElementById('headerProgressBar');

  if (activeTab === 'hoje') {
    titleEl.textContent = day.dayName;
    subEl.textContent = (day.isOptionalThursday && !appState.thursdayActive) ? 'Dia de Descanso (Opcional 2x/mês)' : day.title;
  } else if (activeTab === 'semana') {
    titleEl.textContent = 'Grade Semanal'; subEl.textContent = 'Segunda a Sábado — Divisão completa';
  } else if (activeTab === 'mapa') {
    titleEl.textContent = 'Mapa Corporal'; subEl.textContent = 'Toque em um músculo para filtrar';
  } else {
    titleEl.textContent = 'Progresso & IA'; subEl.textContent = `${appState.history.length} treinos registrados`;
  }

  pctEl.textContent = `${prog.pct}%`;
  pctEl.className = prog.pct === 100 ? 'text-sm font-bold text-brandGreen' : 'text-sm font-bold text-brandRed';
  setsEl.textContent = `${prog.done}/${prog.total} séries`;
  barEl.style.width = `${prog.pct}%`;
  barEl.className = prog.pct === 100 ? 'h-full bg-brandGreen rounded-full transition-all duration-300' : 'h-full bg-gradient-to-r from-brandRed to-brandOrange rounded-full transition-all duration-300';
}

function renderThumbContent(ex) {
  return gifCache[ex.id] ? `<img src="${gifCache[ex.id]}" alt="${ex.name}" class="w-full h-full object-contain" />` : renderExerciseAnimSVG(ex.anim);
}

function renderHoje() {
  const container = document.getElementById('tab-hoje');
  const day = appState.plan.find(d => d.dayIndex === selectedDayIndex) || appState.plan[0];
  const thursCount = appState.thursdayMonthLog[getCurrentMonthKey()] || 0;

  const dayPills = appState.plan.map(d => {
    const isSel = d.dayIndex === selectedDayIndex, isToday = d.dayIndex === jsDay;
    return `<button onclick="selectDay(${d.dayIndex})" class="px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 border ${isSel ? 'bg-brandRed text-white border-brandRed shadow-lg shadow-brandRed/25' : 'bg-bgCard text-gray-300 border-borderSubtle hover:border-gray-600'}"><span>${d.short}</span>${isToday ? `<span class="w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : 'bg-brandRed'}"></span>` : ''}</button>`;
  }).join('');

  let bodyHtml = `<div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">${dayPills}</div>`;

  if (day.isOptionalThursday) {
    bodyHtml += `
      <div class="bg-bgCard border ${appState.thursdayActive ? 'border-brandRed/50' : 'border-borderSubtle'} rounded-2xl p-4 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="text-[11px] font-bold uppercase tracking-wider text-brandOrange">⚡ Regra Especial (2x no mês)</span>
            <h2 class="text-sm font-bold text-white mt-0.5">Intensivão de Bíceps e Ombros</h2>
          </div>
          <span class="px-2.5 py-1 rounded-lg bg-[#232836] text-xs font-bold ${thursCount >= 2 ? 'text-brandGreen' : 'text-gray-200'}">Mês: ${thursCount}/2</span>
        </div>
        <div class="flex items-center justify-between gap-3 pt-1">
          <p class="text-xs text-gray-400">${appState.thursdayActive ? 'Modo Intensivão ativado para hoje.' : 'Modo descanso ativado.'}</p>
          <button onclick="toggleThursdayMode()" class="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition ${appState.thursdayActive ? 'bg-[#262C3B] text-gray-200' : 'bg-brandRed text-white'}">${appState.thursdayActive ? 'Voltar p/ Descanso' : 'Ativar Intensivão'}</button>
        </div>
      </div>`;
    if (!appState.thursdayActive) { container.innerHTML = bodyHtml; return; }
  }

  // Action bar: Rest Timer + Add Exercise with AI
  bodyHtml += `
    <div class="flex items-center justify-between gap-2 bg-bgCard border border-borderSubtle rounded-2xl px-3 py-2.5">
      <div class="flex items-center gap-1">
        ${[45, 60, 90, 120].map(sec => `<button onclick="setDefaultRest(${sec})" class="px-2 py-1 rounded-lg text-[10px] font-bold ${appState.restDefaultSec === sec ? 'bg-brandRed text-white' : 'bg-[#222735] text-gray-300'}">${sec}s</button>`).join('')}
      </div>
      <button onclick="openAddExerciseModal()" class="px-3 py-1.5 rounded-xl bg-brandPurple hover:bg-violet-600 text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition">
        <span>✨ + Exercício (IA)</span>
      </button>
    </div>`;

  if (day.warmup) {
    bodyHtml += `
      <div class="bg-gradient-to-r from-[#1A1D28] to-[#161922] border border-brandOrange/30 rounded-2xl p-3.5 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-brandOrange/15 border border-brandOrange/30 flex items-center justify-center shrink-0 text-lg">🔥</div>
          <div class="min-w-0"><p class="text-[11px] uppercase tracking-wider font-bold text-brandOrange">Aquecimento (${day.warmup.minutes} min)</p><p class="text-sm font-bold text-white truncate">${day.warmup.label}</p></div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span id="warmupDisplay" class="text-base font-extrabold tabular-nums text-white">${formatMMSS(warmupRemaining)}</span>
          <button id="warmupToggleBtn" onclick="toggleWarmupTimer()" class="px-3 py-1.5 rounded-xl bg-brandOrange text-white text-xs font-bold">${warmupRunning ? 'Pausar' : 'Iniciar'}</button>
          <button onclick="resetWarmupTimer()" class="p-1.5 rounded-xl bg-[#242A38] text-gray-300 text-xs font-bold">↺</button>
        </div>
      </div>`;
  }

  const cardsHtml = day.exercises.map((ex, idx) => {
    const setStates = getSetStates(ex);
    const allDone = setStates.every(Boolean);
    const curW = appState.weights[ex.id] !== undefined ? appState.weights[ex.id] : '';
    const curR = appState.reps[ex.id] !== undefined ? appState.reps[ex.id] : '';
    const prevW = appState.prevWeights[ex.id];
    const hasGif = Boolean(gifCache[ex.id]);

    const primaryBadges = ex.primary.map(m => `<span class="px-2 py-0.5 rounded-md bg-brandRed/15 text-brandRed text-[10px] font-bold">${MUSCLE_LABELS[m] || m}</span>`).join('');
    const setButtons = setStates.map((done, sIdx) => {
      const lbl = ex.setLabels ? ex.setLabels[sIdx] : `S${sIdx + 1}`;
      return `<button onclick="toggleSet('${ex.id}', ${sIdx})" class="h-10 rounded-xl text-xs font-bold border transition active:scale-95 ${done ? 'bg-brandGreen/20 border-brandGreen text-brandGreen' : 'bg-[#1F2430] border-borderSubtle text-gray-300'}">${done ? '✓ ' : ''}${lbl}</button>`;
    }).join('');

    return `
      <article class="bg-bgCard border ${allDone ? 'border-brandGreen/60' : 'border-borderSubtle'} rounded-2xl p-3.5 space-y-3">
        <div class="flex items-start gap-3">
          <button onclick="openExerciseModal('${ex.id}')" class="demo-frame w-[72px] h-[72px] shrink-0 border-2 ${hasGif ? 'border-brandGreen' : 'border-white/20'} shadow-md active:scale-95 transition">
            ${renderThumbContent(ex)}
            <span class="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-[8px] font-bold text-white uppercase">${hasGif ? 'GIF' : 'Ver'}</span>
          </button>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-1.5">
              <button onclick="openExerciseModal('${ex.id}')" class="text-left min-w-0">
                <h3 class="text-sm font-bold leading-snug ${allDone ? 'text-brandGreen' : 'text-white'}">${ex.name}</h3>
              </button>
              <!-- Reorder Up / Down Buttons -->
              <div class="flex items-center gap-1 shrink-0">
                <button onclick="moveExercise(${day.dayIndex}, ${idx}, -1)" ${idx === 0 ? 'disabled' : ''} class="w-7 h-7 rounded-lg bg-[#222735] text-xs font-bold ${idx === 0 ? 'opacity-30' : 'text-gray-200 hover:bg-brandRed'}">↑</button>
                <button onclick="moveExercise(${day.dayIndex}, ${idx}, 1)" ${idx === day.exercises.length - 1 ? 'disabled' : ''} class="w-7 h-7 rounded-lg bg-[#222735] text-xs font-bold ${idx === day.exercises.length - 1 ? 'opacity-30' : 'text-gray-200 hover:bg-brandRed'}">↓</button>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 mt-1">${primaryBadges}<span class="text-[11px] text-gray-400">• ${ex.sets} séries</span></div>

            <div class="flex flex-wrap items-center justify-between gap-2 mt-2">
              <div class="flex items-center gap-1.5">
                <div class="flex items-center bg-[#0F1219] border border-borderSubtle rounded-lg px-2 py-1 focus-within:border-brandRed">
                  <input type="number" step="0.5" min="0" inputmode="decimal" value="${curW}" placeholder="0" onchange="updateWeight('${ex.id}', this.value)" oninput="updateWeight('${ex.id}', this.value)" class="w-11 bg-transparent text-xs font-bold text-white text-center focus:outline-none" />
                  <span class="text-[10px] text-gray-400 font-bold">kg</span>
                </div>
                <div class="flex items-center bg-[#0F1219] border border-borderSubtle rounded-lg px-2 py-1 focus-within:border-brandOrange">
                  <input type="number" min="1" inputmode="numeric" value="${curR}" placeholder="10" onchange="updateReps('${ex.id}', this.value)" oninput="updateReps('${ex.id}', this.value)" class="w-9 bg-transparent text-xs font-bold text-white text-center focus:outline-none" />
                  <span class="text-[10px] text-gray-400 font-bold">reps</span>
                </div>
              </div>
              ${prevW !== undefined ? `<span class="text-[10px] px-2 py-1 rounded-lg bg-[#1F2430] text-gray-300 font-semibold">Ant: ${prevW} kg</span>` : ''}
            </div>
          </div>
        </div>

        <div class="grid ${ex.sets > 4 ? 'grid-cols-6' : (ex.sets === 4 ? 'grid-cols-4' : 'grid-cols-3')} gap-2">${setButtons}</div>
      </article>`;
  }).join('');

  bodyHtml += `<div class="space-y-3">${cardsHtml}</div>
    <button onclick="finalizeWorkout(${day.dayIndex})" class="w-full py-3.5 rounded-2xl bg-brandRed hover:bg-red-600 text-white font-bold text-sm shadow-lg shadow-brandRed/25 active:scale-[0.99] transition">
      Finalizar e Salvar Treino de ${day.dayName}
    </button>`;

  container.innerHTML = bodyHtml;
}

function renderSemana() {
  const container = document.getElementById('tab-semana');
  const thursCount = appState.thursdayMonthLog[getCurrentMonthKey()] || 0;
  container.innerHTML = appState.plan.map(day => {
    const totalSets = day.exercises.reduce((a, b) => a + b.sets, 0);
    return `
      <div class="bg-bgCard border border-borderSubtle rounded-2xl p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-extrabold uppercase tracking-wider text-brandRed">${day.dayName}</span>
              ${day.isOptionalThursday ? `<span class="px-2 py-0.5 rounded-md bg-brandOrange/15 text-brandOrange text-[10px] font-bold">2x/mês (${thursCount}/2)</span>` : ''}
            </div>
            <h3 class="text-sm font-bold text-white mt-0.5">${day.title}</h3>
            <p class="text-xs text-gray-400">${day.exercises.length} exercícios • ${totalSets} séries</p>
          </div>
          <button onclick="selectDay(${day.dayIndex}); switchTab('hoje')" class="px-3 py-1.5 rounded-xl bg-[#232836] hover:bg-brandRed text-xs font-bold text-white">Abrir</button>
        </div>
        <div class="flex flex-wrap gap-1.5">${day.exercises.map(ex => `<button onclick="openExerciseModal('${ex.id}')" class="px-2 py-1 rounded-lg bg-[#0F1219] border border-borderSubtle text-[11px] text-gray-300 hover:border-brandRed">${ex.name}</button>`).join('')}</div>
      </div>`;
  }).join('');
}

function selectMapMuscle(id) { selectedMapMuscle = id; renderMapa(); }
function renderMapa() {
  const container = document.getElementById('tab-mapa');
  const matched = getAllExercises().filter(ex => ex.primary.includes(selectedMapMuscle) || ex.secondary.includes(selectedMapMuscle));
  const quickMuscles = Object.entries(MUSCLE_LABELS).map(([id, label]) =>
    `<button onclick="selectMapMuscle('${id}')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border ${selectedMapMuscle === id ? 'bg-brandRed text-white border-brandRed' : 'bg-bgCard text-gray-300 border-borderSubtle'}">${label}</button>`
  ).join('');

  container.innerHTML = `
    <div class="bg-bgCard border border-borderSubtle rounded-2xl p-3.5 space-y-3">
      <div class="flex items-center justify-between"><h2 class="text-sm font-bold text-white">Toque no músculo</h2><span class="px-2.5 py-1 rounded-lg bg-brandRed/15 text-brandRed text-xs font-bold">${MUSCLE_LABELS[selectedMapMuscle]}</span></div>
      ${renderAnatomySVG({ interactive: true, selectedMuscle: selectedMapMuscle })}
      <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">${quickMuscles}</div>
    </div>
    <div class="space-y-2.5">
      <h3 class="text-xs uppercase tracking-wider font-bold text-gray-400 px-1">Exercícios (${matched.length})</h3>
      ${matched.map(ex => {
        const isPrim = ex.primary.includes(selectedMapMuscle);
        return `<button onclick="openExerciseModal('${ex.id}')" class="w-full text-left bg-bgCard border border-borderSubtle hover:border-brandRed rounded-2xl p-3 flex items-center gap-3">
          <div class="demo-frame w-14 h-14 shrink-0 border border-white/15">${renderThumbContent(ex)}</div>
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5"><span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${isPrim ? 'bg-brandRed/20 text-brandRed' : 'bg-brandOrange/20 text-brandOrange'}">${isPrim ? 'Principal' : 'Secundário'}</span><span class="text-[11px] text-gray-400">${ex.dayShort} • ${ex.sets} séries</span></div>
            <p class="text-sm font-bold text-white truncate mt-0.5">${ex.name}</p>
          </div><span class="text-gray-500">›</span></button>`;
      }).join('')}
    </div>`;
}

// Calculator: Plate Loader (Anilhas)
function calculatePlates() {
  const target = parseFloat(document.getElementById('plateTarget').value) || 0;
  const bar = parseFloat(document.getElementById('plateBar').value) || 20;
  const out = document.getElementById('plateResult');
  if (target <= bar) { out.innerHTML = `<span class="text-gray-400">Peso menor ou igual à barra (${bar} kg).</span>`; return; }
  let perSide = (target - bar) / 2;
  const plates = [20, 15, 10, 5, 2.5, 1.25];
  const used = [];
  for (const p of plates) {
    const qty = Math.floor((perSide + 0.001) / p);
    if (qty > 0) { used.push(`${qty}x ${p}kg`); perSide -= qty * p; }
  }
  out.innerHTML = `<span class="text-brandGreen font-bold">Por lado:</span> ${used.length ? used.join(' + ') : '—'}${perSide > 0.1 ? ` <span class="text-brandOrange">(falta ${perSide.toFixed(2)}kg)</span>` : ''}`;
}

function saveApiKey() {
  const val = document.getElementById('geminiKeyInput').value.trim();
  appState.geminiApiKey = val;
  saveState();
  showToast(val ? 'Chave Gemini salva com sucesso!' : 'Chave removida (usando modo inteligente offline).');
}

function renderProgresso() {
  const container = document.getElementById('tab-progresso');
  const totalWorkouts = appState.history.length;
  const totalSetsDone = appState.history.reduce((s, h) => s + (h.completedSets || 0), 0);
  const totalVol = appState.history.reduce((s, h) => s + (h.volumeKg || 0), 0);
  const maxEntries = Object.entries(appState.maxWeights).filter(([, w]) => w > 0)
    .map(([id, w]) => { const ex = getAllExercises().find(e => e.id === id); return ex ? { name: ex.name, dayShort: ex.dayShort, weight: w } : null; })
    .filter(Boolean).sort((a, b) => b.weight - a.weight);

  container.innerHTML = `
    <div class="grid grid-cols-3 gap-2.5">
      <div class="bg-bgCard border border-borderSubtle rounded-2xl p-3 text-center"><p class="text-xl font-extrabold text-brandRed">${totalWorkouts}</p><p class="text-[11px] text-gray-400">Treinos</p></div>
      <div class="bg-bgCard border border-borderSubtle rounded-2xl p-3 text-center"><p class="text-xl font-extrabold text-brandGreen">${totalSetsDone}</p><p class="text-[11px] text-gray-400">Séries</p></div>
      <div class="bg-bgCard border border-borderSubtle rounded-2xl p-3 text-center"><p class="text-xl font-extrabold text-brandOrange">${totalVol >= 1000 ? (totalVol/1000).toFixed(1)+'t' : totalVol+'kg'}</p><p class="text-[11px] text-gray-400">Volume</p></div>
    </div>

    <!-- IA Config (Gemini API) -->
    <div class="bg-bgCard border border-brandPurple/40 rounded-2xl p-4 space-y-2.5">
      <h3 class="text-sm font-bold text-white flex items-center gap-1.5">✨ Inteligência Artificial (Opcional)</h3>
      <p class="text-xs text-gray-400">Cole sua chave gratuita da API do Google Gemini para identificar automaticamente os músculos e buscar o GIF de qualquer exercício novo. Sem chave, o app usa análise inteligente offline.</p>
      <div class="flex gap-2">
        <input id="geminiKeyInput" type="password" value="${appState.geminiApiKey || ''}" placeholder="Cole sua AIzaSy..." class="flex-1 bg-[#0F1219] border border-borderSubtle rounded-xl px-3 py-2 text-xs text-white focus:border-brandPurple focus:outline-none" />
        <button onclick="saveApiKey()" class="px-3.5 py-2 rounded-xl bg-brandPurple text-white text-xs font-bold">Salvar</button>
      </div>
    </div>

    <!-- Calculadora de Anilhas -->
    <div class="bg-bgCard border border-borderSubtle rounded-2xl p-4 space-y-2.5">
      <h3 class="text-sm font-bold text-white">🏋️ Calculadora de Anilhas</h3>
      <div class="grid grid-cols-3 gap-2">
        <div><label class="text-[10px] text-gray-400">Total (kg)</label><input id="plateTarget" type="number" value="60" oninput="calculatePlates()" class="w-full bg-[#0F1219] border border-borderSubtle rounded-xl px-2.5 py-1.5 text-xs font-bold text-white" /></div>
        <div><label class="text-[10px] text-gray-400">Barra (kg)</label><input id="plateBar" type="number" value="20" oninput="calculatePlates()" class="w-full bg-[#0F1219] border border-borderSubtle rounded-xl px-2.5 py-1.5 text-xs font-bold text-white" /></div>
        <div class="flex items-end"><button onclick="calculatePlates()" class="w-full py-1.5 rounded-xl bg-[#222836] text-xs font-bold text-white">Calcular</button></div>
      </div>
      <p id="plateResult" class="text-xs text-gray-300 pt-1">Por lado: 1x 20kg</p>
    </div>

    <!-- Backup -->
    <div class="bg-bgCard border border-borderSubtle rounded-2xl p-4 space-y-2.5">
      <h3 class="text-sm font-bold text-white">Backup dos Dados (JSON)</h3>
      <div class="grid grid-cols-2 gap-2">
        <button onclick="exportBackup()" class="py-2.5 rounded-xl bg-[#222836] text-xs font-bold text-white border border-borderSubtle">⬇ Exportar</button>
        <button onclick="document.getElementById('backupImportInput').click()" class="py-2.5 rounded-xl bg-brandRed/15 text-xs font-bold text-brandRed border border-brandRed/30">⬆ Importar</button>
      </div>
    </div>

    <!-- PRs -->
    <div class="bg-bgCard border border-borderSubtle rounded-2xl p-4 space-y-2">
      <h3 class="text-sm font-bold text-white">Recordes Pessoais (PR)</h3>
      ${maxEntries.length === 0 ? '<p class="text-xs text-gray-400">Registre cargas para ver seus recordes.</p>' : maxEntries.map(i => `<div class="py-1.5 flex justify-between text-xs border-b border-borderSubtle last:border-0"><span class="text-gray-200 truncate">${i.name}</span><span class="font-bold text-brandRed">${i.weight} kg</span></div>`).join('')}
    </div>

    <!-- Histórico -->
    <div class="bg-bgCard border border-borderSubtle rounded-2xl p-4 space-y-2">
      <h3 class="text-sm font-bold text-white">Histórico Recente</h3>
      ${appState.history.length === 0 ? '<p class="text-xs text-gray-400">Nenhum treino salvo ainda.</p>' : appState.history.slice(0, 15).map(h => `<div class="p-2.5 rounded-xl bg-[#0F1219] border border-borderSubtle flex justify-between items-center text-xs"><div><p class="font-bold text-white">${h.dayName}</p><p class="text-[10px] text-gray-400">${h.date} • ${h.volumeKg || 0} kg</p></div><span class="px-2 py-0.5 rounded bg-brandGreen/15 text-brandGreen font-bold">${h.completedSets}/${h.totalSets}</span></div>`).join('')}
    </div>`;
}

// Add Exercise Modal (AI Powered)
function openAddExerciseModal() {
  document.getElementById('addExerciseModal').classList.remove('hidden');
  document.getElementById('newExName').value = '';
  document.getElementById('newExSets').value = '3';
  document.getElementById('aiStatusMsg').textContent = '';
}
function closeAddExerciseModal() {
  document.getElementById('addExerciseModal').classList.add('hidden');
}

async function submitNewExerciseAI() {
  const name = document.getElementById('newExName').value.trim();
  const sets = Math.max(1, Math.min(10, parseInt(document.getElementById('newExSets').value, 10) || 3));
  const btn = document.getElementById('btnAnalyzeAdd');
  const msg = document.getElementById('aiStatusMsg');

  if (!name) { msg.textContent = 'Digite o nome do exercício.'; return; }

  btn.disabled = true;
  btn.textContent = 'Analisando...';
  msg.textContent = appState.geminiApiKey ? 'Consultando IA Gemini...' : 'Identificando músculos automaticamente...';

  const result = await analyzeExerciseWithAI(name, appState.geminiApiKey);
  const day = appState.plan.find(d => d.dayIndex === selectedDayIndex);
  if (day) {
    const newEx = {
      id: `custom-${Date.now()}`,
      name,
      sets,
      primary: result.primary,
      secondary: result.secondary,
      anim: result.anim,
      gifSearch: result.gifSearch,
      youtubeId: '',
      videoSearchQuery: result.videoSearchQuery,
      tips: result.tips
    };
    day.exercises.push(newEx);
    saveState();
    closeAddExerciseModal();
    renderHoje();
    updateHeader();
    showToast(result.source === 'gemini' ? 'Exercício criado com IA Gemini!' : 'Exercício adicionado com sucesso!');
    openExerciseModal(newEx.id);
  }

  btn.disabled = false;
  btn.textContent = '✨ Criar e Identificar Músculos';
}

// Exercise Detail Modal
function openExerciseModal(exId) {
  const ex = getAllExercises().find(e => e.id === exId);
  if (!ex) return;
  currentModalExId = exId;
  document.getElementById('modalDayTag').textContent = `${ex.dayName} • ${ex.sets} séries`;
  document.getElementById('modalTitle').textContent = ex.name;

  const hasGif = Boolean(gifCache[ex.id]);
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.videoSearchQuery)}`;
  const gifSearchUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(ex.gifSearch)}`;
  const noteVal = appState.notes[ex.id] || '';

  document.getElementById('modalBody').innerHTML = `
    <div class="space-y-2.5">
      <div class="demo-frame w-full h-56 border-2 border-white/15 shadow-lg">${renderThumbContent(ex)}</div>
      <div class="grid ${hasGif ? 'grid-cols-3' : 'grid-cols-2'} gap-2">
        <button onclick="triggerGifAttach('${ex.id}')" class="py-2.5 px-2 rounded-xl bg-brandRed text-white text-[11px] font-bold">📎 ${hasGif ? 'Trocar GIF' : 'Anexar GIF'}</button>
        <a href="${gifSearchUrl}" target="_blank" rel="noopener noreferrer" class="py-2.5 px-2 rounded-xl bg-[#222836] text-gray-100 text-[11px] font-bold text-center border border-borderSubtle">🔍 Buscar GIF</a>
        ${hasGif ? `<button onclick="removeAttachedGif('${ex.id}')" class="py-2.5 px-2 rounded-xl bg-[#222836] text-brandRed text-[11px] font-bold border border-brandRed/30">🗑 Remover</button>` : ''}
      </div>
    </div>

    <div class="flex items-center justify-between bg-[#161922] border border-borderSubtle rounded-xl px-3 py-2 text-xs">
      <span class="text-gray-300 font-semibold">Ajustar séries (${ex.sets}):</span>
      <div class="flex items-center gap-2">
        <button onclick="adjustSetsCount(${ex.dayIndex}, '${ex.id}', -1)" class="w-7 h-7 rounded-lg bg-[#232836] font-bold text-white">-</button>
        <button onclick="adjustSetsCount(${ex.dayIndex}, '${ex.id}', 1)" class="w-7 h-7 rounded-lg bg-[#232836] font-bold text-white">+</button>
        <button onclick="deleteExercise(${ex.dayIndex}, '${ex.id}')" class="px-2.5 py-1 rounded-lg bg-brandRed/15 text-brandRed font-bold ml-1">Excluir</button>
      </div>
    </div>

    <a href="${ytUrl}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#1A1F2B] border border-borderSubtle">
      <div class="flex items-center gap-2.5 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-brandRed flex items-center justify-center shrink-0"><svg width="16" height="16" viewBox="0 0 24 24" fill="#FFF"><polygon points="6,4 20,12 6,20"/></svg></div>
        <div class="min-w-0"><p class="text-xs font-bold text-white">Ver demonstração no YouTube</p><p class="text-[11px] text-gray-400 truncate">${ex.videoSearchQuery}</p></div>
      </div><span class="text-gray-400 text-xs font-bold">↗</span>
    </a>

    <div class="space-y-2">
      <h3 class="text-xs uppercase tracking-wider font-bold text-gray-300">Músculos Trabalhados</h3>
      ${renderAnatomySVG({ primary: ex.primary, secondary: ex.secondary })}
      <div class="bg-[#161922] border border-borderSubtle rounded-xl p-2.5 text-xs space-y-1">
        <p><strong class="text-brandRed">Principal:</strong> ${ex.primary.map(m => MUSCLE_LABELS[m] || m).join(', ')}</p>
        <p><strong class="text-brandOrange">Secundário:</strong> ${ex.secondary.length ? ex.secondary.map(m => MUSCLE_LABELS[m] || m).join(', ') : 'Isolado'}</p>
      </div>
    </div>

    <div class="bg-[#161922] border border-borderSubtle rounded-2xl p-3 space-y-2">
      <h3 class="text-xs uppercase tracking-wider font-bold text-white">📝 Minhas Anotações</h3>
      <textarea rows="2" placeholder="Ex: ajuste do banco no pino 4, pegada média..." onchange="updateNote('${ex.id}', this.value)" oninput="updateNote('${ex.id}', this.value)" class="w-full bg-[#0F1219] border border-borderSubtle rounded-xl p-2.5 text-xs text-white focus:border-brandRed focus:outline-none">${noteVal}</textarea>
    </div>

    <div class="bg-[#161922] border border-borderSubtle rounded-2xl p-3.5 space-y-2">
      <h3 class="text-xs uppercase tracking-wider font-bold text-white">Guia Rápido de Execução</h3>
      <ul class="space-y-1.5 text-xs text-gray-300">${ex.tips.map((t, i) => `<li class="flex gap-2"><span class="font-bold text-brandGreen">${i+1}.</span><span>${t}</span></li>`).join('')}</ul>
    </div>`;

  document.getElementById('exerciseModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeExerciseModal() {
  document.getElementById('exerciseModal').classList.add('hidden');
  document.body.style.overflow = '';
  currentModalExId = null;
}
document.getElementById('exerciseModal').addEventListener('click', (e) => { if (e.target.id === 'exerciseModal') closeExerciseModal(); });

// GIF Attach
let pendingGifExId = null;
function triggerGifAttach(exId) { pendingGifExId = exId; const i = document.getElementById('gifFileInput'); i.value = ''; i.click(); }
document.getElementById('gifFileInput').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file || !pendingGifExId) return;
  const r = new FileReader();
  r.onload = async (ev) => {
    await saveGifToDB(pendingGifExId, ev.target.result);
    showToast('GIF salvo offline!');
    if (currentModalExId === pendingGifExId) openExerciseModal(pendingGifExId);
    renderHoje();
  };
  r.readAsDataURL(file);
});
async function removeAttachedGif(exId) { await deleteGifFromDB(exId); showToast('GIF removido.'); openExerciseModal(exId); renderHoje(); }

// Navigation & Backup
function switchTab(tab) {
  activeTab = tab;
  ['hoje', 'semana', 'mapa', 'progresso'].forEach(t => document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tab));
  document.querySelectorAll('.nav-btn').forEach(b => {
    const act = b.dataset.nav === tab;
    b.classList.toggle('text-brandRed', act); b.classList.toggle('text-gray-400', !act);
  });
  if (tab === 'hoje') renderHoje();
  if (tab === 'semana') renderSemana();
  if (tab === 'mapa') renderMapa();
  if (tab === 'progresso') renderProgresso();
  updateHeader();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `backup-treino-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); URL.revokeObjectURL(url);
  showToast('Backup baixado!');
}

document.getElementById('backupImportInput').addEventListener('change', (e) => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try { appState = { ...getDefaultState(), ...JSON.parse(ev.target.result) }; saveState(); renderProgresso(); renderHoje(); updateHeader(); showToast('Backup importado!'); }
    catch { showToast('JSON inválido.'); }
  };
  r.readAsText(file);
});

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2800);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

(async function init() {
  await loadAllGifsFromDB();
  renderHoje();
  updateHeader();
})();
