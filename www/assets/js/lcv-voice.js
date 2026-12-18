/* lcv-voice.js - Assistant vocal par enregistrements audio.
 *
 * Principe : chaque page a un petit parcours de phrases (assets/audio/voice-manifest.json). Chaque phrase est un fichier son enregistre
 * par un humain (assets/audio/<langue>/<identifiant>.mp3). L'assistant lit ces fichiers l'un apres l'autre, affiche le texte en
 * sous-titre et entoure l'element de la page dont il parle.
 *
 * Choix au premier lancement : "Utiliser normalement" ou "Avec l'assistant vocal". Modifiable a tout moment : menu lateral, rubrique
 * "Assistant vocal" (activer / desactiver, langue, vitesse, voix de secours, revoir le choix de depart).
 *
 * Regles de securite :
 *  - le microphone n'est JAMAIS utilise ; aucune donnee personnelle n'est lue (uniquement des phrases fixes enregistrees) ;
 *  - l'assistant n'execute aucune action (paiement, retrait, envoi) : il explique, la personne touche elle-meme les boutons ;
 *  - si un fichier son manque, la voix du telephone lit le texte (reglable) ; sinon seul le sous-titre s'affiche.
 * Aucune dependance, aucune icone externe, aucun emoji. */
(function () {
  'use strict';
  if (window.__lcvVoice) { return; }
  window.__lcvVoice = true;

  var KEY = 'lcv_voice_v1';
  var BASE = 'assets/audio/';
  var MANIFEST_URL = BASE + 'voice-manifest.json';
  var EXCLUDE = /^(index|chess|game|err|test|no-connection|logout|onboarding)$/;

  /* ------------------------------------------------------------ etat */
  var DEFAULTS = { seen: false, mode: 'off', lang: 'fr', rate: 1, fallback: true };
  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    var o = {}; for (var k in DEFAULTS) { o[k] = (s[k] === undefined) ? DEFAULTS[k] : s[k]; }
    if (!(o.rate >= 0.6 && o.rate <= 1.6)) { o.rate = 1; }
    return o;
  }
  var st = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* stockage indisponible */ } }

  function pageId() {
    var m = location.pathname.match(/([^\/]+?)(?:\.html?)?$/);
    var p = m ? m[1] : '';
    if (!p) { p = 'home'; }
    return p;
  }
  var PAGE = pageId();

  /* ------------------------------------------------------------ manifeste */
  var manifest = null;
  function loadManifest() {
    if (manifest) { return Promise.resolve(manifest); }
    return fetch(MANIFEST_URL).then(function (r) { if (!r.ok) { throw new Error('manifest ' + r.status); } return r.json(); })
      .then(function (j) { manifest = j; return j; })
      .catch(function () { manifest = null; return null; });
  }
  function langPack() { return manifest && manifest.languages && manifest.languages[st.lang] || null; }
  function clip(id) { var p = langPack(); return p && p.clips && p.clips[id] || null; }
  function pageClips() {
    var p = langPack(); if (!p) { return []; }
    var ids = (p.pages && (p.pages[PAGE] || p.pages._default)) || [];
    return ids.filter(function (id) { return !!clip(id); });
  }
  function enabledLangs() {
    var out = []; if (!manifest || !manifest.languages) { return out; }
    for (var k in manifest.languages) { if (manifest.languages[k].enabled !== false) { out.push({ code: k, label: manifest.languages[k].label || k }); } }
    return out;
  }

  /* ------------------------------------------------------------ icones (SVG en ligne) */
  var I = {
    speaker: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5l11 7L4 19z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6 6h12v12H6z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ------------------------------------------------------------ styles */
  var CSS = '' +
    '.lcvvo-fab{position:fixed;left:14px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:2147482000;width:54px;height:54px;border-radius:50%;border:0;display:none;align-items:center;justify-content:center;' +
    'background:linear-gradient(135deg,#0a4fb4,#1e7bff);color:#fff;box-shadow:0 8px 22px rgba(10,79,180,.4);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.lcvvo-fab.on{display:flex}' +
    '.lcvvo-fab:focus-visible,.lcvvo-b:focus-visible,.lcvvo-ch:focus-visible{outline:3px solid rgba(255,193,7,.9);outline-offset:3px}' +
    '.lcvvo-fab.pulse{animation:lcvvoPulse 1.6s ease-out infinite}' +
    '@keyframes lcvvoPulse{0%{box-shadow:0 0 0 0 rgba(30,123,255,.55)}100%{box-shadow:0 0 0 22px rgba(30,123,255,0)}}' +
    '.lcvvo-bar{position:fixed;left:10px;right:10px;bottom:calc(158px + env(safe-area-inset-bottom,0px));z-index:2147482100;max-width:520px;margin:0 auto;background:#0b1b2b;color:#fff;border-radius:18px;padding:12px 14px 10px;' +
    'box-shadow:0 16px 40px rgba(0,0,0,.35);display:none}' +
    '.lcvvo-bar.on{display:block}' +
    '.lcvvo-sub{margin:0 0 10px;font-size:15px;line-height:1.45;min-height:44px}' +
    '.lcvvo-ctl{display:flex;align-items:center;gap:8px}' +
    '.lcvvo-b{width:44px;height:44px;border-radius:12px;border:0;background:rgba(255,255,255,.14);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.lcvvo-b.main{background:#1e7bff;width:52px}' +
    '.lcvvo-sp{flex:1;font-size:12px;opacity:.7;text-align:center}' +
    '.lcvvo-hl{outline:4px solid #ffc107 !important;outline-offset:4px;border-radius:8px;animation:lcvvoHl 1.2s ease-in-out infinite}' +
    '@keyframes lcvvoHl{50%{outline-color:rgba(255,193,7,.35)}}' +
    '.lcvvo-ov{position:fixed;inset:0;z-index:2147483200;background:rgba(0,12,28,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);display:flex;align-items:flex-end;justify-content:center;padding:14px}' +
    '@media(min-width:560px){.lcvvo-ov{align-items:center}}' +
    '.lcvvo-sheet{width:100%;max-width:440px;max-height:92vh;overflow:auto;background:#fff;color:#14202b;border-radius:22px;padding:22px 20px 18px;box-shadow:0 20px 60px rgba(0,0,0,.3);outline:none}' +
    '.lcvvo-sheet h2{margin:0 0 6px;font-size:20px;font-weight:800;line-height:1.25}' +
    '.lcvvo-sheet p{margin:0 0 14px;font-size:15px;line-height:1.5;color:rgba(20,32,43,.75)}' +
    '.lcvvo-ch{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:2px solid rgba(0,49,83,.15);background:#fff;color:inherit;border-radius:16px;padding:16px;margin:0 0 10px;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.lcvvo-ch strong{display:block;font-size:17px}' +
    '.lcvvo-ch small{display:block;margin-top:3px;font-size:13.5px;opacity:.72;line-height:1.35}' +
    '.lcvvo-ch .ic{flex:none;width:46px;height:46px;border-radius:14px;background:rgba(10,79,180,.1);color:#0a4fb4;display:flex;align-items:center;justify-content:center}' +
    '.lcvvo-ch.vo{border-color:#1e7bff;background:rgba(30,123,255,.07)}' +
    '.lcvvo-listen{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;background:#003153;color:#fff;font:inherit;font-weight:700;padding:11px 18px;margin:0 0 14px;cursor:pointer}' +
    '.lcvvo-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 0;border-top:1px solid rgba(0,49,83,.1)}' +
    '.lcvvo-row label{font-size:15px;font-weight:600}' +
    '.lcvvo-row small{display:block;font-weight:400;opacity:.65;font-size:12.5px;margin-top:2px}' +
    '.lcvvo-row select{font:inherit;padding:9px 10px;border-radius:10px;border:1px solid rgba(0,49,83,.25);background:#fff;color:inherit;max-width:55%}' +
    '.lcvvo-sw{position:relative;width:54px;height:32px;flex:none}' +
    '.lcvvo-sw input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}' +
    '.lcvvo-sw i{pointer-events:none;position:absolute;inset:0;border-radius:999px;background:rgba(0,49,83,.25);transition:background .15s}' +
    '.lcvvo-sw i:after{content:"";position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.3);transition:transform .15s}' +
    '.lcvvo-sw input:checked+i{background:#1e7bff}.lcvvo-sw input:checked+i:after{transform:translateX(22px)}' +
    '.lcvvo-sw input:focus-visible+i{outline:3px solid rgba(255,193,7,.9);outline-offset:2px}' +
    '.lcvvo-end{display:flex;gap:10px;margin-top:10px}' +
    '.lcvvo-end button{flex:1;min-height:46px;border:0;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;background:rgba(0,49,83,.09);color:#003153}' +
    '.lcvvo-end button.pri{background:#003153;color:#fff}' +
    'body.dark .lcvvo-sheet{background:#16212b;color:#eef3f8}body.dark .lcvvo-sheet p{color:rgba(238,243,248,.75)}' +
    'body.dark .lcvvo-ch{background:#1b2a37;border-color:rgba(255,255,255,.16)}body.dark .lcvvo-ch .ic{background:rgba(45,123,255,.2);color:#8db8ff}' +
    'body.dark .lcvvo-row{border-color:rgba(255,255,255,.12)}body.dark .lcvvo-row select{background:#1b2a37;border-color:rgba(255,255,255,.2)}' +
    'body.dark .lcvvo-end button{background:rgba(255,255,255,.1);color:#eef3f8}body.dark .lcvvo-end button.pri{background:#2d7bff;color:#fff}' +
    '@media(prefers-reduced-motion:reduce){.lcvvo-fab.pulse,.lcvvo-hl{animation:none}}';
  function ensureStyle() {
    if (document.getElementById('lcvvoStyle')) { return; }
    var s = document.createElement('style'); s.id = 'lcvvoStyle'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s);
  }

  /* ------------------------------------------------------------ lecture */
  var audio = null, queue = [], qi = 0, token = 0, speakingFallback = false;
  var hlEl = null, fab = null, bar = null, subEl = null, mainBtn = null;

  function say(text) { if (subEl) { subEl.textContent = text || ''; } }
  function setMainIcon(isPlaying) {
    if (!mainBtn) { return; }
    mainBtn.innerHTML = isPlaying ? I.pause : I.play;
    mainBtn.setAttribute('aria-label', isPlaying ? 'Mettre en pause' : 'Lire');
  }
  function unhighlight() { if (hlEl) { hlEl.classList.remove('lcvvo-hl'); hlEl = null; } }
  function highlight(sel) {
    unhighlight();
    if (!sel) { return; }
    var el = null;
    try { el = document.querySelector(sel); } catch (e) { el = null; }
    if (!el) { return; }
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) { return; }
    hlEl = el; el.classList.add('lcvvo-hl');
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ancien navigateur */ }
  }
  /* ---- iOS / Safari : la lecture n'est autorisee que dans un geste de la personne. Au premier toucher, on "debloque" un element audio
     partage et la synthese vocale ; ils restent utilisables ensuite, meme apres un chargement reseau ou une erreur de fichier. ---- */
  var SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  var shared = null, unlocked = false, frVoice = null;
  function getShared() {
    if (!shared) {
      shared = new Audio(); shared.preload = 'auto';
      shared.setAttribute('playsinline', ''); shared.setAttribute('webkit-playsinline', '');
    }
    return shared;
  }
  function pickVoice() {
    try {
      var vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      var want = bcp47().toLowerCase(), base = want.split('-')[0], best = null;
      for (var i = 0; i < vs.length; i++) {
        var l = String(vs[i].lang || '').toLowerCase().replace('_', '-');
        if (l === want) { best = vs[i]; break; }
        if (!best && l.indexOf(base) === 0) { best = vs[i]; }
      }
      frVoice = best || frVoice;
    } catch (e) { /* ignore */ }
    return frVoice;
  }
  function unlock() {
    if (unlocked) { return; }
    unlocked = true;
    try { var a = getShared(); a.src = SILENT; var p = a.play(); if (p && p.then) { p.then(function () { try { a.pause(); } catch (e) { /* ignore */ } }).catch(function (e) { if (e && e.name === 'NotAllowedError') { unlocked = false; /* refuse : sera retente au prochain toucher */ } }); } } catch (e) { unlocked = false; }
    try {
      if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
        var u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = bcp47();
        window.speechSynthesis.speak(u); pickVoice();
      }
    } catch (e) { /* ignore */ }
  }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { unlock(); }, { capture: true, passive: true }); });
  try { if (window.speechSynthesis) { window.speechSynthesis.onvoiceschanged = pickVoice; pickVoice(); } } catch (e) { /* ignore */ }

  function cancelSpeech() { try { if (window.speechSynthesis) { window.speechSynthesis.cancel(); } } catch (e) { /* ignore */ } speakingFallback = false; }
  function killAudio() { if (audio) { audio.onended = audio.onerror = null; try { audio.pause(); } catch (e) { /* ignore */ } audio = null; } cancelSpeech(); }
  var speakTimer = 0;

  function bcp47() { var p = langPack(); return (p && p.bcp47) || 'fr-FR'; }
  function speak(text, done) {
    var delay = Math.min(7000, 1500 + String(text || '').length * 55);
    if (st.fallback && window.speechSynthesis && window.SpeechSynthesisUtterance && text) {
      try {
        var u = new SpeechSynthesisUtterance(text); u.lang = bcp47(); u.rate = st.rate;
        var finished = false; var fin = function () { if (!finished) { finished = true; speakingFallback = false; done(); } };
        var started = false;
        u.onstart = function () { started = true; };
        u.onend = fin; u.onerror = fin; speakingFallback = true;
        var v = pickVoice(); if (v) { u.voice = v; }
        var syn = window.speechSynthesis;
        clearTimeout(speakTimer);
        if (syn.speaking || syn.pending) { syn.cancel(); speakTimer = setTimeout(function () { try { syn.speak(u); } catch (e) { /* ignore */ } }, 80); }
        else { syn.speak(u); }
        try { syn.resume(); } catch (e) { /* ignore */ }
        // Certains telephones n'ont aucune voix installee : sans demarrage en 2,5 s, on bascule sur le sous-titre seul
        setTimeout(function () { if (!started && !finished) { try { window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } speakingFallback = false; setTimeout(fin, delay); } }, 2500);
        setTimeout(fin, 60000);
        return;
      } catch (e) { /* on tombe sur le sous-titre seul */ }
    }
    setTimeout(done, delay); // pas de voix : le sous-titre reste le temps de la lecture
  }

  function playClip(c, my, done) {
    var a = getShared(); audio = a;
    var ended = false;
    function fin() { if (ended) { return; } ended = true; if (my === token) { done(); } }
    a.onended = fin;
    a.onerror = function () { if (my !== token) { return; } audio = null; speak(c.text, fin); };
    a.src = BASE + c.file; a.playbackRate = st.rate;
    try { a.load(); } catch (e) { /* ignore */ }
    var p = a.play();
    if (p && p.catch) {
      p.catch(function (e) {
        if (my !== token) { return; }
        if (e && e.name === 'NotAllowedError') { // lecture automatique refusee : on attend un toucher
          audio = null; setMainIcon(false); if (fab) { fab.classList.add('pulse'); }
        } else { audio = null; speak(c.text, fin); }
      });
    }
  }

  function step() {
    var my = ++token;
    if (qi >= queue.length) { stopAll(); return; }
    var c = clip(queue[qi]); if (!c) { qi++; step(); return; }
    showBar(true); say(c.text); highlight(c.target); setMainIcon(true);
    if (fab) { fab.classList.remove('pulse'); }
    playClip(c, my, function () { unhighlight(); qi++; step(); });
  }
  function whenReady(fn) { if (manifest) { fn(); } else { loadManifest().then(fn); } }
  function startGuide(onlyFirst) {
    unlock();
    whenReady(function () {
      var ids = pageClips();
      if (!ids.length) { showBar(true); say('Aucun guide enregistré pour cette page pour le moment.'); setMainIcon(false); return; }
      killAudio(); queue = onlyFirst ? ids.slice(0, 1) : ids; qi = 0; step();
    });
  }
  function pauseGuide() { token++; killAudio(); setMainIcon(false); }
  function resumeGuide() { if (!queue.length) { startGuide(false); } else { step(); } }
  function stopAll() { token++; killAudio(); unhighlight(); queue = []; qi = 0; showBar(false); if (fab) { fab.classList.remove('pulse'); } }
  function go(delta) { token++; killAudio(); unhighlight(); qi = Math.max(0, Math.min(queue.length, qi + delta)); step(); }
  function toggleMain() {
    if (!queue.length) { startGuide(false); return; }
    if (audio && !audio.paused) { pauseGuide(); }
    else if (speakingFallback) { pauseGuide(); }
    else { resumeGuide(); }
  }

  /* ------------------------------------------------------------ interface : bouton, barre */
  function showBar(on) { if (bar) { bar.classList.toggle('on', !!on); } }
  function mkBtn(cls, html, label, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b;
  }
  function buildPlayer() {
    if (fab) { return; }
    ensureStyle();
    fab = mkBtn('lcvvo-fab', I.speaker, 'Assistant vocal : écouter le guide de cette page', function () {
      if (bar.classList.contains('on')) { stopAll(); } else { startGuide(false); }
    });
    fab.setAttribute('aria-pressed', 'false');
    bar = document.createElement('div'); bar.className = 'lcvvo-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Assistant vocal');
    subEl = document.createElement('p'); subEl.className = 'lcvvo-sub'; subEl.setAttribute('aria-live', 'polite');
    var ctl = document.createElement('div'); ctl.className = 'lcvvo-ctl';
    mainBtn = mkBtn('lcvvo-b main', I.pause, 'Mettre en pause', toggleMain);
    var sp = document.createElement('span'); sp.className = 'lcvvo-sp'; sp.textContent = 'Assistant vocal';
    ctl.appendChild(mkBtn('lcvvo-b', I.prev, 'Phrase précédente', function () { go(-1); }));
    ctl.appendChild(mainBtn);
    ctl.appendChild(mkBtn('lcvvo-b', I.next, 'Phrase suivante', function () { go(1); }));
    ctl.appendChild(sp);
    ctl.appendChild(mkBtn('lcvvo-b', I.gear, 'Réglages de l\'assistant vocal', function () { openSettings(); }));
    ctl.appendChild(mkBtn('lcvvo-b', I.stop, 'Arrêter', stopAll));
    bar.appendChild(subEl); bar.appendChild(ctl);
    document.body.appendChild(fab); document.body.appendChild(bar);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && bar.classList.contains('on')) { stopAll(); } });
  }
  function applyMode() {
    if (st.mode === 'on') { buildPlayer(); fab.classList.add('on'); }
    else { stopAll(); if (fab) { fab.classList.remove('on'); } }
    var lab = document.getElementById('lcvVoiceState'); if (lab) { lab.textContent = st.mode === 'on' ? 'Activé' : 'Désactivé'; }
    var lab2 = document.getElementById('lcvVoiceState2'); if (lab2) { lab2.textContent = st.mode === 'on' ? 'Activé' : 'Désactivé'; }
  }

  /* ------------------------------------------------------------ feuilles : choix de depart et reglages */
  var sheetEl = null, prevFocus = null;
  function closeSheet() {
    if (!sheetEl) { return; }
    document.removeEventListener('keydown', sheetKey, true);
    if (sheetEl.parentNode) { sheetEl.parentNode.removeChild(sheetEl); }
    sheetEl = null; killAudio();
    try { if (prevFocus && prevFocus.focus) { prevFocus.focus(); } } catch (e) { /* ignore */ }
  }
  function sheetKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab' || !sheetEl) { return; }
    var f = sheetEl.querySelectorAll('button,select,input'); if (!f.length) { return; }
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  function openSheet(build) {
    closeSheet(); ensureStyle(); prevFocus = document.activeElement;
    var ov = document.createElement('div'); ov.className = 'lcvvo-ov';
    var sh = document.createElement('div'); sh.className = 'lcvvo-sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
    ov.appendChild(sh); build(sh); document.body.appendChild(ov); sheetEl = ov;
    document.addEventListener('keydown', sheetKey, true);
    var first = sh.querySelector('button,select,input'); (first || sh).focus();
    return sh;
  }
  // Lit une phrase isolee (hors parcours de page), ex. l'invitation du choix de depart
  function playOnce(id, force) {
    if (force) { unlock(); }
    whenReady(function () {
      var c = clip(id); if (!c) { return; }
      if (queue.length) { if (!force) { return; } stopAll(); } // ne jamais couper un guide en cours sans demande explicite
      killAudio(); var my = ++token;
      playClip(c, my, function () { /* fin */ });
    });
  }

  function chooseStart() {
    loadManifest().then(function () {
      openSheet(function (sh) {
        sh.setAttribute('aria-labelledby', 'lcvvoT');
        sh.innerHTML = '<h2 id="lcvvoT">Comment voulez-vous utiliser Le Coin Ventes ?</h2>' +
          '<p>Vous pourrez changer ce choix plus tard dans le menu, rubrique Assistant vocal.</p>' +
          '<button type="button" class="lcvvo-listen" data-a="listen">' + I.speaker + ' Écouter cette question</button>' +
          '<button type="button" class="lcvvo-ch vo" data-a="voice"><span class="ic">' + I.speaker + '</span><span><strong>Avec l\'assistant vocal</strong><small>Une voix m\'explique chaque page et me montre où toucher.</small></span></button>' +
          '<button type="button" class="lcvvo-ch" data-a="normal"><span class="ic">' + I.play + '</span><span><strong>Utiliser normalement</strong><small>Sans voix. L\'assistant reste disponible dans le menu.</small></span></button>';
        sh.addEventListener('click', function (e) {
          var b = e.target.closest('[data-a]'); if (!b) { return; }
          var a = b.getAttribute('data-a');
          if (a === 'listen') { playOnce('choice.intro', true); return; }
          st.seen = true; st.mode = (a === 'voice') ? 'on' : 'off'; save(); closeSheet(); applyMode();
          if (a === 'voice') { setTimeout(function () { playOnce('choice.voice_on'); }, 250); }
        });
        // tentative de lecture automatique (souvent refusee tant que la personne n'a rien touche : le bouton "Écouter" prend le relais)
        setTimeout(function () { playOnce('choice.intro'); }, 400);
      });
    });
  }

  function openSettings() {
    loadManifest().then(function () {
      var langs = enabledLangs();
      openSheet(function (sh) {
        sh.setAttribute('aria-labelledby', 'lcvvoT');
        var opts = langs.length ? langs.map(function (l) { return '<option value="' + l.code + '"' + (l.code === st.lang ? ' selected' : '') + '>' + l.label + '</option>'; }).join('') : '<option value="fr">Français</option>';
        sh.innerHTML = '<h2 id="lcvvoT">Assistant vocal</h2>' +
          '<p>Une voix enregistrée vous explique chaque page. Elle n\'écoute pas et ne fait aucune action à votre place.</p>' +
          '<div class="lcvvo-row"><label for="lcvvoOn">Activer l\'assistant vocal<small>Affiche le bouton haut-parleur sur chaque page.</small></label><span class="lcvvo-sw"><input type="checkbox" id="lcvvoOn"' + (st.mode === 'on' ? ' checked' : '') + '><i></i></span></div>' +
          '<div class="lcvvo-row"><label for="lcvvoLang">Langue</label><select id="lcvvoLang">' + opts + '</select></div>' +
          '<div class="lcvvo-row"><label for="lcvvoRate">Vitesse de la voix</label><select id="lcvvoRate"><option value="0.85">Lente</option><option value="1">Normale</option><option value="1.2">Rapide</option></select></div>' +
          '<div class="lcvvo-row"><label for="lcvvoFb">Voix du téléphone si un enregistrement manque<small>Sinon seul le texte s\'affiche.</small></label><span class="lcvvo-sw"><input type="checkbox" id="lcvvoFb"' + (st.fallback ? ' checked' : '') + '><i></i></span></div>' +
          '<div class="lcvvo-end"><button type="button" data-a="test">Écouter un exemple</button><button type="button" data-a="redo">Revoir le choix de départ</button></div>' +
          '<div class="lcvvo-end"><button type="button" class="pri" data-a="ok">Terminé</button></div>';
        var rate = sh.querySelector('#lcvvoRate'); rate.value = String(st.rate); if (rate.value !== String(st.rate)) { rate.value = '1'; }
        sh.querySelector('#lcvvoOn').addEventListener('change', function (e) { st.mode = e.target.checked ? 'on' : 'off'; st.seen = true; save(); applyMode(); });
        sh.querySelector('#lcvvoLang').addEventListener('change', function (e) { st.lang = e.target.value; save(); stopAll(); });
        rate.addEventListener('change', function (e) { st.rate = parseFloat(e.target.value) || 1; save(); });
        sh.querySelector('#lcvvoFb').addEventListener('change', function (e) { st.fallback = !!e.target.checked; save(); });
        sh.addEventListener('click', function (e) {
          var b = e.target.closest('button[data-a]'); if (!b) { return; }
          var a = b.getAttribute('data-a');
          if (a === 'ok') { closeSheet(); }
          else if (a === 'test') { playOnce('settings.test', true); }
          else if (a === 'redo') { st.seen = false; save(); closeSheet(); chooseStart(); }
        });
      });
    });
  }
  window.lcvVoice = { open: openSettings, state: function () { return JSON.parse(JSON.stringify(st)); } };

  /* ------------------------------------------------------------ entree de menu (rubrique Assistant vocal) */
  function addSidebarItem() {
    if (document.getElementById('lcvVoiceItem')) { return true; }
    var links = document.querySelectorAll('a.pages');
    if (!links.length) { return false; }
    var out = document.querySelector('a.pages[href^="logout"]');
    var li = (out || links[links.length - 1]).closest('li');
    if (!li || !li.parentNode) { return false; }
    var item = document.createElement('li'); item.id = 'lcvVoiceItem';
    var a = document.createElement('a'); a.href = '#'; a.className = 'pages';
    a.innerHTML = '<span class="sidebar-icon icon lcv-sbi">' + I.speaker + '</span><h3>Assistant vocal</h3>' +
      '<span id="lcvVoiceState" style="margin-left:auto;font-size:12px;font-weight:700;opacity:.7">' + (st.mode === 'on' ? 'Activé' : 'Désactivé') + '</span>';
    a.addEventListener('click', function (e) { e.preventDefault(); openSettings(); });
    item.appendChild(a); li.parentNode.insertBefore(item, out ? li : li.nextSibling);
    return true;
  }

  function lcvPanelAnchor(nav) { var it = nav.querySelectorAll('.mobile-nav-item'); for (var k = 0; k < it.length; k++) { var h = it[k].getAttribute('href') || '', t = it[k].textContent || ''; if (/^logout/i.test(h) || /d[ée]connexion|se d[ée]connecter/i.test(t)) { return it[k]; } } return null; }
  function addPanelItem() {
    if (document.getElementById('lcvVoicePanelItem')) { return true; }
    var panel = document.getElementById('mobilePanel');
    if (!panel) { return true; }
    var nav = panel.querySelector('.mobile-nav'); if (!nav) { return false; }
    var a = null, items = nav.querySelectorAll('.mobile-nav-item');
    for (var i = 0; i < items.length; i++) { var sp = items[i].querySelector('span'); if (sp && sp.textContent.trim() === 'Assistant vocal') { a = items[i]; break; } }
    if (!a) { a = document.createElement('a'); var anc = lcvPanelAnchor(nav); if (anc) { nav.insertBefore(a, anc); } else { nav.appendChild(a); } }
    a.href = '#'; a.id = 'lcvVoicePanelItem'; a.className = 'mobile-nav-item';
    a.innerHTML = '<i class="lcv-mn-ico">' + I.speaker + '</i><span>Assistant vocal</span><small class="lcv-mn-state" id="lcvVoiceState2">' + (st.mode === 'on' ? 'Activé' : 'Désactivé') + '</small>';
    a.onclick = function (e) {
      e.preventDefault(); unlock();
      panel.classList.remove('active');
      var ov = document.getElementById('mobileOverlay'); if (ov) { ov.classList.remove('active'); }
      document.body.style.overflow = '';
      openSettings();
    };
    return true;
  }

  /* ------------------------------------------------------------ demarrage */
  function init() {
    if (EXCLUDE.test(PAGE)) { return; }
    applyMode();
    loadManifest();
    var tries = 0; (function loop() { var a = addSidebarItem(), b = addPanelItem(); if (!(a && b) && tries++ < 16) { setTimeout(loop, 400); } })();
    if (!st.seen) { setTimeout(chooseStart, 700); return; }
    if (st.mode === 'on') {
      var k = 'lcv_voice_auto_' + PAGE;
      var done = false; try { done = sessionStorage.getItem(k) === '1'; sessionStorage.setItem(k, '1'); } catch (e) { /* ignore */ }
      if (!done) {
        setTimeout(function () {
          if (unlocked) { startGuide(true); }
          else if (fab) { fab.classList.add('pulse'); } /* iOS : un toucher est necessaire sur chaque page avant la voix */
        }, 900);
      }
    }
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
