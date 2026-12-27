/* ===========================================================
 * APP — Logic điều khiển ứng dụng Siêu Khỏe
 * =========================================================== */

(function() {
  "use strict";

  const {
    APP_VERSION,
    BODY_PARTS,
    PART_LABEL,
    PHASE_INFO,
    LEVEL_INFO,
    PHASE_OPTS,
    LEVEL_OPTS,
    EX_STRIPS,
    EX_STRIPS_BOY,
    EXERCISES,
    EX_MAP,
    PRESET_PROGRAMS,
    INFO_RESEARCH_HTML,
    INFO_PRINCIPLES_HTML
  } = window.APP_DATA;

  const { PART_ICON, MONO_SVG } = window.APP_ICONS;

  function svgScene(type, mode = "card") {
    const isBoy = (typeof themeMode !== "undefined" && themeMode === "boy");
    const uri = (isBoy && EX_STRIPS_BOY[type]) ? EX_STRIPS_BOY[type] : (EX_STRIPS[type] || EX_STRIPS["jumping_jack"]);
    if (mode === "strip") {
      return `<img class="strip-full" src="${uri}" alt="3 bước động tác">`;
    }
    if (mode === "thumb") {
      return `<div class="sprite-frame pos-0" style="background-image:url('${uri}');" role="img" aria-label="Minh họa động tác"></div>`;
    }
    if (mode === "hero") {
      return `<div class="sprite-frame anim-fast" style="background-image:url('${uri}');" role="img" aria-label="${isBoy ? "Bé trai" : "Bé gái"} tập nhảy dang tay"></div>`;
    }
    if (mode === "player-anim") {
      return `<div class="sprite-frame anim-fast" style="background-image:url('${uri}');" role="img" aria-label="Minh họa chuyển động"></div>`;
    }
    if (mode === "player-0" || mode === "player-1" || mode === "player-2") {
      const idx = mode.split("-")[1];
      return `<div class="sprite-frame pos-${idx}" style="background-image:url('${uri}');" role="img" aria-label="Minh họa bước ${Number(idx)+1}"></div>`;
    }
    return `<div class="sprite-frame anim-3" style="background-image:url('${uri}');" role="img" aria-label="Minh họa 3 bước"></div>`;
  }

  // Storage (localStorage)
  const STORE_PROGS = "autism_motor_custom_programs_v1";
  const STORE_LOGS = "autism_motor_logs_v1";
  const STORE_PREFS = "autism_motor_prefs_v1";
  function readStore(key, fallback) { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch { return fallback; } }
  function writeStore(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch { return false; } }
  function savePrefs() { return writeStore(STORE_PREFS, { activeProgramId, soundMode, themeMode, paceSec }); }

  let customPrograms = readStore(STORE_PROGS, []);
  let logs = readStore(STORE_LOGS, []);
  const savedPrefs = readStore(STORE_PREFS, {});
  let selectedPart = "all";
  let editingProgramId = null;
  let builderItems = [];

  // Sound mode: "voice" (chime + Vietnamese speech) | "chime" (only tones) | "off"
  let soundMode = (savedPrefs && ["voice", "chime", "off"].includes(savedPrefs.soundMode)) ? savedPrefs.soundMode : "voice";
  let themeMode = (savedPrefs && (savedPrefs.themeMode === "boy" || savedPrefs.themeMode === "girl")) ? savedPrefs.themeMode : "girl";
  let paceSec = (savedPrefs && Number(savedPrefs.paceSec) >= 1 && Number(savedPrefs.paceSec) <= 6) ? Number(savedPrefs.paceSec) : 2.5;
  let showCue = false;

  // Player state
  let activeProgramId = (savedPrefs && typeof savedPrefs.activeProgramId === "string") ? savedPrefs.activeProgramId : PRESET_PROGRAMS[0].id;
  let pStepIdx = 0;
  let pSetIdx = 1;
  let pPhase = "ready"; // ready | countdown | work | paused | rest | done
  let pCountdown = 0;
  let pTimeLeft = 0;
  let pTimer = null;
  let pSessionStart = null;
  let pElapsedSec = 0;
  let pCompletedReps = 0;
  let pRepHit = 0;
  let pBeatCount = 0;
  const pFrameMode = "auto";
  let pRepTimer = null;
  let pBeatTimer = null;
  let pFinishTimeout = null;

  /* -----------------------------------------------------------
   * AUDIO & VOICE COUNTDOWN ENGINE (Mobile-safe Web Audio + Single Audio Fallback)
   * ----------------------------------------------------------- */
  const AUDIO_BUFFERS = {};
  let audioCtx = null;
  let activeSource = null;
  let audioUnlocked = false;
  let preloadStarted = false;
  const sharedAudio = new Audio();
  sharedAudio.preload = "auto";
  sharedAudio.playsInline = true;

  function pad2(n) { return String(n).padStart(2, "0"); }
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        try { audioCtx = new AC(); } catch { audioCtx = null; }
      }
    }
    return audioCtx;
  }
  function loadAudioBuffer(key) {
    const ctx = getAudioCtx();
    if (!ctx || AUDIO_BUFFERS[key] || location.protocol === "file:") return;
    AUDIO_BUFFERS[key] = fetch(`assets/audio/${key}.mp3`)
      .then(r => r.ok ? r.arrayBuffer() : null)
      .then(buf => buf ? ctx.decodeAudioData(buf) : null)
      .then(decoded => { AUDIO_BUFFERS[key] = decoded || null; return decoded; })
      .catch(() => { AUDIO_BUFFERS[key] = null; return null; });
  }
  function preloadAllCountAudio() {
    if (preloadStarted || location.protocol === "file:") return;
    preloadStarted = true;
    for (let i = 1; i <= 40; i++) loadAudioBuffer(pad2(i));
  }
  function unlockAudio() {
    const ctx = getAudioCtx();
    if (ctx) {
      if (ctx.state === "suspended") {
        try { ctx.resume(); } catch {}
      }
      if (!audioUnlocked) {
        try {
          const silent = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = silent;
          src.connect(ctx.destination);
          src.start(0);
        } catch {}
        audioUnlocked = true;
      }
      preloadAllCountAudio();
    }
  }
  function stopVoiceCount() {
    if (activeSource) {
      try { activeSource.stop(0); } catch {}
      activeSource = null;
    }
    try { sharedAudio.pause(); sharedAudio.currentTime = 0; } catch {}
  }
  function playWithSharedAudio(key) {
    try {
      sharedAudio.pause();
      sharedAudio.src = `assets/audio/${key}.mp3`;
      sharedAudio.currentTime = 0;
      const p = sharedAudio.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {}
  }
  function playCountAudio(n) {
    if (soundMode === "off") return;
    const num = Number(n);
    if (!num || num < 1) return;
    const fileNum = ((Math.round(num) - 1) % 40) + 1;
    const key = pad2(fileNum);

    stopVoiceCount();
    const ctx = getAudioCtx();
    if (ctx && location.protocol !== "file:") {
      if (ctx.state === "suspended") {
        try { ctx.resume(); } catch {}
      }
      const cached = AUDIO_BUFFERS[key];
      if (cached && cached instanceof AudioBuffer) {
        try {
          const src = ctx.createBufferSource();
          src.buffer = cached;
          src.connect(ctx.destination);
          activeSource = src;
          src.onended = () => { if (activeSource === src) activeSource = null; };
          src.start(0);
          return;
        } catch {}
      }
      if (!cached) loadAudioBuffer(key);
    }
    playWithSharedAudio(key);
  }
  function stopTimersOnly() {
    if (pTimer) { clearInterval(pTimer); pTimer = null; }
    if (pRepTimer) { clearInterval(pRepTimer); pRepTimer = null; }
    if (pBeatTimer) { clearInterval(pBeatTimer); pBeatTimer = null; }
    if (pFinishTimeout) { clearTimeout(pFinishTimeout); pFinishTimeout = null; }
  }
  function playTone() {}
  function playBeep() {}
  function playBeatTick() {}
  function playStartChord() {}
  function speakVi(n) { playCountAudio(n); }
  function beep() {}
  function numToVi(n) { return String(n); }
  function cancelSpeech() { stopVoiceCount(); }

  // Mở khóa AudioContext ngay ở lần chạm đầu tiên trên điện thoại
  ["touchstart", "click"].forEach(ev => {
    document.addEventListener(ev, () => unlockAudio(), { once: true, passive: true });
  });

  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function openModal(html) {
    document.getElementById("modal-content").innerHTML = html;
    document.getElementById("modal-backdrop").classList.add("open");
  }
  let closeModal = function() { document.getElementById("modal-backdrop").classList.remove("open"); };
  document.getElementById("modal-close").addEventListener("click", () => closeModal());
  document.getElementById("modal-backdrop").addEventListener("click", e => { if (e.target.id === "modal-backdrop") closeModal(); });

  function allPrograms() { return [...PRESET_PROGRAMS, ...customPrograms]; }
  function estimateMinutes(items) {
    let sec = 0;
    for (const it of items) {
      const ex = EX_MAP[it.exId]; if (!ex) continue;
      const workSec = ex.mode === "time" ? Number(it.value || 15) : Number(it.value || 8) * 3.5;
      sec += Number(it.sets || 1) * (workSec + Number(it.rest || 15));
    }
    return Math.max(1, Math.round(sec / 60));
  }
  function toLocalISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function getWeekMinutes() {
    const cut = new Date(); cut.setDate(cut.getDate() - 6); cut.setHours(0,0,0,0);
    return logs.filter(l => new Date(l.date) >= cut).reduce((s, l) => s + Number(l.durationMin || 0), 0);
  }
  function calcStreak() {
    const days = new Set(logs.map(l => (l.date || "").slice(0, 10)).filter(Boolean));
    if (!days.size) return 0;
    let streak = 0; const d = new Date();
    for (let i = 0; i < 365; i++) {
      if (days.has(toLocalISO(d))) { streak++; d.setDate(d.getDate() - 1); }
      else if (i === 0) { d.setDate(d.getDate() - 1); }
      else break;
    }
    return streak;
  }
  function fmtSec(s) {
    s = Math.max(0, Math.round(s));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }
  function escapeAttr(s) { return escapeHtml(s); }

  // Navigation (2 main tabs: Tập Ngay, Chương Trình)
  function switchTab(tab) {
    let view = tab;
    if (tab === "play") view = "player";
    else if (tab === "programs") view = "presets";
    else if (tab === "info" || tab === "overview" || tab === "research" || tab === "principles" || tab === "safety") {
      openInfoModal(tab === "principles" || tab === "safety" ? "principles" : "research");
      return;
    }

    const mainOf = (view === "player" || view === "logs") ? "play" : "programs";

    document.querySelectorAll(".nav-btn[data-main]").forEach(b => b.classList.toggle("active", b.dataset.main === mainOf));
    document.getElementById("header-subnav-wrap").style.display = "flex";
    document.getElementById("subnav-play").style.display = mainOf === "play" ? "flex" : "none";
    document.getElementById("subnav-programs").style.display = mainOf === "programs" ? "flex" : "none";
    document.querySelectorAll(".subnav-btn[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === (view === "builder" ? "presets" : view)));
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));

    if (view === "exercises") renderExercises();
    if (view === "presets") renderPresets();
    if (view === "builder") renderBuilder();
    if (view === "player") renderPlayer();
    if (view === "logs") renderLogs();
    requestAnimationFrame(syncHeaderPadding);
  }
  document.querySelectorAll(".nav-btn[data-main]").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.main)));
  document.querySelectorAll(".subnav-btn[data-tab]").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach(btn => btn.addEventListener("click", () => switchTab(btn.dataset.goto)));

  function renderStats() {
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt("app-version", APP_VERSION);
    setTxt("nav-ex-count", EXERCISES.length);
    setTxt("stat-ex-total", EXERCISES.length);
    setTxt("stat-prog-total", allPrograms().length);
    setTxt("stat-log-total", logs.length);
    setTxt("stat-week-min", getWeekMinutes());
  }

  // Exercises Tab
  let selectedPhase = "all";
  let selectedLevel = "all";

  function closeAllCustomSelects() {
    document.querySelectorAll(".cselect.open").forEach(el => {
      el.classList.remove("open");
      const btn = el.querySelector(".cselect-btn");
      if (btn) btn.setAttribute("aria-expanded", "false");
    });
  }
  function renderCustomFilterMenus() {
    // Part menu
    const pCur = BODY_PARTS.find(p => p.id === selectedPart) || BODY_PARTS[0];
    const pCnt = pCur.id === "all" ? EXERCISES.length : EXERCISES.filter(e => e.part === pCur.id).length;
    document.getElementById("cs-part-label").innerHTML = `${MONO_SVG[pCur.id] || MONO_SVG.all}<span>${pCur.label} (${pCnt})</span>`;
    document.getElementById("cs-part-menu").innerHTML = BODY_PARTS.map(p => {
      const cnt = p.id === "all" ? EXERCISES.length : EXERCISES.filter(e => e.part === p.id).length;
      return `<button type="button" class="cselect-opt ${selectedPart === p.id ? "active" : ""}" data-val="${p.id}" role="option" aria-selected="${selectedPart === p.id}">${MONO_SVG[p.id] || MONO_SVG.all}<span>${p.label}</span><span class="cselect-opt-cnt">${cnt}</span></button>`;
    }).join("");
    document.getElementById("cs-part-menu").querySelectorAll(".cselect-opt").forEach(b => b.addEventListener("click", () => {
      selectedPart = b.dataset.val; closeAllCustomSelects(); renderCustomFilterMenus(); renderExercises();
    }));

    // Phase menu
    const phCur = PHASE_OPTS.find(x => x.id === selectedPhase) || PHASE_OPTS[0];
    document.getElementById("cs-phase-label").innerHTML = `${MONO_SVG[phCur.icon]}<span>${phCur.label}</span>`;
    document.getElementById("cs-phase-menu").innerHTML = PHASE_OPTS.map(x => {
      const cnt = x.id === "all" ? EXERCISES.length : EXERCISES.filter(e => e.phase === x.id).length;
      return `<button type="button" class="cselect-opt ${selectedPhase === x.id ? "active" : ""}" data-val="${x.id}" role="option" aria-selected="${selectedPhase === x.id}">${MONO_SVG[x.icon]}<span>${x.label}</span><span class="cselect-opt-cnt">${cnt}</span></button>`;
    }).join("");
    document.getElementById("cs-phase-menu").querySelectorAll(".cselect-opt").forEach(b => b.addEventListener("click", () => {
      selectedPhase = b.dataset.val; closeAllCustomSelects(); renderCustomFilterMenus(); renderExercises();
    }));

    // Level menu
    const lvCur = LEVEL_OPTS.find(x => x.id === selectedLevel) || LEVEL_OPTS[0];
    document.getElementById("cs-level-label").innerHTML = `${MONO_SVG[lvCur.icon]}<span>${lvCur.label}</span>`;
    document.getElementById("cs-level-menu").innerHTML = LEVEL_OPTS.map(x => {
      const cnt = x.id === "all" ? EXERCISES.length : EXERCISES.filter(e => e.level === x.id).length;
      return `<button type="button" class="cselect-opt ${selectedLevel === x.id ? "active" : ""}" data-val="${x.id}" role="option" aria-selected="${selectedLevel === x.id}">${MONO_SVG[x.icon]}<span>${x.label}</span><span class="cselect-opt-cnt">${cnt}</span></button>`;
    }).join("");
    document.getElementById("cs-level-menu").querySelectorAll(".cselect-opt").forEach(b => b.addEventListener("click", () => {
      selectedLevel = b.dataset.val; closeAllCustomSelects(); renderCustomFilterMenus(); renderExercises();
    }));
  }
  function renderPartChips() { renderCustomFilterMenus(); }

  // Toggle open/close on custom select buttons
  ["cs-part", "cs-phase", "cs-level"].forEach(id => {
    const wrap = document.getElementById(id);
    const btn = wrap.querySelector(".cselect-btn");
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const willOpen = !wrap.classList.contains("open");
      closeAllCustomSelects();
      if (willOpen) { wrap.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
    });
  });
  document.addEventListener("click", e => {
    if (!e.target.closest(".cselect")) closeAllCustomSelects();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") closeAllCustomSelects();
  });

  function renderExercises() {
    const filtered = EXERCISES.filter(e => {
      if (selectedPart !== "all" && e.part !== selectedPart) return false;
      if (selectedPhase !== "all" && e.phase !== selectedPhase) return false;
      if (selectedLevel !== "all" && e.level !== selectedLevel) return false;
      return true;
    });
    const countEl = document.getElementById("ex-result-count");
    if (countEl) countEl.textContent = `${filtered.length} bài`;
    const grid = document.getElementById("exercise-grid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state card" style="grid-column:1/-1;">Không có bài tập khớp lựa chọn này. Bạn hãy đổi lại một trong 3 bộ lọc nhé!</div>`;
      return;
    }
    grid.innerHTML = filtered.map(e => {
      const pi = PHASE_INFO[e.phase], li = LEVEL_INFO[e.level];
      const metric = e.mode === "time" ? `${e.defaultSets} hiệp &times; ${e.defaultValue} giây` : `${e.defaultSets} hiệp &times; ${e.defaultValue} lần`;
      return `
        <article class="ex-card">
          <div class="ex-svg-box" data-detail="${e.id}">
            <span class="muscle-tag-float" style="display:inline-flex;align-items:center;gap:5px;">${MONO_SVG[e.part] || ""}${PART_LABEL[e.part]}</span>
            ${svgScene(e.svg, "card")}
          </div>
          <div class="ex-body">
            <div class="ex-badges">
              <span class="badge ${pi.cls}" style="gap:4px;">${MONO_SVG[e.phase] || ""}${pi.label}</span>
              <span class="badge ${li.cls}" style="gap:4px;">${MONO_SVG[e.level] || ""}${li.label}</span>
            </div>
            <h3 class="ex-title" data-detail="${e.id}">${e.name}</h3>
            <p class="ex-meta"><strong>${metric}</strong> &bull; Nghỉ ${e.rest}s</p>
            <div class="ex-actions">
              <button class="btn btn-secondary btn-sm" style="flex:1;" data-detail="${e.id}">
                <svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
                Xem
              </button>
              <button class="btn btn-soft btn-sm" style="width:40px;padding:7px 0;flex-shrink:0;" data-add-builder="${e.id}" aria-label="Thêm vào lịch" title="Thêm vào lịch"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
            </div>
          </div>
        </article>`;
    }).join("");
    grid.querySelectorAll("[data-detail]").forEach(el => el.addEventListener("click", () => showExerciseDetail(el.dataset.detail)));
    grid.querySelectorAll("[data-add-builder]").forEach(el => el.addEventListener("click", () => {
      addExerciseToBuilder(el.dataset.addBuilder);
      toast(`Đã thêm "${EX_MAP[el.dataset.addBuilder].name}" vào giáo án`);
    }));
  }
  function showExerciseDetail(id) {
    const e = EX_MAP[id]; if (!e) return;
    const pi = PHASE_INFO[e.phase], li = LEVEL_INFO[e.level];
    const metric = e.mode === "time" ? `${e.defaultSets} hiệp &times; ${e.defaultValue} giây` : `${e.defaultSets} hiệp &times; ${e.defaultValue} lần`;
    openModal(`
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
        <span class="badge badge-part" style="gap:4px;">${MONO_SVG[e.part] || ""}${PART_LABEL[e.part]}</span>
        <span class="badge ${pi.cls}" style="gap:4px;">${MONO_SVG[e.phase] || ""}${pi.label}</span>
        <span class="badge ${li.cls}" style="gap:4px;">${MONO_SVG[e.level] || ""}${li.label}</span>
      </div>
      <h3 style="margin:0 0 12px;font-size:21px;font-weight:700;">${e.name}</h3>
      <div style="margin-bottom:14px;">
        ${svgScene(e.svg, "strip")}
        <div class="step-labels-3"><span>Bước 1: Chuẩn bị</span><span>Bước 2: Thực hiện</span><span>Bước 3: Hoàn thành</span></div>
      </div>
      <p style="margin:0 0 10px;font-size:13.5px;"><strong>Khuyến nghị:</strong> ${metric} &nbsp;|&nbsp; <strong>Nghỉ:</strong> ${e.rest} giây &nbsp;|&nbsp; <strong>Dụng cụ:</strong> ${e.equip}</p>
      <strong style="font-size:13.5px;">Các bước thực hiện:</strong>
      <ol style="margin:6px 0 12px;padding-left:20px;font-size:13.5px;">
        ${e.steps.map(s => `<li style="margin-bottom:5px;">${s}</li>`).join("")}
      </ol>
      <div class="player-cue" style="margin:0 0 16px;"><strong>Gợi ý cho bé:</strong> ${e.cue}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn btn-primary" id="modal-add-b">+ Thêm vào lịch tập</button>
        <button class="btn btn-secondary" id="modal-close-btn">Đóng</button>
      </div>
    `);
    document.getElementById("modal-add-b").addEventListener("click", () => { addExerciseToBuilder(e.id); toast(`Đã thêm "${e.name}" vào lịch`); closeModal(); });
    document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  }

  // Presets Tab
  function renderPresets() {
    const grid = document.getElementById("presets-grid");
    grid.innerHTML = allPrograms().map(p => {
      const est = estimateMinutes(p.items);
      const thumbsHtml = p.items.slice(0, 6).map(it => {
        const ex = EX_MAP[it.exId]; if (!ex) return "";
        return `<button type="button" class="preset-thumb-btn" data-preview-ex="${ex.id}" title="${escapeAttr(ex.name)}">${svgScene(ex.svg, "thumb")}</button>`;
      }).join("") + (p.items.length > 6 ? `<div class="preset-thumb-more">+${p.items.length - 6}</div>` : "");
      const preview = p.items.map(it => {
        const ex = EX_MAP[it.exId]; if (!ex) return "";
        const m = ex.mode === "time" ? `${it.sets}&times;${it.value}s` : `${it.sets}&times;${it.value} lần`;
        return `<li><div class="preset-li-left"><div class="preset-li-thumb">${svgScene(ex.svg, "thumb")}</div><span>${ex.name}</span></div><span class="muted-note"><strong>${m}</strong></span></li>`;
      }).join("");
      return `
        <div class="card preset-card">
          <div class="flex-between">
            <span class="badge ${p.isPreset ? "badge-org" : "badge-calm"}">${p.isPreset ? "Chương trình mẫu" : "Tự tạo"}</span>
            <span class="muted-note"><strong>${p.items.length}</strong> bài • ~<strong>${est}</strong> phút</span>
          </div>
          <h3>${escapeHtml(p.name)}</h3>
          <p>${escapeHtml(p.age || "")}</p>
          <div class="preset-thumbs" aria-label="Hình minh họa các bài trong chương trình">${thumbsHtml}</div>
          <details class="mini-disc">
            <summary><span>Xem chi tiết ${p.items.length} bài tập</span><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M6 9l6 6 6-6"/></svg></summary>
            <ul class="preset-list">${preview}</ul>
          </details>
          <div class="preset-footer">
            <button class="btn btn-primary btn-sm" data-start-prog="${p.id}">&#9654; Tập ngay</button>
            <button class="btn btn-indigo btn-sm" data-clone-prog="${p.id}">${p.isPreset ? "Sao chép & sửa" : "Chỉnh sửa"}</button>
            ${p.isPreset ? "" : `<button class="btn btn-danger btn-sm" data-del-prog="${p.id}">Xóa</button>`}
          </div>
        </div>`;
    }).join("");
    grid.querySelectorAll("[data-preview-ex]").forEach(btn => btn.addEventListener("click", () => showExerciseDetail(btn.dataset.previewEx)));
    grid.querySelectorAll("[data-start-prog]").forEach(btn => btn.addEventListener("click", () => startProgram(btn.dataset.startProg)));
    grid.querySelectorAll("[data-clone-prog]").forEach(btn => btn.addEventListener("click", () => loadProgramToBuilder(btn.dataset.cloneProg)));
    grid.querySelectorAll("[data-del-prog]").forEach(btn => btn.addEventListener("click", () => confirmDeleteProgram(btn.dataset.delProg)));
  }
  function confirmDeleteProgram(id) {
    const p = customPrograms.find(x => x.id === id); if (!p) return;
    openModal(`
      <h3 style="margin:0 0 8px;">Xóa chương trình?</h3>
      <p style="font-size:14px;color:var(--text-muted);margin:0 0 16px;">Bạn có chắc muốn xóa "<strong>${escapeHtml(p.name)}</strong>"?</p>
      <div style="display:flex;gap:8px;justify-content:flex-end;">
        <button class="btn btn-secondary" id="cf-cancel">Hủy</button>
        <button class="btn btn-danger" id="cf-ok">Xóa</button>
      </div>
    `);
    document.getElementById("cf-cancel").addEventListener("click", closeModal);
    document.getElementById("cf-ok").addEventListener("click", () => {
      customPrograms = customPrograms.filter(x => x.id !== id);
      writeStore(STORE_PROGS, customPrograms);
      if (activeProgramId === id) activeProgramId = PRESET_PROGRAMS[0].id;
      closeModal(); renderPresets(); renderStats(); toast("Đã xóa chương trình.");
    });
  }

  // Builder Tab
  function addExerciseToBuilder(exId) {
    const ex = EX_MAP[exId]; if (!ex) return;
    builderItems.push({ exId, sets: ex.defaultSets, value: ex.defaultValue, rest: ex.rest, note: "" });
    renderBuilderItems();
  }
  function loadProgramToBuilder(id) {
    const p = allPrograms().find(x => x.id === id); if (!p) return;
    editingProgramId = p.isPreset ? null : p.id;
    document.getElementById("builder-mode-title").textContent = p.isPreset ? "Sao chép từ mẫu (Tạo mới)" : "Chỉnh sửa chương trình";
    document.getElementById("b-name").value = p.isPreset ? p.name + " (Bản của tôi)" : p.name;
    document.getElementById("b-age").value = p.age || "";
    document.getElementById("b-desc").value = p.desc || "";
    builderItems = p.items.map(i => ({ ...i }));
    switchTab("builder");
  }
  function resetBuilder() {
    editingProgramId = null;
    document.getElementById("builder-mode-title").textContent = "Chương trình mới";
    document.getElementById("b-name").value = "";
    document.getElementById("b-age").value = "";
    document.getElementById("b-desc").value = "";
    builderItems = [];
    renderBuilderItems();
  }
  document.getElementById("btn-builder-reset").addEventListener("click", resetBuilder);
  document.getElementById("btn-new-preset").addEventListener("click", () => { resetBuilder(); switchTab("builder"); });
  document.getElementById("btn-builder-back").addEventListener("click", () => switchTab("presets"));
  function renderBuilderItems() {
    const wrap = document.getElementById("builder-items");
    document.getElementById("b-count").textContent = builderItems.length;
    document.getElementById("b-est-min").textContent = builderItems.length ? estimateMinutes(builderItems) : 0;
    if (!builderItems.length) {
      wrap.innerHTML = `<div class="empty-state" style="border:1.5px dashed var(--border-strong);border-radius:14px;">Chưa có bài tập nào. Hãy nhấn <strong>+ Thêm</strong> ở cột bên phải!</div>`;
      return;
    }
    wrap.innerHTML = builderItems.map((it, idx) => {
      const ex = EX_MAP[it.exId]; if (!ex) return "";
      const valLabel = ex.mode === "time" ? "Giây / hiệp" : "Lần lặp / hiệp";
      return `
        <div class="builder-item">
          <div class="builder-item-head">
            <strong style="font-size:13.5px;">${idx + 1}. ${ex.name} <span class="badge badge-part" style="margin-left:4px;">${PART_LABEL[ex.part]}</span></strong>
            <div class="builder-item-actions">
              <button type="button" class="icon-pill-btn" data-move-up="${idx}" ${idx === 0 ? "disabled" : ""} aria-label="Lên"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg></button>
              <button type="button" class="icon-pill-btn" data-move-dn="${idx}" ${idx === builderItems.length - 1 ? "disabled" : ""} aria-label="Xuống"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
              <button type="button" class="icon-pill-btn del" data-rm="${idx}" aria-label="Xóa"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button>
            </div>
          </div>
          <div class="builder-item-fields">
            <div>
              <label class="field-label">Số hiệp</label>
              <div class="num-stepper">
                <button type="button" class="step-btn" data-step="-1" data-idx="${idx}" data-field="sets" data-min="1" data-max="10" aria-label="Giảm hiệp"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
                <input type="number" min="1" max="10" data-idx="${idx}" data-field="sets" value="${it.sets}">
                <button type="button" class="step-btn" data-step="1" data-idx="${idx}" data-field="sets" data-min="1" data-max="10" aria-label="Tăng hiệp"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
              </div>
            </div>
            <div>
              <label class="field-label">${valLabel}</label>
              <div class="num-stepper">
                <button type="button" class="step-btn" data-step="-1" data-idx="${idx}" data-field="value" data-min="1" data-max="300" aria-label="Giảm"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
                <input type="number" min="1" max="300" data-idx="${idx}" data-field="value" value="${it.value}">
                <button type="button" class="step-btn" data-step="1" data-idx="${idx}" data-field="value" data-min="1" data-max="300" aria-label="Tăng"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
              </div>
            </div>
            <div>
              <label class="field-label">Nghỉ (giây)</label>
              <div class="num-stepper">
                <button type="button" class="step-btn" data-step="-5" data-idx="${idx}" data-field="rest" data-min="0" data-max="180" aria-label="Giảm nghỉ"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg></button>
                <input type="number" min="0" max="180" data-idx="${idx}" data-field="rest" value="${it.rest}">
                <button type="button" class="step-btn" data-step="5" data-idx="${idx}" data-field="rest" data-min="0" data-max="180" aria-label="Tăng nghỉ"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
              </div>
            </div>
            <div><label class="field-label">Lời nhắc</label><input type="text" class="input" style="border-radius:999px;padding:7px 12px;" data-idx="${idx}" data-field="note" value="${escapeAttr(it.note || "")}" placeholder="Tùy chọn"></div>
          </div>
        </div>`;
    }).join("");
    wrap.querySelectorAll("[data-move-up]").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.moveUp); if (i > 0) { [builderItems[i-1], builderItems[i]] = [builderItems[i], builderItems[i-1]]; renderBuilderItems(); }
    }));
    wrap.querySelectorAll("[data-move-dn]").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.moveDn); if (i < builderItems.length - 1) { [builderItems[i], builderItems[i+1]] = [builderItems[i+1], builderItems[i]]; renderBuilderItems(); }
    }));
    wrap.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => { builderItems.splice(Number(b.dataset.rm), 1); renderBuilderItems(); }));
    wrap.querySelectorAll(".step-btn").forEach(btn => btn.addEventListener("click", () => {
      const i = Number(btn.dataset.idx);
      const f = btn.dataset.field;
      const delta = Number(btn.dataset.step);
      const minV = Number(btn.dataset.min);
      const maxV = Number(btn.dataset.max);
      const cur = Number(builderItems[i][f]) || 0;
      const next = Math.max(minV, Math.min(maxV, cur + delta));
      builderItems[i][f] = next;
      const inp = wrap.querySelector(`input[data-idx="${i}"][data-field="${f}"]`);
      if (inp) inp.value = next;
      document.getElementById("b-est-min").textContent = estimateMinutes(builderItems);
    }));
    wrap.querySelectorAll("[data-field]").forEach(inp => inp.addEventListener("input", () => {
      const i = Number(inp.dataset.idx), f = inp.dataset.field;
      builderItems[i][f] = f === "note" ? inp.value : Math.max(f === "rest" ? 0 : 1, Number(inp.value) || 1);
      document.getElementById("b-est-min").textContent = estimateMinutes(builderItems);
    }));
  }
  function renderBuilderPicker() {
    const partSel = document.getElementById("b-pick-part");
    if (!partSel.options.length) partSel.innerHTML = BODY_PARTS.map(p => `<option value="${p.id}">${p.label}</option>`).join("");
    const pt = partSel.value || "all";
    const list = EXERCISES.filter(e => pt === "all" || e.part === pt);
    const wrap = document.getElementById("builder-picker");
    wrap.innerHTML = list.map(e => `
      <div class="mini-ex-pick">
        <div class="mini-ex-info">
          <div class="mini-ex-thumb">${svgScene(e.svg, "thumb")}</div>
          <div style="min-width:0;">
            <div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${e.name}</div>
            <div class="muted-note" style="font-size:11.5px;">${PART_LABEL[e.part]} • ${e.mode === "time" ? e.defaultValue + "s" : e.defaultValue + " lần"}</div>
          </div>
        </div>
        <button class="btn btn-soft btn-sm" style="width:36px;height:36px;padding:0;border-radius:999px;flex-shrink:0;" data-pick-add="${e.id}" aria-label="Thêm vào lịch" title="Thêm vào lịch"><svg class="ico ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>
      </div>`).join("");
    wrap.querySelectorAll("[data-pick-add]").forEach(b => b.addEventListener("click", () => addExerciseToBuilder(b.dataset.pickAdd)));
  }
  function renderBuilder() { renderBuilderItems(); renderBuilderPicker(); }
  document.getElementById("b-pick-part").addEventListener("change", renderBuilderPicker);
  function saveBuilder(andPlay) {
    const name = document.getElementById("b-name").value.trim();
    if (!name) { toast("Vui lòng nhập tên chương trình."); return; }
    if (!builderItems.length) { toast("Hãy thêm ít nhất 1 bài tập."); return; }
    const obj = { id: editingProgramId || "custom_" + Date.now(), isPreset: false, name, age: document.getElementById("b-age").value.trim(), desc: document.getElementById("b-desc").value.trim(), items: builderItems.map(i => ({ ...i })) };
    if (editingProgramId) { const idx = customPrograms.findIndex(x => x.id === editingProgramId); if (idx >= 0) customPrograms[idx] = obj; else customPrograms.push(obj); }
    else customPrograms.push(obj);
    writeStore(STORE_PROGS, customPrograms);
    toast(`Đã lưu "${name}"`); renderStats();
    if (andPlay) startProgram(obj.id); else { resetBuilder(); switchTab("presets"); }
  }
  document.getElementById("btn-save-program").addEventListener("click", () => saveBuilder(false));
  document.getElementById("btn-save-and-play").addEventListener("click", () => saveBuilder(true));

  /* -----------------------------------------------------------
   * WORKOUT PLAYER WITH 3-2-1 AUDIO + VOICE COUNTDOWN
   * ----------------------------------------------------------- */
  function stopTimers() {
    stopTimersOnly();
    cancelSpeech();
  }
  function startProgram(id) {
    stopTimers();
    activeProgramId = id; savePrefs();
    pStepIdx = 0; pSetIdx = 1; pPhase = "ready"; pTimeLeft = 0; pCountdown = 0;
    pSessionStart = null; pElapsedSec = 0; pCompletedReps = 0; pRepHit = 0; pBeatCount = 0;
    switchTab("player");
  }
  document.getElementById("player-prog-select").addEventListener("change", e => startProgram(e.target.value));

  function launchWithCountdown(onGo) {
    stopTimers();
    pPhase = "countdown";
    pCountdown = 3;
    playCountAudio(3);
    renderPlayer();
    pTimer = setInterval(() => {
      pCountdown--;
      if (pCountdown > 0) {
        playCountAudio(pCountdown);
        renderPlayer();
      } else if (pCountdown === 0) {
        renderPlayer();
      } else {
        stopTimers();
        onGo();
      }
    }, 900);
  }

  function renderPlayer() {
    const progs = allPrograms();
    const sel = document.getElementById("player-prog-select");
    sel.innerHTML = progs.map(p => `<option value="${p.id}" ${p.id === activeProgramId ? "selected" : ""}>${escapeHtml(p.name)}</option>`).join("");
    const prog = progs.find(p => p.id === activeProgramId) || progs[0];
    if (!prog) return;
    activeProgramId = prog.id;

    const stripEl = document.getElementById("player-schedule-strip");
    stripEl.innerHTML = prog.items.map((it, idx) => {
      const ex = EX_MAP[it.exId]; if (!ex) return "";
      const cls = pPhase === "done" || idx < pStepIdx ? "done" : idx === pStepIdx ? "current" : "";
      const icon = pPhase === "done" || idx < pStepIdx ? "&#10003;" : (idx + 1) + ".";
      return `<div class="vs-pill ${cls}"><span>${icon}</span><span>${ex.name}</span></div>`;
    }).join("");
    requestAnimationFrame(() => scrollActivePillIntoView());

    const stage = document.getElementById("player-stage");
    if (pPhase === "done") {
      const mins = Math.max(1, Math.round(pElapsedSec / 60));
      stage.innerHTML = `
        <div style="padding:10px 0;">
          <div style="font-size:46px;margin-bottom:6px;">&#11088;</div>
          <h3 style="margin:0 0 6px;font-size:25px;color:var(--primary);font-weight:800;">Xuất sắc! Hoàn thành buổi tập!</h3>
          <p class="muted-note" style="margin:0 0 18px;">Thời gian thực tế: <strong>${mins} phút</strong> (${fmtSec(pElapsedSec)}) • Tổng lần lặp: <strong>${pCompletedReps}</strong></p>
          <div style="max-width:480px;margin:0 auto;text-align:left;background:var(--surface-soft);border:1px solid var(--border);border-radius:16px;padding:18px;">
            <div style="font-weight:800;margin-bottom:10px;">Ghi nhật ký buổi tập</div>
            <div class="grid-2" style="margin-bottom:10px;">
              <div>
                <label class="field-label">Cảm xúc / Hợp tác</label>
                <select id="log-mood" class="select">
                  <option value="Rất vui &amp; hợp tác">Rất vui &amp; hợp tác</option>
                  <option value="Bình thường">Bình thường</option>
                  <option value="Hơi mệt / cần nghỉ">Hơi mệt / cần nghỉ</option>
                </select>
              </div>
              <div>
                <label class="field-label">Mức độ hỗ trợ</label>
                <select id="log-prompt" class="select">
                  <option value="Tự lập">Tự lập</option>
                  <option value="Nhắc bằng hình">Nhắc bằng hình</option>
                  <option value="Nhắc bằng lời">Nhắc bằng lời</option>
                  <option value="Hỗ trợ tay">Hỗ trợ tay</option>
                </select>
              </div>
            </div>
            <div style="margin-bottom:12px;">
              <label class="field-label">Ghi chú quan sát</label>
              <textarea id="log-note" class="textarea" rows="2" placeholder="VD: Bé rất thích bài đi gấu, hợp tác tốt..."></textarea>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="btn-save-session-log">Lưu vào nhật ký</button>
              <button class="btn btn-secondary" id="btn-restart-prog">Tập lại</button>
            </div>
          </div>
        </div>`;
      document.getElementById("btn-save-session-log").addEventListener("click", () => {
        logs.unshift({
          id: "log_" + Date.now(), date: new Date().toISOString(), programName: prog.name,
          durationMin: mins, repsTotal: pCompletedReps, exercisesCount: prog.items.length,
          mood: document.getElementById("log-mood").value, promptLevel: document.getElementById("log-prompt").value,
          note: document.getElementById("log-note").value.trim()
        });
        writeStore(STORE_LOGS, logs); renderStats(); toast("Đã lưu nhật ký buổi tập!"); switchTab("logs");
      });
      document.getElementById("btn-restart-prog").addEventListener("click", () => startProgram(prog.id));
      return;
    }

    const item = prog.items[pStepIdx];
    const ex = EX_MAP[item.exId]; if (!ex) return;
    const pi = PHASE_INFO[ex.phase];
    const pct = Math.round((pStepIdx / prog.items.length) * 100);
    const isTimerEx = ex.mode === "time";

    const countdownHtml = pPhase === "countdown" ? `
      <div class="countdown-overlay">
        <div style="font-size:15px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#99f6e4;">Chuẩn bị: ${ex.name}</div>
        <div class="countdown-num">${pCountdown > 0 ? pCountdown : "BẮT ĐẦU!"}</div>
      </div>` : "";

    let bodyHtml = "";
    if (pPhase === "rest") {
      bodyHtml = `
        <span class="badge badge-org">Thời gian nghỉ ngơi</span>
        <h3 style="margin:10px 0 4px;font-size:24px;font-weight:800;">Uống chút nước &amp; hít thở nhẹ</h3>
        <p class="muted-note" style="margin:0;">Tiếp theo: <strong>${pSetIdx <= item.sets ? ex.name + " (Hiệp " + pSetIdx + "/" + item.sets + ")" : (prog.items[pStepIdx+1] ? EX_MAP[prog.items[pStepIdx+1].exId].name : "Hoàn thành")}</strong></p>
        <div class="timer-display rest">${fmtSec(pTimeLeft)}</div>
        <div class="player-controls">
          <button class="btn btn-secondary" id="p-add10">+10 giây</button>
          <button class="btn btn-primary" id="p-skip-rest">Bỏ qua nghỉ &rarr;</button>
        </div>`;
    } else {
      const dotsHtml = !isTimerEx ? `<div class="rep-dots">${Array.from({ length: Math.min(20, Number(item.value)) }, (_, i) => `<span class="rep-dot ${i < pRepHit ? "hit" : ""}">${i+1}</span>`).join("")}</div>` : "";
      bodyHtml = `
        <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
          <span class="badge badge-part">${PART_LABEL[ex.part]}</span>
          <span class="badge ${pi.cls}">${pi.label}</span>
          <span class="badge badge-easy">Hiệp ${pSetIdx} / ${item.sets}</span>
        </div>
        <h3 style="margin:4px 0 0;font-size:24px;font-weight:800;letter-spacing:-0.01em;">${ex.name}</h3>
        <div class="player-svg-box">${svgScene(ex.svg, pPhase === "work" ? "player-anim" : "card")}</div>
        ${isTimerEx
          ? `<div class="timer-display">${fmtSec(pPhase === "ready" ? item.value : pTimeLeft)}</div>
             <div class="muted-note">${pPhase === "work" && pBeatCount > 0 ? `<span class="badge badge-org" style="font-size:13px;padding:4px 12px;">Nhịp đếm: ${pBeatCount}</span>` : `Mục tiêu: <strong>${item.value} giây</strong> (đếm nhịp 1, 2, 3...)`}</div>`
          : `<div class="timer-display">${pRepHit > 0 ? pRepHit + " / " : ""}${item.value} <span style="font-size:22px;font-weight:700;">lần</span></div>
             <div class="muted-note">Nhấn <strong>Bắt đầu đếm nhịp</strong> để máy đếm 3-2-1 rồi hô từng lần lặp!</div>
             ${dotsHtml}`
        }
        <div class="player-controls-group">
          <div class="player-controls">
            ${pStepIdx > 0 || pSetIdx > 1 ? `<button class="btn btn-secondary" id="p-prev">&larr; Trước</button>` : ""}
            ${isTimerEx
              ? `<button class="btn btn-primary" id="p-start-pause">${pPhase === "work" ? "Tạm dừng" : (pPhase === "paused" ? "Tiếp tục" : "&#9654; Bắt đầu (3-2-1)")}</button>`
              : `<button class="btn btn-indigo" id="p-auto-rep">${pPhase === "work" ? "Dừng đếm nhịp" : "&#9654; Đếm nhịp (3-2-1)"}</button>
                 <button class="btn btn-primary" id="p-done-set">&#10003; Xong hiệp ${pSetIdx}</button>`
            }
            <button class="btn btn-soft" id="p-skip">Bỏ qua</button>
          </div>
          <div class="pace-control">
            <input type="range" id="p-pace-slider" min="1" max="6" step="0.5" value="${paceSec}" style="--pace-pct:${((paceSec - 1) / 5) * 100}%;" aria-label="Thời gian 1 nhịp đếm">
            <strong id="p-pace-val">${paceSec.toFixed(1)} giây / nhịp</strong>
          </div>
        </div>
        <div class="player-cue"><strong>Gợi ý:</strong> ${escapeHtml(item.note ? item.note + " — " : "")}${ex.cue}</div>`;
    }

    stage.innerHTML = `${countdownHtml}
      <div class="flex-between" style="font-size:12.5px;color:var(--text-muted);font-weight:600;">
        <span>Bài ${pStepIdx + 1} / ${prog.items.length}</span>
        <span>Tiến độ: ${pct}% • Đã tập: ${fmtSec(pElapsedSec)}</span>
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;"></div></div>
      ${bodyHtml}`;
    const btnPrev = document.getElementById("p-prev");
    if (btnPrev) btnPrev.addEventListener("click", () => {
      stopTimers();
      if (pSetIdx > 1) pSetIdx--; else if (pStepIdx > 0) { pStepIdx--; pSetIdx = 1; }
      pPhase = "ready"; pTimeLeft = 0; pRepHit = 0; pBeatCount = 0; renderPlayer();
    });

    const paceSlider = document.getElementById("p-pace-slider");
    const paceValEl = document.getElementById("p-pace-val");
    if (paceSlider) paceSlider.addEventListener("input", () => {
      paceSec = Math.max(1, Math.min(6, Number(paceSlider.value) || 2.5));
      paceSlider.style.setProperty("--pace-pct", `${((paceSec - 1) / 5) * 100}%`);
      if (paceValEl) paceValEl.textContent = `${paceSec.toFixed(1)} giây / nhịp`;
      savePrefs();
      if (pPhase === "work") {
        if (isTimerEx && pBeatTimer) {
          startBeatLoop();
        } else if (!isTimerEx && pRepTimer) {
          clearInterval(pRepTimer);
          const target = Number(item.value || 8);
          pRepTimer = setInterval(() => runRepTick(prog, item, ex, target), Math.round(paceSec * 1000));
        }
      }
    });

    const runRepTick = (progObj, itemObj, exObj, target) => {
      pRepHit++;
      pElapsedSec += paceSec;
      playCountAudio(pRepHit);
      renderPlayer();
      if (pRepHit >= target) {
        stopTimersOnly();
        pCompletedReps += target;
        pFinishTimeout = setTimeout(() => completeSet(progObj, itemObj, exObj), 1400);
      }
    };

    const btnSP = document.getElementById("p-start-pause");
    if (btnSP) btnSP.addEventListener("click", () => {
      if (!pSessionStart) pSessionStart = Date.now();
      if (pPhase === "work") {
        stopTimers(); pPhase = "paused"; renderPlayer();
      } else if (pPhase === "paused") {
        pPhase = "work";
        startCountdown(() => completeSet(prog, item, ex), true);
        renderPlayer();
      } else {
        launchWithCountdown(() => {
          pTimeLeft = Number(item.value || 20);
          pBeatCount = 1;
          pPhase = "work";
          playCountAudio(1);
          startCountdown(() => completeSet(prog, item, ex), true);
          renderPlayer();
        });
      }
    });

    const btnAutoRep = document.getElementById("p-auto-rep");
    if (btnAutoRep) btnAutoRep.addEventListener("click", () => {
      if (!pSessionStart) pSessionStart = Date.now();
      if (pPhase === "work") {
        stopTimers(); pPhase = "ready"; renderPlayer(); return;
      }
      pRepHit = 0;
      launchWithCountdown(() => {
        pPhase = "work";
        const target = Number(item.value || 8);
        runRepTick(prog, item, ex, target);
        if (pRepHit < target) {
          pRepTimer = setInterval(() => runRepTick(prog, item, ex, target), Math.round(paceSec * 1000));
        }
      });
    });

    const btnDoneSet = document.getElementById("p-done-set");
    if (btnDoneSet) btnDoneSet.addEventListener("click", () => {
      stopTimers();
      if (!pSessionStart) pSessionStart = Date.now();
      const target = Number(item.value || 8);
      if (pRepHit < target) pCompletedReps += target;
      pElapsedSec += target * paceSec;
      pRepHit = 0;
      completeSet(prog, item, ex);
    });

    const btnSkip = document.getElementById("p-skip");
    if (btnSkip) btnSkip.addEventListener("click", () => { stopTimers(); pRepHit = 0; advanceNext(prog, true); });
    const btnAdd10 = document.getElementById("p-add10");
    if (btnAdd10) btnAdd10.addEventListener("click", () => { pTimeLeft += 10; renderPlayer(); });
    const btnSkipRest = document.getElementById("p-skip-rest");
    if (btnSkipRest) btnSkipRest.addEventListener("click", () => { stopTimers(); pPhase = "ready"; pTimeLeft = 0; renderPlayer(); });
  }

  function startBeatLoop() {
    if (pBeatTimer) { clearInterval(pBeatTimer); pBeatTimer = null; }
    pBeatTimer = setInterval(() => {
      if (pPhase !== "work" || pTimeLeft <= 0) {
        if (pBeatTimer) { clearInterval(pBeatTimer); pBeatTimer = null; }
        return;
      }
      pBeatCount++;
      playCountAudio(pBeatCount);
      const badge = document.querySelector("#player-stage .badge-org");
      if (badge && badge.textContent.startsWith("Nhịp đếm:")) {
        badge.textContent = `Nhịp đếm: ${pBeatCount}`;
      }
    }, Math.round(paceSec * 1000));
  }

  function startCountdown(onFinish, countBeats = false) {
    if (pTimer) clearInterval(pTimer);
    if (pBeatTimer) { clearInterval(pBeatTimer); pBeatTimer = null; }
    if (countBeats) startBeatLoop();
    pTimer = setInterval(() => {
      pTimeLeft--; pElapsedSec++;
      if (pTimeLeft <= 0) {
        stopTimersOnly();
        pBeatCount = 0;
        pFinishTimeout = setTimeout(() => onFinish(), countBeats ? 900 : 0);
      } else {
        renderPlayer();
      }
    }, 1000);
  }
  function completeSet(prog, item, ex) {
    pRepHit = 0;
    if (pSetIdx < item.sets) {
      pSetIdx++;
      if (item.rest > 0) {
        pPhase = "rest"; pTimeLeft = Number(item.rest);
        startCountdown(() => { pPhase = "ready"; renderPlayer(); });
      } else pPhase = "ready";
      renderPlayer();
    } else advanceNext(prog, false, Number(item.rest || 0));
  }
  function advanceNext(prog, skipRest, restSec = 0) {
    if (pStepIdx < prog.items.length - 1) {
      pStepIdx++; pSetIdx = 1; pRepHit = 0;
      if (!skipRest && restSec > 0) {
        pPhase = "rest"; pTimeLeft = restSec;
        startCountdown(() => { pPhase = "ready"; renderPlayer(); });
      } else { pPhase = "ready"; pTimeLeft = 0; }
      renderPlayer();
    } else {
      stopTimers(); pPhase = "done";
      renderPlayer();
    }
  }

  // Logs Tab
  function renderLogs() {
    document.getElementById("log-stat-count").textContent = logs.length;
    document.getElementById("log-stat-min").textContent = logs.reduce((s, l) => s + Number(l.durationMin || 0), 0) + " phút";
    document.getElementById("log-stat-streak").textContent = calcStreak() + " ngày";

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const iso = toLocalISO(d);
      const min = logs.filter(l => (l.date || "").slice(0,10) === iso).reduce((s, l) => s + Number(l.durationMin || 0), 0);
      days.push({ label: `${d.getDate()}/${d.getMonth()+1}`, min });
    }
    const maxMin = Math.max(20, ...days.map(d => d.min));
    const bars = days.map((d, i) => {
      const x = 42 + i * 64, h = Math.round((d.min / maxMin) * 110), y = 142 - h;
      return `<rect x="${x}" y="${y}" width="38" height="${Math.max(4, h)}" rx="8" fill="${d.min > 0 ? "url(#barG)" : "#e2e8f0"}"/>
        <text x="${x+19}" y="${y-7}" font-size="11" fill="#0f172a" font-weight="700" text-anchor="middle">${d.min > 0 ? d.min + "p" : ""}</text>
        <text x="${x+19}" y="164" font-size="11.5" fill="#64748b" font-weight="600" text-anchor="middle">${d.label}</text>`;
    }).join("");
    document.getElementById("log-chart").innerHTML = `
      <svg viewBox="0 0 500 180" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="barG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ec4899"/><stop offset="100%" stop-color="#a855f7"/></linearGradient></defs>
        <line x1="25" y1="143" x2="478" y2="143" stroke="#cbd5e1" stroke-width="1.5"/>
        ${bars}
      </svg>`;

    const list = document.getElementById("log-list");
    if (!logs.length) {
      list.innerHTML = `<div class="card empty-state">Chưa có buổi tập nào. Hoàn thành 1 chương trình trong <strong>Tập ngay</strong> hoặc bấm nút <strong>+</strong>.</div>`;
      return;
    }
    list.innerHTML = logs.map(l => {
      const dt = new Date(l.date);
      const ds = isNaN(dt) ? l.date : `${dt.toLocaleDateString("vi-VN")} ${dt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
      return `
        <div class="log-item">
          <div>
            <div style="font-weight:800;font-size:15.5px;margin-bottom:5px;">${escapeHtml(l.programName)}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="badge badge-part">${ds}</span>
              <span class="badge badge-org">${l.durationMin} phút</span>
              ${l.repsTotal ? `<span class="badge badge-calm">${l.repsTotal} lần lặp</span>` : ""}
              ${l.mood ? `<span class="badge badge-easy">${escapeHtml(l.mood)}</span>` : ""}
              ${l.promptLevel ? `<span class="badge badge-alert">${escapeHtml(l.promptLevel)}</span>` : ""}
            </div>
            ${l.note ? `<div style="font-size:13px;color:var(--text-muted);">Ghi chú: ${escapeHtml(l.note)}</div>` : ""}
          </div>
          <button class="btn btn-danger btn-sm" data-del-log="${l.id}">Xóa</button>
        </div>`;
    }).join("");
    list.querySelectorAll("[data-del-log]").forEach(b => b.addEventListener("click", () => {
      logs = logs.filter(x => x.id !== b.dataset.delLog);
      writeStore(STORE_LOGS, logs); renderLogs(); renderStats(); toast("Đã xóa dòng nhật ký.");
    }));
  }

  document.getElementById("btn-open-manual-log").addEventListener("click", () => {
    const today = toLocalISO(new Date());
    const opts = allPrograms().map(p => `<option value="${escapeAttr(p.name)}">${escapeHtml(p.name)}</option>`).join("");
    openModal(`
      <h3 style="margin:0 0 12px;font-weight:800;">Ghi nhật ký thủ công</h3>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div><label class="field-label">Chương trình</label><select id="m-prog" class="select">${opts}</select></div>
        <div class="grid-2">
          <div><label class="field-label">Ngày tập</label><input type="date" id="m-date" class="input" value="${today}"></div>
          <div><label class="field-label">Thời gian (phút)</label><input type="number" id="m-min" min="1" max="180" class="input" value="15"></div>
        </div>
        <div class="grid-2">
          <div><label class="field-label">Tổng lần lặp</label><input type="number" id="m-reps" min="0" class="input" value="40"></div>
          <div><label class="field-label">Mức độ hỗ trợ</label>
            <select id="m-prompt" class="select"><option>Tự lập</option><option>Nhắc bằng hình</option><option>Nhắc bằng lời</option><option>Hỗ trợ tay</option></select>
          </div>
        </div>
        <div><label class="field-label">Cảm xúc / Hợp tác</label>
          <select id="m-mood" class="select"><option>Rất vui &amp; hợp tác</option><option>Bình thường</option><option>Hơi mệt / cần nghỉ</option></select>
        </div>
        <div><label class="field-label">Ghi chú</label><textarea id="m-note" class="textarea" rows="2" placeholder="Ghi nhận sự tiến bộ..."></textarea></div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">
          <button class="btn btn-secondary" id="m-cancel">Hủy</button>
          <button class="btn btn-primary" id="m-save">Lưu nhật ký</button>
        </div>
      </div>
    `);
    document.getElementById("m-cancel").addEventListener("click", closeModal);
    document.getElementById("m-save").addEventListener("click", () => {
      const dStr = document.getElementById("m-date").value || today;
      logs.unshift({
        id: "log_" + Date.now(), date: dStr + "T12:00:00",
        programName: document.getElementById("m-prog").value,
        durationMin: Math.max(1, Number(document.getElementById("m-min").value) || 15),
        repsTotal: Math.max(0, Number(document.getElementById("m-reps").value) || 0),
        mood: document.getElementById("m-mood").value, promptLevel: document.getElementById("m-prompt").value,
        note: document.getElementById("m-note").value.trim()
      });
      writeStore(STORE_LOGS, logs); closeModal(); renderLogs(); renderStats(); toast("Đã ghi nhật ký!");
    });
  });

  // Export / Import (localStorage sync)
  document.getElementById("btn-export-json").addEventListener("click", () => {
    const payload = { version: APP_VERSION, customPrograms, logs, prefs: { activeProgramId, soundMode, themeMode } };
    downloadFile("TrainingApp_SaoLuu.json", JSON.stringify(payload, null, 2), "application/json");
    toast("Đã sao lưu JSON!");
  });
  document.getElementById("input-import-json").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object") throw new Error("invalid");
        let ok = true;
        if (Array.isArray(parsed.customPrograms)) {
          customPrograms = parsed.customPrograms;
          ok = writeStore(STORE_PROGS, customPrograms) && ok;
        }
        if (Array.isArray(parsed.logs)) {
          logs = parsed.logs;
          ok = writeStore(STORE_LOGS, logs) && ok;
        }
        if (parsed.prefs && typeof parsed.prefs === "object") {
          if (typeof parsed.prefs.activeProgramId === "string") activeProgramId = parsed.prefs.activeProgramId;
          if (["voice", "chime", "off"].includes(parsed.prefs.soundMode)) soundMode = parsed.prefs.soundMode;
          if (parsed.prefs.themeMode === "boy" || parsed.prefs.themeMode === "girl") applyTheme(parsed.prefs.themeMode, false);
          ok = savePrefs() && ok;
        }
        renderStats(); renderLogs(); renderPresets(); renderPlayer();
        toast(ok ? "Đã mở và lưu dữ liệu lên localStorage!" : "Không thể ghi vào localStorage.");
      } catch { toast("File JSON không hợp lệ."); }
      e.target.value = "";
    };
    reader.readAsText(file);
  });
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  // Info modal (moved from Thông Tin tab to '?' button in Giáo án)
  function openInfoModal(initialTab = "research") {
    openModal(`
      <h3 style="margin:0 0 12px;font-size:19px;font-weight:800;">Thông tin &amp; Nguyên tắc tập</h3>
      <div class="info-modal-tabs" role="tablist">
        <button type="button" class="info-mtab ${initialTab === "research" ? "active" : ""}" data-info-tab="research">Nghiên cứu</button>
        <button type="button" class="info-mtab ${initialTab === "principles" ? "active" : ""}" data-info-tab="principles">Nguyên tắc &amp; An toàn</button>
      </div>
      <div class="info-mpanel" id="info-panel-research" style="display:${initialTab === "research" ? "block" : "none"};">${INFO_RESEARCH_HTML}</div>
      <div class="info-mpanel" id="info-panel-principles" style="display:${initialTab === "principles" ? "block" : "none"};">${INFO_PRINCIPLES_HTML}</div>
    `);
    const modal = document.querySelector(".modal");
    if (modal) modal.classList.add("modal-wide");
    document.querySelectorAll("[data-info-tab]").forEach(btn => btn.addEventListener("click", () => {
      const t = btn.dataset.infoTab;
      document.querySelectorAll("[data-info-tab]").forEach(b => b.classList.toggle("active", b.dataset.infoTab === t));
      document.getElementById("info-panel-research").style.display = t === "research" ? "block" : "none";
      document.getElementById("info-panel-principles").style.display = t === "principles" ? "block" : "none";
    }));
  }
  const origCloseModal = closeModal;
  closeModal = function() {
    const modal = document.querySelector(".modal");
    if (modal) modal.classList.remove("modal-wide");
    origCloseModal();
  };
  document.getElementById("btn-open-info").addEventListener("click", () => openInfoModal("research"));

  // Schedule strip left/right arrow controls & auto-center current exercise
  function updateStripArrows() {
    const strip = document.getElementById("player-schedule-strip");
    const prevBtn = document.getElementById("strip-prev");
    const nextBtn = document.getElementById("strip-next");
    if (!strip || !prevBtn || !nextBtn) return;
    const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
    prevBtn.disabled = strip.scrollLeft <= 2;
    nextBtn.disabled = strip.scrollLeft >= maxScroll - 2 || maxScroll <= 2;
  }
  function scrollActivePillIntoView() {
    const strip = document.getElementById("player-schedule-strip");
    if (!strip) return;
    const cur = strip.querySelector(".vs-pill.current");
    if (cur) {
      const targetLeft = cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
      strip.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
    updateStripArrows();
    setTimeout(updateStripArrows, 320);
  }
  const stripElInit = document.getElementById("player-schedule-strip");
  if (stripElInit) stripElInit.addEventListener("scroll", updateStripArrows);
  document.getElementById("strip-prev").addEventListener("click", () => {
    const strip = document.getElementById("player-schedule-strip");
    if (strip) strip.scrollBy({ left: -Math.max(160, Math.round(strip.clientWidth * 0.65)), behavior: "smooth" });
  });
  document.getElementById("strip-next").addEventListener("click", () => {
    const strip = document.getElementById("player-schedule-strip");
    if (strip) strip.scrollBy({ left: Math.max(160, Math.round(strip.clientWidth * 0.65)), behavior: "smooth" });
  });
  window.addEventListener("resize", updateStripArrows);

  // Init
  renderPartChips();
  renderStats();
  renderExercises();

  function syncHeaderPadding() {
    const hdr = document.querySelector(".app-header");
    const main = document.querySelector("main.container");
    if (hdr && main) main.style.paddingTop = (hdr.offsetHeight + 16) + "px";
  }
  window.addEventListener("resize", syncHeaderPadding);
  window.addEventListener("load", syncHeaderPadding);
  switchTab("player");
  syncHeaderPadding();

  // Gender theme mode: "girl" (default pink-purple) | "boy" (deep blue & light blue)
  function applyTheme(mode, persist = true) {
    themeMode = mode === "boy" ? "boy" : "girl";
    document.body.classList.toggle("theme-boy", themeMode === "boy");
    document.querySelectorAll(".gender-btn").forEach(btn => {
      const isAct = btn.dataset.theme === themeMode;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
    if (persist) savePrefs();
    try { if (typeof renderExercises === "function") renderExercises(); } catch {}
    try { if (typeof renderPresets === "function") renderPresets(); } catch {}
    try { if (typeof renderPlayer === "function") renderPlayer(); } catch {}
  }
  document.querySelectorAll(".gender-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      applyTheme(btn.dataset.theme, true);
      toast(btn.dataset.theme === "boy" ? "Đã chuyển sang chế độ bé trai (Xanh dương)" : "Đã chuyển sang chế độ bé gái (Hồng – Tím)");
    });
  });
  applyTheme(themeMode, false);

})();
