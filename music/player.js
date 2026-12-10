(() => {
  const playlist = [
  {
    "title": "互いの最終手段（ラスト・リゾート）",
    "file": "last-resort.mp3"
  },
  {
    "title": "THE UNIVERSE",
    "file": "the-universe.mp3"
  },
  {
    "title": "Win Tough Fight! (Guitar Ver.)",
    "file": "win-tough-fight.mp3"
  },
  {
    "title": "静かなる戦術（タクティクス）",
    "file": "quiet-tactics.mp3"
  },
  {
    "title": "流星、夜を切り裂いて",
    "file": "shooting-star.mp3"
  }
].map(track => ({
    title: track.title,
    src: new URL(track.file, document.currentScript.src).href
  }));
  const sharedCount = playlist.length;
  function savedTrack(state) {
    return Number.isInteger(state.track) && state.track >= 0 && state.track < sharedCount ? state.track : 0;
  }
  let panel = document.querySelector(".music-player");
  if (!panel) {
    const host = document.createElement("div");
    host.style.cssText = "display:block;width:100%;margin:12px 0;";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = "/* Background music player */\n.music-player{display:flex;align-items:center;gap:.9rem;flex-wrap:wrap;margin:0 0 2rem;padding:1rem 1.2rem;border:1px solid #55698b;border-radius:14px;background:#111a2de8;box-shadow:0 8px 28px #02061755}\n.music-info{flex:1 1 210px;min-width:0}\n.music-info label{display:block;color:#b7c8f1;font-size:.78rem;letter-spacing:.08em;font-weight:750}\n.music-info select{width:100%;max-width:370px;margin-top:.35rem;color:var(--ink);background:#0a1221;border:1px solid #425577;border-radius:7px;padding:.5rem;font:inherit;text-overflow:ellipsis}\n.music-controls{display:flex;gap:.45rem;align-items:center}\n.music-player button,.music-add{background:#1e2b43;color:var(--ink);border:1px solid #52678d;border-radius:8px;padding:.45rem .7rem;font:inherit;font-weight:700;cursor:pointer}\n.music-player button:disabled{opacity:.4;cursor:default}\n#music-play{background:#c5d9ff;color:#101a2f;border-color:#c5d9ff;min-width:5rem}\n.music-volume{display:flex;align-items:center;gap:.5rem;font-size:.85rem;color:var(--muted)}\n.music-volume input{width:90px;accent-color:#c5d9ff}\n.music-add{font-size:.85rem}\n.music-player :focus-visible{outline:2px solid #b5d0ff;outline-offset:3px}\n.music-status{flex-basis:100%;margin:0;font-size:.83rem;color:#b7c2d6}\n@media(max-width:500px){.music-player{gap:.7rem;padding:.9rem}.music-info{flex-basis:100%}.music-volume{flex:1}.music-volume input{width:70px}}\n      :host { --ink:#f5f7fd; --muted:#b7c2d6; color:#f5f7fd; font:14px/1.4 system-ui,sans-serif; }\n      .music-player { margin:0; padding:.65rem .8rem; gap:.5rem .75rem; text-align:left; box-sizing:border-box; }\n      .music-info { flex:1 1 180px; }\n      .music-info select { max-width:100%; box-sizing:border-box; }\n      .music-status { font-size:.76rem; }\n      audio { display:none; }\n      @media(max-width:500px) { .music-info { flex-basis:100%; } .music-player { padding:.6rem; } }\n    ";
    const container = document.createElement("div");
    container.innerHTML = "<section class=\"music-player\" aria-label=\"背景音樂播放器\">\n  <div class=\"music-info\">\n    <label for=\"music-track\">背景音樂 · BGM</label>\n    <select id=\"music-track\"></select>\n  </div>\n  <div class=\"music-controls\">\n    <button type=\"button\" id=\"music-prev\" aria-label=\"上一首\" title=\"上一首\">⏮</button>\n    <button type=\"button\" id=\"music-play\" aria-label=\"播放背景音樂\">▶ 播放</button>\n    <button type=\"button\" id=\"music-next\" aria-label=\"下一首\" title=\"下一首\">⏭</button>\n  </div>\n  <label class=\"music-volume\" for=\"music-volume\">音量 <input id=\"music-volume\" type=\"range\" min=\"0\" max=\"1\" step=\"0.05\" value=\"0.35\"></label>\n  <input id=\"music-local\" type=\"file\" accept=\"audio/*,.mp3\" multiple hidden>\n  <button type=\"button\" class=\"music-add\" id=\"music-add\">加入歌曲 +</button>\n  <p class=\"music-status\" id=\"music-status\" role=\"status\">按下播放啟動背景音樂。可加入本機歌曲切換播放。</p>\n  <audio id=\"music-audio\" preload=\"none\"></audio>\n</section>";
    panel = container.firstElementChild;
    shadow.append(style, panel);
    const mount = document.querySelector("[data-bgm-mount]");
    const anchor = document.querySelector("header") || document.querySelector("h1");
    if (mount) mount.append(host);
    else if (anchor) anchor.after(host);
    else document.body.prepend(host);
    for (const event of ["keydown", "keyup", "keypress"]) {
      host.addEventListener(event, e => e.stopPropagation());
    }
  }
  const get = id => panel.querySelector("#" + id);
  const audio = get("music-audio");
  const select = get("music-track");
  const play = get("music-play");
  const previous = get("music-prev");
  const next = get("music-next");
  const volume = get("music-volume");
  const filePicker = get("music-local");
  const status = get("music-status");
  const sessionKey = "heartflow-bgm-session-v1";
  const volumeKey = "heartflow-bgm-volume-v1";
  let state = {};
  let savedVolume = 0.35;
  try {
    state = JSON.parse(sessionStorage.getItem(sessionKey) || "{}") || {};
    const value = localStorage.getItem(volumeKey);
    if (value !== null && Number.isFinite(Number(value))) savedVolume = Math.min(1, Math.max(0, Number(value)));
  } catch {}
  let current = savedTrack(state);
  let desiredPlaying = state.playing === true;
  let resumeTime = Number.isFinite(state.time) && state.time >= 0 ? state.time : 0;
  let pendingResume = false;
  let playVersion = 0;
  function saveState() {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify({
        playing: desiredPlaying && current < sharedCount,
        track: current < sharedCount ? current : 0,
        time: current < sharedCount ? (resumeTime || audio.currentTime || 0) : 0
      }));
    } catch {}
  }
  function refreshOptions() {
    select.replaceChildren();
    playlist.forEach((track, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = track.title;
      select.append(option);
    });
    select.value = String(current);
    previous.disabled = next.disabled = playlist.length < 2;
  }
  function updatePlayButton() {
    play.textContent = audio.paused ? "▶ 播放" : "Ⅱ 暫停";
    play.setAttribute("aria-label", audio.paused ? "播放背景音樂" : "暫停背景音樂");
  }
  async function start() {
    desiredPlaying = true;
    const version = ++playVersion;
    saveState();
    try {
      await audio.play();
      if (version !== playVersion) return;
      pendingResume = false;
      status.textContent = "正在播放 " + playlist[current].title;
    } catch (error) {
      if (version !== playVersion) return;
      if (error.name === "NotAllowedError") {
        pendingResume = true;
        status.textContent = "點一下播放或開始操作遊戲，即可接續背景音樂。";
      } else if (error.name !== "AbortError") {
        pendingResume = false;
        desiredPlaying = false;
        status.textContent = "目前無法播放，請重新選擇歌曲。";
      }
    }
    updatePlayButton();
    saveState();
  }
  function switchTrack(index, resume = desiredPlaying, time = 0) {
    ++playVersion;
    pendingResume = false;
    current = (index + playlist.length) % playlist.length;
    resumeTime = time;
    audio.src = playlist[current].src;
    select.value = String(current);
    status.textContent = "已選擇 " + playlist[current].title;
    desiredPlaying = resume;
    if (resume) start();
    else { updatePlayButton(); saveState(); }
  }
  audio.addEventListener("loadedmetadata", () => {
    if (resumeTime > 0) {
      try { audio.currentTime = Math.min(resumeTime, Math.max(0, audio.duration - 0.1)); } catch {}
      resumeTime = 0;
    }
    saveState();
  });
  refreshOptions();
  audio.volume = savedVolume;
  volume.value = String(savedVolume);
  switchTrack(current, desiredPlaying, resumeTime);
  select.addEventListener("change", () => switchTrack(Number(select.value)));
  play.addEventListener("click", () => {
    if (audio.paused) start();
    else {
      ++playVersion;
      desiredPlaying = pendingResume = false;
      audio.pause();
      status.textContent = "已暫停";
      saveState();
    }
  });
  previous.addEventListener("click", () => switchTrack(current - 1));
  next.addEventListener("click", () => switchTrack(current + 1));
  volume.addEventListener("input", () => {
    audio.volume = Number(volume.value);
    try { localStorage.setItem(volumeKey, String(audio.volume)); } catch {}
  });
  audio.addEventListener("play", updatePlayButton);
  audio.addEventListener("pause", updatePlayButton);
  audio.addEventListener("timeupdate", saveState);
  audio.addEventListener("ended", () => switchTrack(current + 1, true));
  audio.addEventListener("error", () => {
    desiredPlaying = pendingResume = false;
    status.textContent = "歌曲讀取失敗，請選擇其他歌曲。";
    updatePlayButton();
    saveState();
  });
  document.addEventListener("pointerdown", event => {
    if (pendingResume && !event.composedPath().includes(panel)) start();
  }, { capture: true });
  window.addEventListener("pagehide", () => {
    saveState();
    ++playVersion;
    audio.pause();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(sessionKey) || "{}") || {};
      const value = localStorage.getItem(volumeKey);
      if (value !== null && Number.isFinite(Number(value))) {
        audio.volume = Math.min(1, Math.max(0, Number(value)));
        volume.value = String(audio.volume);
      }
      switchTrack(savedTrack(saved), saved.playing === true, Number.isFinite(saved.time) ? Math.max(0, saved.time) : 0);
    } catch {}
  });
  get("music-add").addEventListener("click", () => filePicker.click());
  filePicker.addEventListener("change", () => {
    const files = Array.from(filePicker.files);
    const tracks = files.filter(file => file.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name));
    for (const file of tracks) playlist.push({
      title: file.name.replace(/\.[^.]+$/, ""),
      src: URL.createObjectURL(file)
    });
    refreshOptions();
    status.textContent = tracks.length ? "已加入 " + tracks.length + " 首本機歌曲，請選擇播放。" : "請選擇支援的音訊檔案。";
    filePicker.value = "";
  });
})();