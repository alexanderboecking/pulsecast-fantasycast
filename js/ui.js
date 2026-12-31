/* ==========================================================================
   PULSECAST — Interactive Views, Customization Studio & Player Spotlight UI
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#38bdf8').replace('#', '');
    const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function starIcon(filled) {
    return filled
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  }

  function getPlayerSummaryLine(p) {
    const s = p.stats;
    const base = FC.getBaseSport(p.sport);
    if (base === 'football') {
      if (p.pos === 'QB') return `${s.passYds} PASS • ${s.passTd} TD • ${s.rushYds} RUSH`;
      if (p.pos === 'RB') return `${s.rushYds} RUSH • ${s.rec} REC ${s.recYds} YD • ${s.td} TD`;
      return `${s.rec}/${s.tgt} REC • ${s.recYds} YDS • ${s.yac || 0} YAC`;
    }
    if (base === 'basketball') return `${s.pts} PTS • ${s.reb} REB • ${s.ast} AST • ${s.tpm} 3PM`;
    if (base === 'baseball') {
      if (p.pos === 'P') return `${s.so} K • ${s.bb} BB • ${s.er || 0} ER`;
      return `${s.hits}-${s.ab} • ${s.hr} HR • ${s.rbi} RBI`;
    }
    if (base === 'hockey') {
      if (p.pos === 'G') return `${s.saves} SAVES`;
      return `${s.goals} G • ${s.assists} A • ${s.sog} SOG`;
    }
    return '';
  }

  function getTeamColor(state, abbr) {
    for (const g of state.games) {
      if (g.away.abbr === abbr) return g.away.color;
      if (g.home.abbr === abbr) return g.home.color;
    }
    return '#38bdf8';
  }

  function findPlayerAndGame(state, playerId) {
    for (const g of state.games) {
      const p = g.players.find((pl) => pl.id === playerId);
      if (p) return { player: p, game: g };
    }
    return null;
  }

  // ==================== TOP TICKER & SPORT FILTERS ====================
  FC.renderHeader = function (state) {
    const pillsEl = document.getElementById('sportFilterPills');
    const stripEl = document.getElementById('scorebugStrip');
    const badgeEl = document.getElementById('watchedCountBadge');

    if (badgeEl) {
      badgeEl.textContent = state.prefs.watchedPlayerIds.length + state.prefs.watchedTeamAbbrs.length;
    }

    const activeSports = state.prefs.activeSports;
    const sportBtns = [
      { id: 'ALL', label: 'ALL', icon: '⚡' },
      { id: 'PRO', label: 'PRO', icon: '🏆' },
      { id: 'COLLEGE', label: 'COLLEGE', icon: '🎓' },
    ].concat(activeSports.filter((sp) => FC.SPORTS[sp]).map((sp) => ({ id: sp, label: sp, icon: FC.SPORTS[sp].icon })));

    pillsEl.innerHTML = sportBtns.map((b) => `
      <button class="sport-pill ${state.sportFilter === b.id ? 'active' : ''}" data-sport-filter="${b.id}">
        <span>${b.icon}</span><span>${b.label}</span>
      </button>
    `).join('');

    const visibleGames = state.games.filter((g) => {
      if (!activeSports.includes(g.sport)) return false;
      if (state.sportFilter === 'PRO') return FC.SPORTS[g.sport]?.level === 'PRO';
      if (state.sportFilter === 'COLLEGE') return FC.SPORTS[g.sport]?.level === 'COLLEGE';
      if (state.sportFilter !== 'ALL' && g.sport !== state.sportFilter) return false;
      return true;
    });

    stripEl.innerHTML = visibleGames.map((g) => {
      const isActive = g.id === state.activeGameId;
      const rz = FC.isNflRedZone(g);
      const watchedHere = g.players.filter((p) => state.prefs.watchedPlayerIds.includes(p.id)).length;
      const awayPoss = g.possession === 'away';
      const homePoss = g.possession === 'home';

      return `
        <button class="scorebug-card ${isActive ? 'active' : ''} ${rz ? 'red-zone' : ''}" data-select-game="${g.id}">
          ${watchedHere > 0 ? `<span class="scorebug-watch-pip" title="${watchedHere} watched player(s) in this game">★</span>` : ''}
          <div class="scorebug-top">
            <span class="scorebug-sport-tag">${g.sport}</span>
            ${rz ? `<span class="scorebug-rz">RED ZONE</span>` : `<span class="tabular">${esc(FC.formatClock(g))}</span>`}
          </div>
          <div class="scorebug-rows">
            <div class="scorebug-team-row">
              <span class="scorebug-team-id">
                <span class="team-dot" style="background:${g.away.color}"></span>
                <span>${esc(g.away.abbr)}</span>
                ${awayPoss ? `<span class="poss-dot" title="Possession"></span>` : ''}
              </span>
              <span class="scorebug-score tabular">${g.away.score}</span>
            </div>
            <div class="scorebug-team-row">
              <span class="scorebug-team-id">
                <span class="team-dot" style="background:${g.home.color}"></span>
                <span>${esc(g.home.abbr)}</span>
                ${homePoss ? `<span class="poss-dot" title="Possession"></span>` : ''}
              </span>
              <span class="scorebug-score tabular">${g.home.score}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  };

  // ==================== HERO LIVE CAST VIEW ====================
  function renderPlayerTableHtml(state, players, sport, options) {
    const opts = options || {};
    const schema = FC.PLAYER_STAT_SCHEMAS[sport] || [];
    const enabledKeys = state.prefs.playerColumns[sport] || schema.filter((c) => c.defaultOn).map((c) => c.key);
    const cols = schema.filter((c) => enabledKeys.includes(c.key));
    const now = Date.now();

    const sortKey = state.playerSort.key;
    const sortDir = state.playerSort.dir;
    const sorted = [...players].sort((a, b) => {
      const av = a.stats[sortKey] || 0;
      const bv = b.stats[sortKey] || 0;
      return sortDir === 'desc' ? bv - av : av - bv;
    });

    const rowsHtml = sorted.length
      ? sorted.map((p) => {
          const isWatched = state.prefs.watchedPlayerIds.includes(p.id);
          const isHot = now - (p.lastPlayAt || 0) < 2800;
          const color = getTeamColor(state, p.teamAbbr);
          const showDelta = isHot && p.lastDelta !== 0;

          const cells = cols.map((c) => {
            const val = p.stats[c.key] || 0;
            const formatted = c.fmt(val);
            if (c.key === 'fpts') {
              return `
                <td class="fpts-cell tabular">
                  ${formatted}
                  ${showDelta ? `<span class="fpts-delta ${p.lastDelta < 0 ? 'neg' : ''}">${p.lastDelta > 0 ? '+' : ''}${p.lastDelta.toFixed(1)}</span>` : ''}
                </td>
              `;
            }
            return `<td class="tabular">${formatted}</td>`;
          }).join('');

          return `
            <tr class="${isWatched ? 'row-watched' : ''} ${isHot ? 'row-flash' : ''}" data-open-player="${p.id}">
              <td>
                <div class="player-cell">
                  <button class="star-btn ${isWatched ? 'starred' : ''}" data-toggle-watch-player="${p.id}" title="${isWatched ? 'Remove from Watchlist' : 'Add to Watchlist'}">
                    ${starIcon(isWatched)}
                  </button>
                  <span class="player-avatar-chip" style="background:${color}">#${esc(p.num)}</span>
                  <div class="player-info-stack">
                    <span class="player-name">
                      ${esc(p.name)}
                      ${isHot ? `<span class="live-onfield-tag">ACTIVE</span>` : ''}
                    </span>
                    <span class="player-meta">${esc(p.teamAbbr)} • ${esc(p.pos)} • ${esc(p.sport)}</span>
                  </div>
                </div>
              </td>
              ${cells}
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="${cols.length + 1}" class="empty-state">No players match your current filters.</td></tr>`;

    return `
      <div class="stat-table-scroll" style="${opts.tall ? 'max-height:640px;' : ''}">
        <table class="stat-table">
          <thead>
            <tr>
              <th>Player</th>
              ${cols.map((c) => `
                <th data-sort-col="${c.key}" title="Sort by ${esc(c.label)}">
                  ${esc(c.short)} ${sortKey === c.key ? (sortDir === 'desc' ? '▾' : '▴') : ''}
                </th>
              `).join('')}
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderTeamComparisonHtml(state, game) {
    const schema = FC.TEAM_STAT_SCHEMAS[game.sport] || [];
    const enabled = state.prefs.teamMetrics[game.sport] || schema.filter((m) => m.defaultOn).map((m) => m.key);
    const metrics = schema.filter((m) => enabled.includes(m.key));

    const bars = metrics.map((m) => {
      const aVal = game.away.stats[m.key] || 0;
      const hVal = game.home.stats[m.key] || 0;
      const max = Math.max(aVal, hVal, 1);
      const aPct = Math.round((aVal / max) * 100);
      const hPct = Math.round((hVal / max) * 100);

      return `
        <div class="team-comp-row">
          <div class="team-comp-labels">
            <span class="team-comp-val tabular" style="color:#fff">${esc(m.fmt(aVal))}</span>
            <span class="team-comp-metric">${esc(m.label)}</span>
            <span class="team-comp-val home tabular" style="color:#fff">${esc(m.fmt(hVal))}</span>
          </div>
          <div class="team-comp-bars">
            <div class="bar-track away">
              <div class="bar-fill" style="width:${aPct}%; background:${game.away.color}"></div>
            </div>
            <div class="bar-track home">
              <div class="bar-fill" style="width:${hPct}%; background:${game.home.color}"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const awayProb = 100 - game.winProbHome;
    return `
      <div class="team-stats-body">
        ${bars || `<div class="empty-state">Enable team metrics in Customize Studio.</div>`}
        <div class="win-prob-box">
          <div class="win-prob-header">
            <span style="color:${game.away.color === '#0E2240' ? '#93c5fd' : '#e2e8f0'}">${esc(game.away.abbr)} ${awayProb}%</span>
            <span style="color:var(--text-muted); font-size:10px; letter-spacing:0.08em;">LIVE WIN PROBABILITY</span>
            <span style="color:${game.home.color === '#0E2240' ? '#93c5fd' : '#e2e8f0'}">${esc(game.home.abbr)} ${game.winProbHome}%</span>
          </div>
          ${FC.renderWinProbChart(game)}
        </div>
      </div>
    `;
  }

  function renderWatchlistPanelHtml(state) {
    const watched = [];
    let totalFpts = 0;
    const now = Date.now();

    state.prefs.watchedPlayerIds.forEach((pid) => {
      const found = findPlayerAndGame(state, pid);
      if (found && state.prefs.activeSports.includes(found.game.sport)) {
        watched.push(found);
        totalFpts += found.player.stats.fpts;
      }
    });

    watched.sort((a, b) => b.player.stats.fpts - a.player.stats.fpts);

    return `
      <section class="panel">
        <div class="panel-header">
          <div class="panel-title">
            <span>★ My FantasyCast</span>
            <span class="panel-subtitle">${watched.length} Watched</span>
          </div>
          <button class="seg-btn active" data-open-customize="players">+ Edit Lineup</button>
        </div>

        <div class="watch-total-bar">
          <div>
            <div style="font-size:10px; font-weight:700; letter-spacing:0.09em; color:var(--text-secondary);">LIVE WATCHLIST TOTAL</div>
            <div style="font-size:11px; color:var(--text-muted);">Across ${state.prefs.activeSports.join(' • ')}</div>
          </div>
          <div class="watch-total-val tabular">${totalFpts.toFixed(1)} <span style="font-size:12px; color:var(--accent-brand);">FPTS</span></div>
        </div>

        <div class="watchlist-cards">
          ${watched.length ? watched.map(({ player, game }) => {
            const color = getTeamColor(state, player.teamAbbr);
            const isHot = now - (player.lastPlayAt || 0) < 2800;
            const inActiveGame = game.id === state.activeGameId;
            return `
              <div class="watch-player-row ${isHot ? 'hot-flash' : ''}" data-open-player="${player.id}">
                <div class="player-cell" style="min-width:0;">
                  <span class="player-avatar-chip" style="background:${color}">${esc(player.teamAbbr)}</span>
                  <div class="player-info-stack" style="min-width:0;">
                    <span class="player-name">
                      ${esc(player.name)}
                      ${inActiveGame ? `<span class="live-onfield-tag">ON SCREEN</span>` : ''}
                    </span>
                    <div class="watch-stat-summary">${esc(getPlayerSummaryLine(player))}</div>
                  </div>
                </div>
                <div class="watch-fpts-box">
                  <div class="watch-fpts-num tabular">${player.stats.fpts.toFixed(1)}</div>
                  <div class="watch-fpts-lbl">
                    ${isHot && player.lastDelta !== 0
                      ? `<span style="color:${player.lastDelta > 0 ? '#4ade80' : '#f87171'}">${player.lastDelta > 0 ? '+' : ''}${player.lastDelta.toFixed(1)}</span>`
                      : esc(player.sport)}
                  </div>
                </div>
              </div>
            `;
          }).join('') : `<div class="empty-state">Star any player to track their live fantasy points across all sports here.</div>`}
        </div>
      </section>
    `;
  }

  function renderCastView(state) {
    const activePool = state.games.filter((g) => state.prefs.activeSports.includes(g.sport));
    const game = activePool.find((g) => g.id === state.activeGameId) || activePool[0] || state.games[0];
    const overridePlay = state.replayPlayId
      ? game.playLog.find((pl) => pl.id === state.replayPlayId) || game.lastPlay
      : game.lastPlay;
    const displayPlay = overridePlay || game.lastPlay;
    const rz = FC.isNflRedZone(game);

    const awayFollowed = state.prefs.watchedTeamAbbrs.includes(game.away.abbr);
    const homeFollowed = state.prefs.watchedTeamAbbrs.includes(game.home.abbr);

    // Filter players for active game table
    let tablePlayers = game.players;
    if (state.castPlayerFilter === 'away') tablePlayers = game.players.filter((p) => p.teamAbbr === game.away.abbr);
    else if (state.castPlayerFilter === 'home') tablePlayers = game.players.filter((p) => p.teamAbbr === game.home.abbr);
    else if (state.castPlayerFilter === 'watched') tablePlayers = game.players.filter((p) => state.prefs.watchedPlayerIds.includes(p.id));

    if (state.playerSearch.trim()) {
      const q = state.playerSearch.toLowerCase();
      tablePlayers = tablePlayers.filter((p) => p.name.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q) || p.teamAbbr.toLowerCase().includes(q));
    }

    // Play-by-play feed filter
    const watchedSet = new Set(state.prefs.watchedPlayerIds);
    const pbpList = game.playLog.filter((pl) => {
      if (state.pbpFilter === 'scoring') return pl.isScore;
      if (state.pbpFilter === 'watched') return watchedSet.has(pl.primaryPlayerId) || watchedSet.has(pl.secondaryPlayerId);
      return true;
    });

    const driveBarHtml = FC.getBaseSport(game.sport) === 'football' && game.drivePlays && game.drivePlays.length
      ? `
        <div class="drive-bar">
          <div>
            <strong style="color:#fff">${esc(game[game.possession].abbr)} DRIVE:</strong>
            <span>${game.drivePlays.length} play${game.drivePlays.length === 1 ? '' : 's'} • ${Math.abs(Math.round(game.ballOn - game.driveStart))} yds</span>
          </div>
          <div class="drive-dots">
            ${game.drivePlays.map((dp, idx) => `
              <span class="drive-node ${dp.result}" title="${esc(dp.text)}">${idx + 1}</span>
            `).join('')}
          </div>
        </div>
      `
      : '';

    const sbStyle = state.prefs.scoreboardStyle || 'minimal';
    const arenaStyle = state.prefs.arenaStyle || 'analytic';
    const animIntensity = state.prefs.animIntensity || 'subtle';

    let scoreboardHtml = '';
    if (sbStyle === 'compact') {
      scoreboardHtml = `
        <div class="matchup-banner sb-compact">
          <div class="sb-compact-team">
            <span class="sb-compact-bar" style="background:${game.away.color}"></span>
            <span>${esc(game.away.city)} ${esc(game.away.name)}</span>
            <span class="sb-compact-score tabular">${game.away.score}</span>
            <button class="star-btn ${awayFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.away.abbr}" title="Follow ${esc(game.away.name)}">${starIcon(awayFollowed)}</button>
          </div>
          <div class="sb-compact-meta tabular">
            <span style="color:var(--accent-brand)">${esc(game.sport)}</span>
            <span>•</span>
            <span>${esc(FC.formatClock(game))}</span>
            <span>•</span>
            <span class="${rz ? 'redzone-text' : ''}" style="color:${rz ? 'var(--accent-live)' : 'var(--text-primary)'}">${esc(FC.formatSituation(game))}</span>
          </div>
          <div class="sb-compact-team">
            <button class="star-btn ${homeFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.home.abbr}" title="Follow ${esc(game.home.name)}">${starIcon(homeFollowed)}</button>
            <span class="sb-compact-score tabular">${game.home.score}</span>
            <span>${esc(game.home.city)} ${esc(game.home.name)}</span>
            <span class="sb-compact-bar" style="background:${game.home.color}"></span>
          </div>
        </div>
      `;
    } else {
      scoreboardHtml = `
        <div class="matchup-banner ${sbStyle === 'minimal' ? 'sb-minimal' : ''}" style="--away-tint:${hexToRgba(game.away.color, 0.24)}; --home-tint:${hexToRgba(game.home.color, 0.24)};">
          <div class="team-side away">
            <div class="team-badge ${game.possession === 'away' ? 'has-poss' : ''}" style="background:${game.away.color}">${esc(game.away.abbr)}</div>
            <div class="team-meta">
              <div class="team-name-row">
                <span class="team-city-name">${esc(game.away.city)} ${esc(game.away.name)}</span>
                <button class="star-btn ${awayFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.away.abbr}" title="Follow ${esc(game.away.name)}">
                  ${starIcon(awayFollowed)}
                </button>
              </div>
              <span class="team-record">${esc(game.away.record)} • ${game.possession === 'away' ? 'OFFENSE' : 'DEFENSE'}</span>
            </div>
            <div class="team-big-score tabular ${state.lastScoreGameId === game.id && state.lastScoreSide === 'away' ? 'score-pop' : ''}">${game.away.score}</div>
          </div>

          <div class="matchup-center-clock">
            <div class="clock-primary tabular">
              <span class="clock-period">${esc(game.sport)}</span>
              <span>•</span>
              <span>${esc(FC.formatClock(game))}</span>
            </div>
            <div class="clock-situation ${rz ? 'redzone-text' : ''}">${esc(FC.formatSituation(game))}</div>
          </div>

          <div class="team-side home">
            <div class="team-badge ${game.possession === 'home' ? 'has-poss' : ''}" style="background:${game.home.color}">${esc(game.home.abbr)}</div>
            <div class="team-meta">
              <div class="team-name-row">
                <span class="team-city-name">${esc(game.home.city)} ${esc(game.home.name)}</span>
                <button class="star-btn ${homeFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.home.abbr}" title="Follow ${esc(game.home.name)}">
                  ${starIcon(homeFollowed)}
                </button>
              </div>
              <span class="team-record">${esc(game.home.record)} • ${game.possession === 'home' ? 'OFFENSE' : 'DEFENSE'}</span>
            </div>
            <div class="team-big-score tabular ${state.lastScoreGameId === game.id && state.lastScoreSide === 'home' ? 'score-pop' : ''}">${game.home.score}</div>
          </div>
        </div>
      `;
    }

    const stageFocusPlayer = state.stagePlayerMapId
      ? game.players.find((pl) => pl.id === state.stagePlayerMapId)
      : null;

    const stageContentHtml = stageFocusPlayer
      ? `
        <div class="field-stage-wrap" style="padding:12px 14px;">
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <strong style="font-family:var(--font-display); font-size:17px; letter-spacing:0.04em; text-transform:uppercase;">
                ${esc(stageFocusPlayer.name)} (${esc(stageFocusPlayer.teamAbbr)} ${esc(stageFocusPlayer.pos)}) — Advanced Visual Chart
              </strong>
            </div>
            <button class="seg-btn active" data-clear-stage-player="1">← Back to Live Field</button>
          </div>
          ${FC.renderPlayerAnalyticsChart(stageFocusPlayer, {
            theme: state.prefs.theme,
            arenaStyle,
            filter: state.visFilter,
            selectedEventId: state.visSelectedEventId,
          })}
        </div>
      `
      : `
        <div class="field-stage-wrap">
          ${FC.renderArenaVisualizer(game, {
            overridePlay: displayPlay,
            nonce: state.animNonce,
            arenaStyle,
            animIntensity,
            theme: state.prefs.theme,
          })}
        </div>
      `;

    return `
      <div class="cast-layout">
        <!-- LEFT MAIN STAGE -->
        <div class="cast-main-col">
          <!-- HERO LIVE ANIMATED CAST -->
          <section class="panel hero-cast-card">
            ${scoreboardHtml}

            <!-- CUSTOMIZABLE VISUALS & PLAYER FILM BAR -->
            <div class="stage-visual-bar">
              <div class="stage-visual-group">
                <span class="stage-label">STAGE</span>
                <select class="stage-select" id="stagePlayerSelect" title="Switch between live play field and individual player X's & O's / WR Catch+YAC+Drop map">
                  <option value="">Live Play Visualizer</option>
                  ${game.players.map((pl) => `
                    <option value="${esc(pl.id)}" ${stageFocusPlayer && stageFocusPlayer.id === pl.id ? 'selected' : ''}>
                      Player Visual: ${esc(pl.name)} (${esc(pl.pos)}, ${esc(pl.teamAbbr)})
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="stage-visual-group">
                <span class="stage-label">FIELD</span>
                <div class="filter-seg">
                  <button class="seg-btn ${arenaStyle === 'analytic' ? 'active' : ''}" data-set-arena-style="analytic" title="Clean matte tactical view">Analytic</button>
                  <button class="seg-btn ${arenaStyle === 'chalkboard' ? 'active' : ''}" data-set-arena-style="chalkboard" title="Coach's X & O schematic">X &amp; O</button>
                  <button class="seg-btn ${arenaStyle === 'broadcast' ? 'active' : ''}" data-set-arena-style="broadcast" title="ESPN broadcast graphics">Broadcast</button>
                </div>
                <span class="stage-label" style="margin-left:4px;">BAR</span>
                <div class="filter-seg">
                  <button class="seg-btn ${sbStyle === 'minimal' ? 'active' : ''}" data-set-sb-style="minimal">Minimal</button>
                  <button class="seg-btn ${sbStyle === 'compact' ? 'active' : ''}" data-set-sb-style="compact">Compact</button>
                  <button class="seg-btn ${sbStyle === 'broadcast' ? 'active' : ''}" data-set-sb-style="broadcast">Banner</button>
                </div>
                <span class="stage-label" style="margin-left:4px;">MOTION</span>
                <div class="filter-seg">
                  <button class="seg-btn ${animIntensity === 'subtle' ? 'active' : ''}" data-set-anim="subtle">Subtle</button>
                  <button class="seg-btn ${animIntensity === 'full' ? 'active' : ''}" data-set-anim="full">Full</button>
                  <button class="seg-btn ${animIntensity === 'static' ? 'active' : ''}" data-set-anim="static">Static</button>
                </div>
              </div>
            </div>

            ${stageContentHtml}

            <!-- LATEST PLAY TICKER + REPLAY BUTTON -->
            <div class="latest-play-strip">
              <div class="latest-play-left">
                <span class="play-result-chip ${displayPlay && displayPlay.isScore ? 'score' : displayPlay && (displayPlay.result === 'sack' || displayPlay.result === 'interception' || displayPlay.result === 'loss') ? 'negative' : ''}">
                  ${esc(displayPlay ? displayPlay.clock : 'LIVE')}
                </span>
                <span class="latest-play-desc" title="${esc(displayPlay ? displayPlay.description : '')}">
                  ${esc(displayPlay ? displayPlay.description : 'Waiting for next play...')}
                </span>
              </div>
              <div class="latest-play-actions">
                <button class="btn-replay" id="replayAnimBtn" title="Replay this play's field animation">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                  Replay
                </button>
              </div>
            </div>

            ${driveBarHtml}
          </section>

          <!-- CUSTOMIZABLE GAME PLAYER STATS PANEL -->
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">
                <span>Live Player Stats</span>
                <span class="panel-subtitle">${esc(game.away.abbr)} @ ${esc(game.home.abbr)} • Click any player for Spotlight</span>
              </div>
              <button class="seg-btn" data-open-customize="columns">⚙ Customize Columns</button>
            </div>
            <div class="table-toolbar">
              <div class="filter-seg">
                <button class="seg-btn ${state.castPlayerFilter === 'all' ? 'active' : ''}" data-cast-player-filter="all">All (${game.players.length})</button>
                <button class="seg-btn ${state.castPlayerFilter === 'away' ? 'active' : ''}" data-cast-player-filter="away">${esc(game.away.abbr)}</button>
                <button class="seg-btn ${state.castPlayerFilter === 'home' ? 'active' : ''}" data-cast-player-filter="home">${esc(game.home.abbr)}</button>
                <button class="seg-btn ${state.castPlayerFilter === 'watched' ? 'active' : ''}" data-cast-player-filter="watched">★ Watched</button>
              </div>
              <input class="search-input" type="search" placeholder="Filter player or pos..." value="${esc(state.playerSearch)}" id="castPlayerSearchInput" />
            </div>
            ${renderPlayerTableHtml(state, tablePlayers, game.sport)}
          </section>
        </div>

        <!-- RIGHT SIDEBAR -->
        <div class="cast-side-col">
          ${renderWatchlistPanelHtml(state)}

          <!-- TEAM STATS COMPARISON -->
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">
                <span>Team Stats</span>
                <span class="panel-subtitle">${esc(game.away.abbr)} vs ${esc(game.home.abbr)}</span>
              </div>
              <button class="seg-btn" data-open-customize="columns">⚙ Metrics</button>
            </div>
            ${renderTeamComparisonHtml(state, game)}
          </section>

          <!-- LIVE PLAY-BY-PLAY LOG -->
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">
                <span>Play-by-Play</span>
                <span class="panel-subtitle">Click play to animate</span>
              </div>
              <div class="filter-seg">
                <button class="seg-btn ${state.pbpFilter === 'all' ? 'active' : ''}" data-pbp-filter="all">All</button>
                <button class="seg-btn ${state.pbpFilter === 'scoring' ? 'active' : ''}" data-pbp-filter="scoring">Scoring</button>
                <button class="seg-btn ${state.pbpFilter === 'watched' ? 'active' : ''}" data-pbp-filter="watched">★</button>
              </div>
            </div>
            <div class="pbp-feed">
              ${pbpList.length ? pbpList.map((pl, idx) => {
                const isWatched = watchedSet.has(pl.primaryPlayerId) || watchedSet.has(pl.secondaryPlayerId);
                const teamCol = pl.teamSide === 'away' ? game.away.color : game.home.color;
                const fptsBadge = pl.fptsAwarded && pl.fptsAwarded.length && pl.fptsAwarded[0].delta !== 0
                  ? `<span class="pbp-fpts-pill ${pl.fptsAwarded[0].delta < 0 ? 'neg' : ''}">${pl.fptsAwarded[0].delta > 0 ? '+' : ''}${pl.fptsAwarded[0].delta.toFixed(1)} FPTS</span>`
                  : '';
                return `
                  <div class="pbp-item ${idx === 0 ? 'is-new' : ''} ${isWatched ? 'is-watched' : ''} ${pl.isScore ? 'is-score' : ''}" data-replay-play="${pl.id}">
                    <div class="pbp-clock tabular">${esc(pl.clock)}</div>
                    <div class="pbp-body">
                      <div class="pbp-top-line">
                        <span class="pbp-team-tag" style="background:${teamCol}">${esc(pl.teamAbbr)}</span>
                        ${fptsBadge}
                      </div>
                      <div class="pbp-text">${esc(pl.description)}</div>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="empty-state">No plays match this filter yet.</div>`}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // ==================== MULTI-CAST REDZONE GRID VIEW ====================
  function renderMultiCastView(state) {
    const games = state.games.filter((g) => {
      if (!state.prefs.activeSports.includes(g.sport)) return false;
      if (state.sportFilter === 'PRO') return FC.SPORTS[g.sport]?.level === 'PRO';
      if (state.sportFilter === 'COLLEGE') return FC.SPORTS[g.sport]?.level === 'COLLEGE';
      if (state.sportFilter !== 'ALL' && g.sport !== state.sportFilter) return false;
      return true;
    });

    return `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <div>
          <h2 style="font-family:var(--font-display); font-size:22px; letter-spacing:0.05em; text-transform:uppercase;">Multi-Cast RedZone Grid</h2>
          <p style="font-size:12px; color:var(--text-secondary);">Watch live animated plays unfold simultaneously across all active sports & matchups.</p>
        </div>
        <div class="filter-seg">
          <button class="seg-btn active" data-open-customize="teams">⚙ Select Active Sports</button>
        </div>
      </div>
      <div class="multicast-grid">
        ${games.map((g) => {
          const rz = FC.isNflRedZone(g);
          const isSelected = g.id === state.activeGameId;
          return `
            <article class="panel mini-cast-card ${isSelected ? 'active-focus' : ''}">
              <div class="mini-cast-header">
                <div class="mini-score-line">
                  <span class="scorebug-sport-tag">${g.sport}</span>
                  <span style="color:${g.away.color === '#0E2240' ? '#93c5fd' : '#fff'}">${esc(g.away.abbr)} ${g.away.score}</span>
                  <span style="color:var(--text-muted); font-size:13px;">@</span>
                  <span style="color:${g.home.color === '#0E2240' ? '#93c5fd' : '#fff'}">${esc(g.home.abbr)} ${g.home.score}</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  ${rz ? `<span class="scorebug-rz">RED ZONE</span>` : `<span style="font-family:var(--font-mono); font-size:11px; color:var(--text-secondary);">${esc(FC.formatClock(g))}</span>`}
                  <button class="seg-btn active" data-focus-cast="${g.id}">Full Cast →</button>
                </div>
              </div>
              <div class="field-stage-wrap" style="padding:8px 10px;">
                ${FC.renderArenaVisualizer(g, { compact: true, nonce: state.animNonce, arenaStyle: state.prefs.arenaStyle, animIntensity: state.prefs.animIntensity, theme: state.prefs.theme })}
              </div>
              <div class="latest-play-strip" style="padding:8px 12px;">
                <span class="latest-play-desc" style="font-size:12px;">${esc(g.lastPlay ? g.lastPlay.description : 'Live')}</span>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  // ==================== FULL PLAYER STATS BOARD VIEW ====================
  function renderPlayerBoardView(state) {
    const sport = state.boardSport;
    const allPlayers = [];
    state.games.forEach((g) => {
      if (g.sport === sport) allPlayers.push(...g.players);
    });

    let filtered = allPlayers;
    if (state.boardWatchedOnly) {
      filtered = filtered.filter((p) => state.prefs.watchedPlayerIds.includes(p.id));
    }
    if (state.playerSearch.trim()) {
      const q = state.playerSearch.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(q) || p.teamAbbr.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q));
    }

    return `
      <section class="panel">
        <div class="panel-header">
          <div class="panel-title">
            <span>Customizable Player Stats Board</span>
            <span class="panel-subtitle">Sort by any stat • Star players for live FantasyCast alerts</span>
          </div>
          <button class="seg-btn active" data-open-customize="columns">⚙ Choose Stat Columns</button>
        </div>
        <div class="table-toolbar">
          <div class="filter-seg">
            ${Object.keys(FC.SPORTS).map((sp) => `
              <button class="seg-btn ${sport === sp ? 'active' : ''}" data-board-sport="${sp}">${FC.SPORTS[sp].icon} ${sp}</button>
            `).join('')}
            <button class="seg-btn ${state.boardWatchedOnly ? 'active' : ''}" data-toggle-board-watched="1">★ Watched Only</button>
          </div>
          <input class="search-input" type="search" placeholder="Search player, team, pos..." value="${esc(state.playerSearch)}" id="boardPlayerSearchInput" />
        </div>
        ${renderPlayerTableHtml(state, filtered, sport, { tall: true })}
      </section>
    `;
  }

  // ==================== TEAM STATS CENTER VIEW ====================
  function renderTeamsCenterView(state) {
    const teamCards = [];
    state.games.forEach((g) => {
      if (!state.prefs.activeSports.includes(g.sport)) return;
      if (state.sportFilter === 'PRO' && FC.SPORTS[g.sport]?.level !== 'PRO') return;
      if (state.sportFilter === 'COLLEGE' && FC.SPORTS[g.sport]?.level !== 'COLLEGE') return;
      if (state.sportFilter !== 'ALL' && state.sportFilter !== 'PRO' && state.sportFilter !== 'COLLEGE' && g.sport !== state.sportFilter) return;

      ['away', 'home'].forEach((side) => {
        const team = g[side];
        const opp = g[side === 'away' ? 'home' : 'away'];
        const followed = state.prefs.watchedTeamAbbrs.includes(team.abbr);
        if (state.teamsFollowedOnly && !followed) return;
        teamCards.push({ team, opp, game: g, side, followed });
      });
    });

    return `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <div>
          <h2 style="font-family:var(--font-display); font-size:22px; letter-spacing:0.05em; text-transform:uppercase;">Live Team Stats Center</h2>
          <p style="font-size:12px; color:var(--text-secondary);">Track customized live team metrics across every active matchup.</p>
        </div>
        <div class="filter-seg">
          <button class="seg-btn ${!state.teamsFollowedOnly ? 'active' : ''}" data-teams-filter="all">All Teams</button>
          <button class="seg-btn ${state.teamsFollowedOnly ? 'active' : ''}" data-teams-filter="followed">★ Followed Teams</button>
          <button class="seg-btn" data-open-customize="columns">⚙ Customize Team Metrics</button>
        </div>
      </div>

      <div class="teams-grid">
        ${teamCards.length ? teamCards.map(({ team, opp, game, side, followed }) => {
          const schema = FC.TEAM_STAT_SCHEMAS[game.sport] || [];
          const enabled = state.prefs.teamMetrics[game.sport] || schema.filter((m) => m.defaultOn).map((m) => m.key);
          const metrics = schema.filter((m) => enabled.includes(m.key));

          return `
            <article class="panel team-focus-card" style="border-top:3px solid ${team.color}">
              <div class="team-focus-top">
                <div style="display:flex; align-items:center; gap:10px;">
                  <div class="team-badge" style="background:${team.color}; width:38px; height:38px; font-size:16px;">${esc(team.abbr)}</div>
                  <div>
                    <div style="font-family:var(--font-display); font-size:19px; font-weight:800; line-height:1.05;">${esc(team.city)} ${esc(team.name)}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${esc(game.sport)} • ${esc(team.record)} • ${side === 'away' ? '@' : 'vs'} ${esc(opp.abbr)} (${team.score}-${opp.score})</div>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:6px;">
                  <button class="star-btn ${followed ? 'starred' : ''}" data-toggle-watch-team="${team.abbr}" title="Follow Team">${starIcon(followed)}</button>
                  <button class="seg-btn active" data-focus-cast="${game.id}">Watch →</button>
                </div>
              </div>

              <div class="team-stat-grid">
                ${metrics.map((m) => `
                  <div class="team-kpi">
                    <div class="team-kpi-val tabular">${esc(m.fmt(team.stats[m.key] || 0))}</div>
                    <div class="team-kpi-lbl">${esc(m.label)}</div>
                  </div>
                `).join('')}
              </div>
            </article>
          `;
        }).join('') : `<div class="panel empty-state">No followed teams match the current sport filter.</div>`}
      </div>
    `;
  }

  // ==================== PLAYER SPOTLIGHT SLIDE-OVER DRAWER ====================
  FC.renderSpotlight = function (state) {
    const backdrop = document.getElementById('spotlightBackdrop');
    const drawer = document.getElementById('spotlightDrawer');
    if (!state.spotlightPlayerId) {
      backdrop.classList.add('hidden');
      return;
    }

    const found = findPlayerAndGame(state, state.spotlightPlayerId);
    if (!found) {
      backdrop.classList.add('hidden');
      return;
    }

    const { player, game } = found;
    const color = getTeamColor(state, player.teamAbbr);
    const isWatched = state.prefs.watchedPlayerIds.includes(player.id);
    const schema = FC.PLAYER_STAT_SCHEMAS[player.sport] || [];

    backdrop.classList.remove('hidden');
    drawer.innerHTML = `
      <div class="spotlight-hero" style="background:linear-gradient(135deg, ${hexToRgba(color, 0.35)}, rgba(15,20,30,0.96));">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div class="team-badge" style="background:${color}; width:52px; height:52px; font-size:22px;">#${esc(player.num)}</div>
            <div>
              <div style="font-family:var(--font-display); font-size:26px; font-weight:800; line-height:1;">${esc(player.name)}</div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">${esc(player.teamAbbr)} • ${esc(player.pos)} • ${esc(player.sport)} (${esc(game.away.abbr)} ${game.away.score} - ${game.home.score} ${esc(game.home.abbr)})</div>
            </div>
          </div>
          <button class="close-icon-btn" id="closeSpotlightBtn" aria-label="Close">✕</button>
        </div>

        <div style="display:flex; align-items:center; gap:8px; margin-top:14px;">
          <button class="ctrl-btn ${isWatched ? 'ctrl-btn-highlight' : ''}" data-toggle-watch-player="${player.id}">
            ${starIcon(isWatched)} ${isWatched ? 'Watching in My Cast' : 'Add to My Watchlist'}
          </button>
          <button class="ctrl-btn ctrl-btn-accent" data-focus-cast="${game.id}">Open Live Field →</button>
        </div>
      </div>

      <div class="spotlight-kpis">
        <div class="team-kpi" style="border-color:rgba(56,189,248,0.45); background:rgba(56,189,248,0.08);">
          <div class="team-kpi-val tabular" style="color:#38bdf8; font-size:22px;">${player.stats.fpts.toFixed(1)}</div>
          <div class="team-kpi-lbl">Live Fantasy Pts</div>
        </div>
        ${schema.filter((c) => c.key !== 'fpts').slice(0, 5).map((c) => `
          <div class="team-kpi">
            <div class="team-kpi-val tabular">${esc(c.fmt(player.stats[c.key] || 0))}</div>
            <div class="team-kpi-lbl">${esc(c.label)}</div>
          </div>
        `).join('')}
      </div>

      <div style="padding:0 20px 16px;">
        <div class="section-label">
          ${FC.getBaseSport(player.sport) === 'football'
            ? 'Advanced Route Map: Targets, Drops (✕), Catch Spot (●), YAC Run & Tackle (■)'
            : FC.getBaseSport(player.sport) === 'basketball'
              ? 'Advanced X & O Shot Chart & Efficiency Splits'
              : 'Advanced Player Spatial Visual Chart'}
        </div>
        ${FC.renderPlayerAnalyticsChart(player, {
          theme: state.prefs.theme,
          arenaStyle: state.prefs.arenaStyle,
          filter: state.visFilter,
          selectedEventId: state.visSelectedEventId,
        })}
      </div>

      <div style="padding:0 20px 16px;">
        <div class="section-label">Live Fantasy Point Momentum</div>
        <div style="background:var(--bg-surface-2); border:1px solid var(--border-subtle); border-radius:10px; padding:10px 12px;">
          ${FC.renderPlayerSparkline(player, color)}
        </div>
      </div>

      <div style="padding:0 20px 20px; flex:1;">
        <div class="section-label">Player Live Play Log (${player.plays.length})</div>
        <div class="panel" style="border-radius:10px;">
          ${player.plays.length ? player.plays.map((pl) => `
            <div class="pbp-item" data-replay-play="${pl.id}" data-focus-cast="${game.id}">
              <div class="pbp-clock tabular">${esc(pl.clock)}</div>
              <div class="pbp-body">
                <div class="pbp-text">${esc(pl.description)}</div>
              </div>
            </div>
          `).join('') : `<div class="empty-state">Waiting for live plays involving ${esc(player.name)}...</div>`}
        </div>
      </div>
    `;
  };

  // ==================== CUSTOMIZATION STUDIO MODAL ====================
  FC.renderCustomizeModal = function (state) {
    const backdrop = document.getElementById('customizeBackdrop');
    const modal = document.getElementById('customizeModal');
    if (!state.customizeOpen) {
      backdrop.classList.add('hidden');
      return;
    }

    backdrop.classList.remove('hidden');
    const tab = state.customizeTab;
    let bodyHtml = '';

    if (tab === 'players') {
      const spFilter = state.customPlayerSport;
      const q = (state.customSearch || '').toLowerCase();
      const allPlayers = [];
      state.games.forEach((g) => {
        if (spFilter === 'ALL' || g.sport === spFilter) {
          g.players.forEach((p) => {
            if (!q || p.name.toLowerCase().includes(q) || p.teamAbbr.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q)) {
              allPlayers.push(p);
            }
          });
        }
      });

      bodyHtml = `
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div class="filter-seg">
            ${['ALL', 'NFL', 'NCAAF', 'NBA', 'NCAAM', 'MLB', 'NHL'].map((sp) => `
              <button class="seg-btn ${spFilter === sp ? 'active' : ''}" data-custom-player-sport="${sp}">${sp}</button>
            `).join('')}
          </div>
          <input class="search-input" type="search" placeholder="Search any player..." value="${esc(state.customSearch)}" id="customPlayerSearch" />
        </div>
        <div class="picker-grid">
          ${allPlayers.map((p) => {
            const picked = state.prefs.watchedPlayerIds.includes(p.id);
            const col = getTeamColor(state, p.teamAbbr);
            return `
              <button class="picker-card ${picked ? 'picked' : ''}" data-toggle-watch-player="${p.id}">
                <div class="player-cell">
                  <span class="player-avatar-chip" style="background:${col}">${esc(p.teamAbbr)}</span>
                  <div class="player-info-stack">
                    <span class="player-name">${esc(p.name)}</span>
                    <span class="player-meta">${esc(p.sport)} • ${esc(p.pos)} • ${p.stats.fpts.toFixed(1)} FPTS</span>
                  </div>
                </div>
                <span style="color:${picked ? 'var(--accent-gold)' : 'var(--text-muted)'}">${starIcon(picked)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (tab === 'teams') {
      const teams = [];
      state.games.forEach((g) => {
        teams.push({ team: g.away, sport: g.sport });
        teams.push({ team: g.home, sport: g.sport });
      });

      bodyHtml = `
        <div class="section-label">Active Sports in Your Cast</div>
        <div class="chip-grid" style="margin-bottom:18px;">
          ${Object.values(FC.SPORTS).map((sp) => {
            const on = state.prefs.activeSports.includes(sp.id);
            return `
              <button class="toggle-chip ${on ? 'selected' : ''}" data-toggle-active-sport="${sp.id}">
                <span>${sp.icon}</span>
                <span>${sp.name} (${sp.short})</span>
                <span>${on ? '✓' : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="section-label">Followed Teams Across Sports</div>
        <div class="picker-grid">
          ${teams.map(({ team, sport }) => {
            const picked = state.prefs.watchedTeamAbbrs.includes(team.abbr);
            return `
              <button class="picker-card ${picked ? 'picked' : ''}" data-toggle-watch-team="${team.abbr}">
                <div class="player-cell">
                  <span class="player-avatar-chip" style="background:${team.color}">${esc(team.abbr)}</span>
                  <div class="player-info-stack">
                    <span class="player-name">${esc(team.city)} ${esc(team.name)}</span>
                    <span class="player-meta">${esc(sport)} • ${esc(team.record)}</span>
                  </div>
                </div>
                <span style="color:${picked ? 'var(--accent-gold)' : 'var(--text-muted)'}">${starIcon(picked)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (tab === 'columns') {
      const sp = state.customColSport;
      const pSchema = FC.PLAYER_STAT_SCHEMAS[sp] || [];
      const tSchema = FC.TEAM_STAT_SCHEMAS[sp] || [];
      const pOn = state.prefs.playerColumns[sp] || [];
      const tOn = state.prefs.teamMetrics[sp] || [];

      bodyHtml = `
        <div class="filter-seg" style="margin-bottom:16px;">
          ${Object.keys(FC.SPORTS).map((k) => `
            <button class="seg-btn ${sp === k ? 'active' : ''}" data-custom-col-sport="${k}">${FC.SPORTS[k].icon} ${k} Stats</button>
          `).join('')}
        </div>

        <div class="section-label">${sp} Player Stat Columns (Toggle Visible Columns)</div>
        <div class="chip-grid" style="margin-bottom:20px;">
          ${pSchema.map((c) => {
            const on = pOn.includes(c.key);
            return `
              <button class="toggle-chip ${on ? 'selected' : ''}" data-toggle-pcol="${sp}:${c.key}">
                <span>${esc(c.label)}</span>
                <span style="opacity:0.7; font-family:var(--font-mono); font-size:10px;">${esc(c.short)}</span>
                <span>${on ? '✓' : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="section-label">${sp} Team Comparison Metrics (Toggle Visible Bars & KPIs)</div>
        <div class="chip-grid">
          ${tSchema.map((m) => {
            const on = tOn.includes(m.key);
            return `
              <button class="toggle-chip ${on ? 'selected-gold' : ''}" data-toggle-tcol="${sp}:${m.key}">
                <span>${esc(m.label)}</span>
                <span>${on ? '✓' : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="section-label">Interface Style (UI Theme)</div>
        <div class="chip-grid" style="margin-bottom:18px;">
          ${Object.values(FC.THEMES).map((th) => `
            <button class="toggle-chip ${state.prefs.theme === th.id ? 'selected' : ''}" data-set-theme="${th.id}">
              <span>${esc(th.name)}</span>
              <span style="opacity:0.7; font-size:11px;">(${esc(th.short)})</span>
            </button>
          `).join('')}
        </div>

        <div class="section-label">Field / Arena Visual Style (Dial Down Arcade Feel)</div>
        <div class="chip-grid" style="margin-bottom:18px;">
          ${FC.VISUAL_PRESETS.arenaStyle.map((opt) => `
            <button class="toggle-chip ${state.prefs.arenaStyle === opt.id ? 'selected' : ''}" data-set-arena-style="${opt.id}">
              <span>${esc(opt.name)}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-label">Main Scoreboard Style &amp; Animation Motion</div>
        <div class="chip-grid" style="margin-bottom:18px;">
          ${FC.VISUAL_PRESETS.scoreboardStyle.map((opt) => `
            <button class="toggle-chip ${state.prefs.scoreboardStyle === opt.id ? 'selected' : ''}" data-set-sb-style="${opt.id}">
              <span>Bar: ${esc(opt.name)}</span>
            </button>
          `).join('')}
          ${FC.VISUAL_PRESETS.animIntensity.map((opt) => `
            <button class="toggle-chip ${state.prefs.animIntensity === opt.id ? 'selected-gold' : ''}" data-set-anim="${opt.id}">
              <span>Motion: ${esc(opt.name)}</span>
            </button>
          `).join('')}
        </div>

        <div class="section-label">Football Fantasy Scoring Format (NFL &amp; NCAAF)</div>
        <div class="chip-grid" style="margin-bottom:20px;">
          ${Object.values(FC.SCORING_FORMATS).map((fmt) => `
            <button class="toggle-chip ${state.prefs.scoringFormat === fmt.id ? 'selected-gold' : ''}" data-set-scoring="${fmt.id}">
              <span>${esc(fmt.label)}</span>
              <span style="opacity:0.75; font-size:11px;">(${fmt.recPts} pt/rec)</span>
            </button>
          `).join('')}
        </div>

        <div class="section-label">Live Alerts & Broadcast Behavior</div>
        <div class="chip-grid">
          <button class="toggle-chip ${state.prefs.alertsEnabled ? 'selected' : ''}" data-toggle-pref="alertsEnabled">
            <span>Watched Player Live Scoring Popups</span>
            <span>${state.prefs.alertsEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button class="toggle-chip ${state.prefs.redZoneAlerts ? 'selected' : ''}" data-toggle-pref="redZoneAlerts">
            <span>NFL Red Zone Alerts</span>
            <span>${state.prefs.redZoneAlerts ? 'ON' : 'OFF'}</span>
          </button>
          <button class="toggle-chip ${state.prefs.autoSwitchBigPlay ? 'selected' : ''}" data-toggle-pref="autoSwitchBigPlay">
            <span>RedZone Auto-Jump on Watched TD / HR / Goal</span>
            <span>${state.prefs.autoSwitchBigPlay ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 style="font-family:var(--font-display); font-size:21px; letter-spacing:0.05em; text-transform:uppercase;">Customize Your FantasyCast</h3>
          <div style="font-size:12px; color:var(--text-secondary);">Personalize players, teams, sports, stat columns & scoring rules — saved automatically.</div>
        </div>
        <button class="close-icon-btn" id="closeCustomizeBtn" aria-label="Close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="modal-tab ${tab === 'players' ? 'active' : ''}" data-custom-tab="players">★ Watched Players (${state.prefs.watchedPlayerIds.length})</button>
        <button class="modal-tab ${tab === 'teams' ? 'active' : ''}" data-custom-tab="teams">🛡 Sports & Teams (${state.prefs.watchedTeamAbbrs.length})</button>
        <button class="modal-tab ${tab === 'columns' ? 'active' : ''}" data-custom-tab="columns">📊 Stat Columns & Metrics</button>
        <button class="modal-tab ${tab === 'scoring' ? 'active' : ''}" data-custom-tab="scoring">⚡ Scoring & Alerts</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-footer">
        <button class="ctrl-btn" id="resetPrefsBtn">Reset Defaults</button>
        <button class="btn-customize" id="doneCustomizeBtn">Done</button>
      </div>
    `;
  };

  function renderLiveBannerHtml(state) {
    if (state.dataSource !== 'live') return '';
    const syncedStr = state.lastSyncedAt ? `Synced ${state.lastSyncedAt}` : 'Connecting to ESPN...';
    const liveCount = state.games.filter((g) => g.status === 'LIVE').length;
    const statusMsg = state.liveError
      ? `Could not reach ESPN live feed (${esc(state.liveError)}).`
      : state.liveLoading
        ? 'Fetching live multi-sport scoreboards & boxscores from ESPN...'
        : `<strong>LIVE ESPN FEED</strong> • ${state.games.length} real matchups loaded (${liveCount} in progress) • ${esc(syncedStr)} — click any game or play to animate.`;

    return `
      <div class="live-feed-banner">
        <span>${statusMsg}</span>
        <div style="display:flex; align-items:center; gap:6px;">
          <button class="seg-btn active" data-refresh-live="1">↻ Refresh ESPN</button>
          <button class="seg-btn" data-set-source="sim">Switch to Demo Sim</button>
        </div>
      </div>
    `;
  }

  // ==================== WORKSPACE ROUTER ====================
  FC.renderWorkspace = function (state) {
    const ws = document.getElementById('workspace');
    const banner = renderLiveBannerHtml(state);
    if (state.view === 'cast') ws.innerHTML = banner + renderCastView(state);
    else if (state.view === 'multicast') ws.innerHTML = banner + renderMultiCastView(state);
    else if (state.view === 'players') ws.innerHTML = banner + renderPlayerBoardView(state);
    else if (state.view === 'teams') ws.innerHTML = banner + renderTeamsCenterView(state);
  };

  FC.showToast = function (title, subtitle, delta, onClick) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const card = document.createElement('div');
    card.className = 'toast-card';
    const sign = delta > 0 ? '+' : '';
    card.innerHTML = `
      <div class="toast-points ${delta < 0 ? 'neg' : ''}">${delta != null ? sign + delta.toFixed(1) : '⚡'}</div>
      <div style="min-width:0; flex:1;">
        <div style="font-weight:700; font-size:12.5px; color:#fff;">${esc(title)}</div>
        <div style="font-size:11px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(subtitle)}</div>
      </div>
    `;
    if (onClick) card.addEventListener('click', onClick);
    stack.appendChild(card);
    while (stack.children.length > 3) stack.removeChild(stack.firstChild);
    setTimeout(() => {
      card.style.opacity = '0';
      card.style.transform = 'translateX(20px)';
      card.style.transition = 'all 0.25s ease';
      setTimeout(() => card.remove(), 260);
    }, 4200);
  };
})(window.FantasyCast);
