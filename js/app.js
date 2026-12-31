/* ==========================================================================
   PULSECAST — Main Application State Store, Themes, Live ESPN & Sim Loop
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  const STORAGE_KEY = 'pulsecast_prefs_v1';

  function loadPrefs() {
    const defaults = FC.getDefaultPrefs();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const merged = Object.assign({}, defaults, parsed, {
        playerColumns: Object.assign({}, defaults.playerColumns, parsed.playerColumns || {}),
        teamMetrics: Object.assign({}, defaults.teamMetrics, parsed.teamMetrics || {}),
      });
      // Ensure newly added college sports are included for returning users
      if (Array.isArray(merged.activeSports)) {
        ['NCAAF', 'NCAAM'].forEach((cs) => {
          if (!merged.activeSports.includes(cs)) merged.activeSports.push(cs);
        });
      }
      return merged;
    } catch (e) {
      return defaults;
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {
      // Ignore storage quota / private mode issues
    }
  }

  const simGamesCache = FC.createInitialState();

  const state = {
    dataSource: 'sim', // 'sim' | 'live'
    games: simGamesCache,
    liveGamesCache: [],
    liveLoading: false,
    liveError: null,
    lastSyncedAt: null,

    prefs: loadPrefs(),
    activeGameId: 'nfl-buf-kc',
    sportFilter: 'ALL',
    view: 'cast', // 'cast' | 'multicast' | 'players' | 'teams'
    running: true,
    speed: 1, // 0.5, 1, 2, 4
    animNonce: 1,
    replayPlayId: null,
    lastScoreGameId: null,
    lastScoreSide: null,

    // View sub-filters
    castPlayerFilter: 'all',
    pbpFilter: 'all',
    playerSearch: '',
    playerSort: { key: 'fpts', dir: 'desc' },
    boardSport: 'NFL',
    boardWatchedOnly: false,
    teamsFollowedOnly: false,

    // Overlays & Player Visual State
    themeMenuOpen: false,
    stagePlayerMapId: null,
    visFilter: 'all',
    visSelectedEventId: null,
    spotlightPlayerId: null,
    customizeOpen: false,
    customizeTab: 'players',
    customPlayerSport: 'ALL',
    customColSport: 'NFL',
    customSearch: '',
  };

  let loopTimer = null;
  let livePollTimer = null;
  let bgCounter = 0;

  function applyTheme(themeId) {
    const valid = FC.THEMES[themeId] ? themeId : 'broadcast';
    state.prefs.theme = valid;
    document.documentElement.setAttribute('data-theme', valid);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', FC.THEMES[valid].metaColor);

    const lbl = document.getElementById('activeThemeLabel');
    if (lbl) lbl.textContent = FC.THEMES[valid].short;

    document.querySelectorAll('#themeDropdown .theme-option').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setTheme === valid);
    });
  }

  function syncThemeDropdown() {
    const dd = document.getElementById('themeDropdown');
    const btn = document.getElementById('themeMenuBtn');
    if (dd) dd.classList.toggle('hidden', !state.themeMenuOpen);
    if (btn) btn.setAttribute('aria-expanded', state.themeMenuOpen ? 'true' : 'false');
  }

  function recalcAllFantasyPoints() {
    state.games.forEach((g) => {
      g.players.forEach((p) => {
        p.stats.fpts = FC.calcFantasyPoints(p, state.prefs.scoringFormat);
      });
    });
  }

  function syncControlBar() {
    const isLive = state.dataSource === 'live';
    const pill = document.getElementById('liveStatusPill');
    const lbl = document.getElementById('liveStatusLabel');
    const ppText = document.getElementById('playPauseText');
    const ppIcon = document.getElementById('playPauseIcon');
    const scoringVal = document.getElementById('scoringValue');
    const simBtns = document.getElementById('simActionButtons');
    const liveBtns = document.getElementById('liveActionButtons');
    const speedSel = document.getElementById('speedSelector');
    const refreshTxt = document.getElementById('refreshLiveText');

    if (simBtns) simBtns.classList.toggle('hidden', isLive);
    if (speedSel) speedSel.classList.toggle('hidden', isLive);
    if (liveBtns) liveBtns.classList.toggle('hidden', !isLive);
    if (refreshTxt) refreshTxt.textContent = state.liveLoading ? 'Syncing...' : 'Sync ESPN';

    if (pill) pill.classList.toggle('paused', !isLive && !state.running);
    if (lbl) {
      if (isLive) lbl.textContent = state.liveLoading ? 'SYNCING ESPN' : 'ESPN LIVE API';
      else lbl.textContent = state.running ? 'LIVE STREAM' : 'PAUSED';
    }
    if (ppText) ppText.textContent = state.running ? 'Pause' : 'Resume';
    if (ppIcon) {
      ppIcon.innerHTML = state.running
        ? '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
        : '<polygon points="6 4 20 12 6 20 6 4"/>';
    }
    if (scoringVal) {
      scoringVal.textContent = FC.SCORING_FORMATS[state.prefs.scoringFormat]?.label || state.prefs.scoringFormat;
    }

    document.querySelectorAll('#dataSourceSwitch .source-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.source === state.dataSource);
    });
    document.querySelectorAll('#viewModeTabs .view-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.view);
    });
    document.querySelectorAll('#speedSelector .speed-btn').forEach((btn) => {
      btn.classList.toggle('active', parseFloat(btn.dataset.speed) === state.speed);
    });
  }

  function renderAll(preserveSearchFocus, skipModal) {
    let activeInputId = null;
    let selStart = 0;
    if (preserveSearchFocus && document.activeElement && document.activeElement.tagName === 'INPUT') {
      activeInputId = document.activeElement.id;
      selStart = document.activeElement.selectionStart || 0;
    }

    syncControlBar();
    syncThemeDropdown();
    FC.renderHeader(state);
    FC.renderWorkspace(state);
    FC.renderSpotlight(state);
    if (!skipModal) {
      FC.renderCustomizeModal(state);
    }

    if (activeInputId) {
      const el = document.getElementById(activeInputId);
      if (el) {
        el.focus();
        try { el.setSelectionRange(selStart, selStart); } catch (e) {}
      }
    }
  }

  // ==================== LIVE ESPN SYNC LOGIC ====================
  async function hydrateLiveGame(game) {
    if (!game || !game.isLiveApi) return;
    try {
      await FC.fetchLiveGameSummary(game, state.prefs.scoringFormat);
      state.animNonce += 1;
      renderAll(true, state.customizeOpen);
    } catch (err) {
      // Keep scoreboard data if summary endpoint fails
    }
  }

  async function syncLiveEspn(showToastOnDone) {
    state.liveLoading = true;
    state.liveError = null;
    renderAll(true, state.customizeOpen);

    try {
      const fetched = await FC.fetchLiveScoreboards();
      if (!fetched.length) {
        state.liveError = 'No games returned by ESPN right now.';
        state.liveLoading = false;
        renderAll(true, state.customizeOpen);
        return;
      }

      state.liveGamesCache = fetched;
      if (state.dataSource === 'live') {
        state.games = fetched;
        const stillExists = fetched.find((g) => g.id === state.activeGameId);
        const chosen = stillExists || fetched[0];
        state.activeGameId = chosen.id;
        state.replayPlayId = null;
        state.lastSyncedAt = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
        state.liveLoading = false;
        renderAll(true, state.customizeOpen);

        // Hydrate full boxscore, team stats, win prob & play-by-play for the active real game
        await hydrateLiveGame(chosen);
        if (showToastOnDone) {
          FC.showToast('ESPN Live Feed Synced', `Loaded ${fetched.length} real matchups across NFL, NBA, MLB & NHL`, null);
        }
      }
    } catch (err) {
      state.liveError = err && err.message ? err.message : 'Network error';
      state.liveLoading = false;
      renderAll(true, state.customizeOpen);
    }
  }

  function setDataSource(mode) {
    if (mode !== 'sim' && mode !== 'live') return;
    state.dataSource = mode;
    state.replayPlayId = null;

    if (livePollTimer) {
      clearInterval(livePollTimer);
      livePollTimer = null;
    }

    if (mode === 'live') {
      if (state.liveGamesCache.length) {
        state.games = state.liveGamesCache;
        state.activeGameId = state.games[0].id;
      }
      syncLiveEspn(true);
      // Respectful 20-second polling interval for ESPN public API
      livePollTimer = setInterval(() => {
        if (state.dataSource === 'live') syncLiveEspn(false);
      }, 20000);
    } else {
      state.games = simGamesCache;
      if (!state.games.some((g) => g.id === state.activeGameId)) {
        state.activeGameId = state.games[0].id;
      }
      state.animNonce += 1;
      renderAll();
    }
  }

  // ==================== SIMULATION LOOP ====================
  function triggerPlayOnGame(game, forceBigPlay) {
    if (state.dataSource === 'live') return null;
    const prevAway = game.away.score;
    const prevHome = game.home.score;
    const play = FC.simulatePlay(game, state.prefs.scoringFormat, forceBigPlay);

    if (game.away.score !== prevAway) {
      state.lastScoreGameId = game.id;
      state.lastScoreSide = 'away';
    } else if (game.home.score !== prevHome) {
      state.lastScoreGameId = game.id;
      state.lastScoreSide = 'home';
    }

    if (game.id === state.activeGameId) {
      state.replayPlayId = null;
      state.animNonce += 1;
    }

    if (state.prefs.alertsEnabled && play.fptsAwarded && play.fptsAwarded.length) {
      const watchedHit = play.fptsAwarded.find((a) => state.prefs.watchedPlayerIds.includes(a.playerId) && Math.abs(a.delta) >= 1.5);
      if (watchedHit) {
        FC.showToast(
          `★ ${watchedHit.name} (${game.sport})`,
          play.headline + ' — ' + play.description,
          watchedHit.delta,
          () => {
            state.activeGameId = game.id;
            state.view = 'cast';
            state.replayPlayId = play.id;
            state.animNonce += 1;
            renderAll();
          }
        );

        if (state.prefs.autoSwitchBigPlay && play.isScore && state.view === 'cast' && game.id !== state.activeGameId) {
          state.activeGameId = game.id;
          state.replayPlayId = null;
          state.animNonce += 1;
        }
      }
    }

    return play;
  }

  function tickSimulation() {
    if (state.dataSource !== 'sim' || !state.running) return;
    const activeGames = state.games.filter((g) => state.prefs.activeSports.includes(g.sport));
    if (!activeGames.length) return;

    if (state.view === 'multicast') {
      const g1 = activeGames[bgCounter % activeGames.length];
      const g2 = activeGames[(bgCounter + 1) % activeGames.length];
      triggerPlayOnGame(g1, false);
      if (g2 && g2.id !== g1.id) triggerPlayOnGame(g2, false);
      state.animNonce += 1;
      bgCounter += 1;
    } else {
      const focused = state.games.find((g) => g.id === state.activeGameId) || activeGames[0];
      triggerPlayOnGame(focused, false);

      const others = activeGames.filter((g) => g.id !== focused.id);
      if (others.length) {
        const bgGame = others[bgCounter % others.length];
        triggerPlayOnGame(bgGame, false);
        bgCounter += 1;
      }
    }

    renderAll(true, state.customizeOpen);
  }

  function restartLoop() {
    if (loopTimer) clearInterval(loopTimer);
    const intervalMs = Math.max(950, Math.round(3800 / state.speed));
    loopTimer = setInterval(tickSimulation, intervalMs);
  }

  // ==================== EVENT DELEGATION ====================
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const target = e.target;

      // 0. Theme Menu toggle & selection
      if (target.closest('#themeMenuBtn')) {
        e.stopPropagation();
        state.themeMenuOpen = !state.themeMenuOpen;
        syncThemeDropdown();
        return;
      }
      const setThemeBtn = target.closest('[data-set-theme]');
      if (setThemeBtn) {
        const th = setThemeBtn.dataset.setTheme;
        applyTheme(th);
        state.themeMenuOpen = false;
        savePrefs(state.prefs);
        syncThemeDropdown();
        if (state.customizeOpen) FC.renderCustomizeModal(state);
        return;
      }
      if (state.themeMenuOpen && !target.closest('#themeMenuWrap')) {
        state.themeMenuOpen = false;
        syncThemeDropdown();
      }

      // 0b. Data Source Switch (Demo Sim vs Live ESPN)
      const srcBtn = target.closest('[data-source], [data-set-source]');
      if (srcBtn) {
        const mode = srcBtn.dataset.source || srcBtn.dataset.setSource;
        setDataSource(mode);
        return;
      }
      if (target.closest('#refreshLiveBtn, [data-refresh-live]')) {
        syncLiveEspn(true);
        return;
      }

      // 0c. Arena Style, Scoreboard Style, Animation Motion, Player Visual Filters
      const setArena = target.closest('[data-set-arena-style]');
      if (setArena) {
        state.prefs.arenaStyle = setArena.dataset.setArenaStyle;
        savePrefs(state.prefs);
        renderAll(true, false);
        return;
      }
      const setSb = target.closest('[data-set-sb-style]');
      if (setSb) {
        state.prefs.scoreboardStyle = setSb.dataset.setSbStyle;
        savePrefs(state.prefs);
        renderAll(true, false);
        return;
      }
      const setAnim = target.closest('[data-set-anim]');
      if (setAnim) {
        state.prefs.animIntensity = setAnim.dataset.setAnim;
        savePrefs(state.prefs);
        renderAll(true, false);
        return;
      }
      if (target.closest('[data-clear-stage-player]')) {
        state.stagePlayerMapId = null;
        state.visSelectedEventId = null;
        renderAll();
        return;
      }
      const visFilterBtn = target.closest('[data-vis-filter]');
      if (visFilterBtn) {
        state.visFilter = visFilterBtn.dataset.visFilter;
        state.visSelectedEventId = null;
        renderAll();
        return;
      }
      const visNode = target.closest('[data-select-vis-event]');
      if (visNode) {
        const evId = visNode.dataset.selectVisEvent;
        state.visSelectedEventId = state.visSelectedEventId === evId ? null : evId;
        renderAll();
        return;
      }

      // 1. Toggle Watch Player
      const watchPlayerBtn = target.closest('[data-toggle-watch-player]');
      if (watchPlayerBtn) {
        e.stopPropagation();
        const pid = watchPlayerBtn.dataset.toggleWatchPlayer;
        const idx = state.prefs.watchedPlayerIds.indexOf(pid);
        if (idx >= 0) state.prefs.watchedPlayerIds.splice(idx, 1);
        else state.prefs.watchedPlayerIds.push(pid);
        savePrefs(state.prefs);
        renderAll(true, false);
        return;
      }

      // 2. Toggle Watch Team
      const watchTeamBtn = target.closest('[data-toggle-watch-team]');
      if (watchTeamBtn) {
        e.stopPropagation();
        const abbr = watchTeamBtn.dataset.toggleWatchTeam;
        const idx = state.prefs.watchedTeamAbbrs.indexOf(abbr);
        if (idx >= 0) state.prefs.watchedTeamAbbrs.splice(idx, 1);
        else state.prefs.watchedTeamAbbrs.push(abbr);
        savePrefs(state.prefs);
        renderAll(true, false);
        return;
      }

      // 3. Focus Cast from Multi-Cast / Teams / Spotlight
      const focusCastBtn = target.closest('[data-focus-cast]');
      if (focusCastBtn) {
        state.activeGameId = focusCastBtn.dataset.focusCast;
        state.view = 'cast';
        state.spotlightPlayerId = null;
        state.replayPlayId = focusCastBtn.dataset.replayPlay || null;
        state.animNonce += 1;
        renderAll();
        const gm = state.games.find((g) => g.id === state.activeGameId);
        if (gm && gm.isLiveApi && !gm.summaryLoaded) hydrateLiveGame(gm);
        return;
      }

      // 4. Select game from top ticker
      const selectGameBtn = target.closest('[data-select-game]');
      if (selectGameBtn) {
        state.activeGameId = selectGameBtn.dataset.selectGame;
        state.stagePlayerMapId = null;
        state.visFilter = 'all';
        state.visSelectedEventId = null;
        state.replayPlayId = null;
        state.animNonce += 1;
        if (state.view !== 'cast' && state.view !== 'multicast') state.view = 'cast';
        renderAll();
        const gm = state.games.find((g) => g.id === state.activeGameId);
        if (gm && gm.isLiveApi) hydrateLiveGame(gm);
        return;
      }

      // 5. Sport filter pills (ALL, PRO, COLLEGE, or individual sport)
      const sportPill = target.closest('[data-sport-filter]');
      if (sportPill) {
        state.sportFilter = sportPill.dataset.sportFilter;
        const matching = state.games.filter((g) => {
          if (!state.prefs.activeSports.includes(g.sport)) return false;
          if (state.sportFilter === 'PRO') return FC.SPORTS[g.sport]?.level === 'PRO';
          if (state.sportFilter === 'COLLEGE') return FC.SPORTS[g.sport]?.level === 'COLLEGE';
          return state.sportFilter === 'ALL' || g.sport === state.sportFilter;
        });
        if (matching.length && !matching.some((g) => g.id === state.activeGameId)) {
          state.activeGameId = matching[0].id;
          state.stagePlayerMapId = null;
          state.replayPlayId = null;
          state.animNonce += 1;
          if (matching[0].isLiveApi && !matching[0].summaryLoaded) hydrateLiveGame(matching[0]);
        }
        renderAll();
        return;
      }

      // 6. View tabs
      const viewTab = target.closest('#viewModeTabs .view-tab');
      if (viewTab) {
        state.view = viewTab.dataset.view;
        renderAll();
        return;
      }

      // 7. Speed selector
      const speedBtn = target.closest('#speedSelector .speed-btn');
      if (speedBtn) {
        state.speed = parseFloat(speedBtn.dataset.speed) || 1;
        restartLoop();
        syncControlBar();
        return;
      }

      // 8. Play / Pause / Next / Big Play / Replay
      if (target.closest('#playPauseBtn')) {
        state.running = !state.running;
        syncControlBar();
        return;
      }
      if (target.closest('#nextPlayBtn')) {
        const g = state.games.find((gm) => gm.id === state.activeGameId) || state.games[0];
        triggerPlayOnGame(g, false);
        renderAll();
        return;
      }
      if (target.closest('#bigPlayBtn')) {
        const g = state.games.find((gm) => gm.id === state.activeGameId) || state.games[0];
        triggerPlayOnGame(g, true);
        renderAll();
        return;
      }
      if (target.closest('#replayAnimBtn')) {
        state.animNonce += 1;
        renderAll();
        return;
      }

      // 9. Replay specific play from Play-by-Play feed
      const replayItem = target.closest('[data-replay-play]');
      if (replayItem) {
        state.replayPlayId = replayItem.dataset.replayPlay;
        state.animNonce += 1;
        renderAll();
        return;
      }

      // 10. Open Player Spotlight Drawer
      const openPlayerEl = target.closest('[data-open-player]');
      if (openPlayerEl) {
        state.spotlightPlayerId = openPlayerEl.dataset.openPlayer;
        state.visFilter = 'all';
        state.visSelectedEventId = null;
        FC.renderSpotlight(state);
        return;
      }
      if (target.closest('#closeSpotlightBtn') || target.id === 'spotlightBackdrop') {
        state.spotlightPlayerId = null;
        FC.renderSpotlight(state);
        return;
      }

      // 11. Open / Close Customization Modal
      const openCust = target.closest('#openCustomizeBtn, [data-open-customize], #scoringPill');
      if (openCust) {
        state.customizeOpen = true;
        if (openCust.id === 'scoringPill') state.customizeTab = 'scoring';
        else if (openCust.dataset.openCustomize) state.customizeTab = openCust.dataset.openCustomize;
        FC.renderCustomizeModal(state);
        return;
      }
      if (target.closest('#closeCustomizeBtn, #doneCustomizeBtn') || target.id === 'customizeBackdrop') {
        state.customizeOpen = false;
        FC.renderCustomizeModal(state);
        return;
      }

      // 12. Customization Modal actions
      const customTab = target.closest('[data-custom-tab]');
      if (customTab) {
        state.customizeTab = customTab.dataset.customTab;
        FC.renderCustomizeModal(state);
        return;
      }
      const customPSp = target.closest('[data-custom-player-sport]');
      if (customPSp) {
        state.customPlayerSport = customPSp.dataset.customPlayerSport;
        FC.renderCustomizeModal(state);
        return;
      }
      const customCSp = target.closest('[data-custom-col-sport]');
      if (customCSp) {
        state.customColSport = customCSp.dataset.customColSport;
        FC.renderCustomizeModal(state);
        return;
      }
      const toggleSportBtn = target.closest('[data-toggle-active-sport]');
      if (toggleSportBtn) {
        const sp = toggleSportBtn.dataset.toggleActiveSport;
        const arr = state.prefs.activeSports;
        const idx = arr.indexOf(sp);
        if (idx >= 0 && arr.length > 1) arr.splice(idx, 1);
        else if (idx < 0) arr.push(sp);
        savePrefs(state.prefs);
        renderAll();
        return;
      }
      const togglePcol = target.closest('[data-toggle-pcol]');
      if (togglePcol) {
        const [sp, key] = togglePcol.dataset.togglePcol.split(':');
        const arr = state.prefs.playerColumns[sp] || [];
        const idx = arr.indexOf(key);
        if (idx >= 0 && arr.length > 1) arr.splice(idx, 1);
        else if (idx < 0) arr.push(key);
        state.prefs.playerColumns[sp] = arr;
        savePrefs(state.prefs);
        renderAll();
        return;
      }
      const toggleTcol = target.closest('[data-toggle-tcol]');
      if (toggleTcol) {
        const [sp, key] = toggleTcol.dataset.toggleTcol.split(':');
        const arr = state.prefs.teamMetrics[sp] || [];
        const idx = arr.indexOf(key);
        if (idx >= 0 && arr.length > 1) arr.splice(idx, 1);
        else if (idx < 0) arr.push(key);
        state.prefs.teamMetrics[sp] = arr;
        savePrefs(state.prefs);
        renderAll();
        return;
      }
      const setScoring = target.closest('[data-set-scoring]');
      if (setScoring) {
        state.prefs.scoringFormat = setScoring.dataset.setScoring;
        recalcAllFantasyPoints();
        savePrefs(state.prefs);
        renderAll();
        return;
      }
      const togglePref = target.closest('[data-toggle-pref]');
      if (togglePref) {
        const k = togglePref.dataset.togglePref;
        state.prefs[k] = !state.prefs[k];
        savePrefs(state.prefs);
        FC.renderCustomizeModal(state);
        return;
      }
      if (target.closest('#resetPrefsBtn')) {
        state.prefs = FC.getDefaultPrefs();
        applyTheme(state.prefs.theme);
        recalcAllFantasyPoints();
        savePrefs(state.prefs);
        renderAll();
        return;
      }

      // 13. Table filters & sorting
      const castPF = target.closest('[data-cast-player-filter]');
      if (castPF) {
        state.castPlayerFilter = castPF.dataset.castPlayerFilter;
        renderAll();
        return;
      }
      const pbpF = target.closest('[data-pbp-filter]');
      if (pbpF) {
        state.pbpFilter = pbpF.dataset.pbpFilter;
        renderAll();
        return;
      }
      const sortCol = target.closest('[data-sort-col]');
      if (sortCol) {
        const key = sortCol.dataset.sortCol;
        if (state.playerSort.key === key) {
          state.playerSort.dir = state.playerSort.dir === 'desc' ? 'asc' : 'desc';
        } else {
          state.playerSort = { key, dir: 'desc' };
        }
        renderAll();
        return;
      }
      const boardSp = target.closest('[data-board-sport]');
      if (boardSp) {
        state.boardSport = boardSp.dataset.boardSport;
        state.playerSort = { key: 'fpts', dir: 'desc' };
        renderAll();
        return;
      }
      if (target.closest('[data-toggle-board-watched]')) {
        state.boardWatchedOnly = !state.boardWatchedOnly;
        renderAll();
        return;
      }
      const teamsF = target.closest('[data-teams-filter]');
      if (teamsF) {
        state.teamsFollowedOnly = teamsF.dataset.teamsFilter === 'followed';
        renderAll();
        return;
      }
    });

    // Select dropdowns (Stage Player Map selector)
    document.addEventListener('change', (e) => {
      if (e.target.id === 'stagePlayerSelect') {
        state.stagePlayerMapId = e.target.value || null;
        state.visFilter = 'all';
        state.visSelectedEventId = null;
        renderAll();
      }
    });

    // Search inputs
    document.addEventListener('input', (e) => {
      if (e.target.id === 'castPlayerSearchInput' || e.target.id === 'boardPlayerSearchInput') {
        state.playerSearch = e.target.value;
        renderAll(true);
      } else if (e.target.id === 'customPlayerSearch') {
        state.customSearch = e.target.value;
        FC.renderCustomizeModal(state);
        const inp = document.getElementById('customPlayerSearch');
        if (inp) {
          inp.focus();
          const len = inp.value.length;
          try { inp.setSelectionRange(len, len); } catch (err) {}
        }
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Escape') {
        state.themeMenuOpen = false;
        state.spotlightPlayerId = null;
        state.customizeOpen = false;
        syncThemeDropdown();
        FC.renderSpotlight(state);
        FC.renderCustomizeModal(state);
      } else if (e.code === 'Space' && state.dataSource === 'sim') {
        e.preventDefault();
        state.running = !state.running;
        syncControlBar();
      } else if ((e.key === 'n' || e.key === 'N') && state.dataSource === 'sim') {
        const g = state.games.find((gm) => gm.id === state.activeGameId) || state.games[0];
        triggerPlayOnGame(g, false);
        renderAll();
      } else if ((e.key === 'b' || e.key === 'B') && state.dataSource === 'sim') {
        const g = state.games.find((gm) => gm.id === state.activeGameId) || state.games[0];
        triggerPlayOnGame(g, true);
        renderAll();
      }
    });
  }

  // Boot
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(state.prefs.theme || 'broadcast');
    recalcAllFantasyPoints();
    bindEvents();
    renderAll();
    restartLoop();
  });
})(window.FantasyCast);
