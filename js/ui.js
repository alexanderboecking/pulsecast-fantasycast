/* ==========================================================================
   PULSECAST — Interactive Views, Favorite Players & Advanced Analytics UI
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

  function starIcon(filled) {
    return filled
      ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
      : `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  }

  function getPlayerSummaryLine(p) {
    const s = p.stats;
    const base = FC.getBaseSport(p.sport);
    if (base === 'football') {
      if (p.pos === 'QB') return `${s.passYds} PASS • ${s.passTd} TD • ${s.rushYds} RUSH`;
      if (p.pos === 'RB') return `${s.rushYds} RUSH • ${s.rec} REC ${s.recYds} YD • ${s.td} TD`;
      return `${s.rec}/${s.tgt} REC • ${s.recYds} YDS • ${s.yac || 0} YAC`;
    }
    if (base === 'basketball') return `${s.pts} PTS • ${s.reb} REB • ${s.ast} AST • ${s.fgPct || 0}% FG`;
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

  function getHeadlineStat(p) {
    const s = p.stats;
    const base = FC.getBaseSport(p.sport);
    if (base === 'football') return { val: Math.round(s.totalYds || 0), lbl: 'YDS' };
    if (base === 'basketball') return { val: s.pts || 0, lbl: 'PTS' };
    if (base === 'baseball') return p.pos === 'P' ? { val: s.so || 0, lbl: 'K' } : { val: `${s.hits || 0}-${s.ab || 0}`, lbl: 'H-AB' };
    if (base === 'hockey') return p.pos === 'G' ? { val: s.saves || 0, lbl: 'SV' } : { val: s.pts || 0, lbl: 'PTS' };
    return { val: 0, lbl: '' };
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
  FC.getFilteredGames = function (state) {
    const activeSports = state.prefs.activeSports || [];
    const levelFilter = state.levelFilter || 'ALL';
    const sportFilter = state.sportFilter || 'ALL';
    return state.games.filter((g) => {
      if (!activeSports.includes(g.sport)) return false;
      const spInfo = FC.SPORTS[g.sport];
      if (levelFilter !== 'ALL' && (!spInfo || spInfo.level !== levelFilter)) return false;
      if (sportFilter !== 'ALL' && g.sport !== sportFilter) return false;
      return true;
    });
  };

  FC.renderHeader = function (state) {
    const pillsEl = document.getElementById('sportFilterPills');
    const stripEl = document.getElementById('scorebugStrip');
    const badgeEl = document.getElementById('watchedCountBadge');

    if (badgeEl) {
      badgeEl.textContent = state.prefs.watchedPlayerIds.length + state.prefs.watchedTeamAbbrs.length;
    }

    const activeSports = (state.prefs.activeSports || []).filter((sp) => FC.SPORTS[sp]);
    const levelFilter = state.levelFilter || 'ALL';
    const sportFilter = state.sportFilter || 'ALL';
    const proLeagues = activeSports.filter((sp) => FC.SPORTS[sp].level === 'PRO');
    const collegeLeagues = activeSports.filter((sp) => FC.SPORTS[sp].level === 'COLLEGE');

    const countBySport = {};
    state.games.forEach((g) => {
      countBySport[g.sport] = (countBySport[g.sport] || 0) + 1;
    });

    const renderLeagueBtn = (sp) => {
      const hasGames = (countBySport[sp] || 0) > 0;
      const isCol = FC.SPORTS[sp].level === 'COLLEGE';
      return `
        <button class="sport-pill ${sportFilter === sp ? 'active' : ''} ${isCol ? 'is-college' : ''} ${hasGames ? '' : 'is-empty'}" data-sport-filter="${sp}" title="${esc(FC.SPORTS[sp].name)}">
          <span>${sp}</span>
        </button>
      `;
    };

    const allScopeLabel = levelFilter === 'PRO' ? 'All Pro' : levelFilter === 'COLLEGE' ? 'All College' : 'All Sports';
    let leaguesHtml = `
      <button class="sport-pill ${sportFilter === 'ALL' ? 'active' : ''}" data-sport-filter="ALL">
        <span>${allScopeLabel}</span>
      </button>
    `;

    if (levelFilter === 'PRO') {
      leaguesHtml += proLeagues.map(renderLeagueBtn).join('');
    } else if (levelFilter === 'COLLEGE') {
      leaguesHtml += collegeLeagues.map(renderLeagueBtn).join('');
    } else {
      if (proLeagues.length) {
        leaguesHtml += `<span class="league-group-tag">PRO</span>` + proLeagues.map(renderLeagueBtn).join('');
      }
      if (proLeagues.length && collegeLeagues.length) {
        leaguesHtml += `<span class="league-sub-divider" aria-hidden="true"></span>`;
      }
      if (collegeLeagues.length) {
        leaguesHtml += `<span class="league-group-tag is-college">NCAA</span>` + collegeLeagues.map(renderLeagueBtn).join('');
      }
    }

    pillsEl.innerHTML = `
      <div class="level-switch" role="group" aria-label="Competition level">
        <button class="level-btn ${levelFilter === 'ALL' ? 'active' : ''}" data-level-filter="ALL">All</button>
        <button class="level-btn ${levelFilter === 'PRO' ? 'active' : ''}" data-level-filter="PRO">Pro</button>
        <button class="level-btn ${levelFilter === 'COLLEGE' ? 'active' : ''}" data-level-filter="COLLEGE">College</button>
      </div>
      <span class="filter-divider" aria-hidden="true"></span>
      <div class="league-filter-group" role="tablist" aria-label="League filter">
        ${leaguesHtml}
      </div>
    `;

    const visibleGames = FC.getFilteredGames(state);

    stripEl.innerHTML = visibleGames.length ? visibleGames.map((g) => {
      const isActive = g.id === state.activeGameId;
      const rz = FC.isNflRedZone(g);
      const watchedHere = g.players.filter((p) => state.prefs.watchedPlayerIds.includes(p.id)).length;
      const awayPoss = g.possession === 'away';
      const homePoss = g.possession === 'home';

      return `
        <button class="scorebug-card ${isActive ? 'active' : ''} ${rz ? 'red-zone' : ''}" data-select-game="${g.id}">
          ${watchedHere > 0 ? `<span class="scorebug-watch-pip" title="${watchedHere} starred player(s) in this game">★</span>` : ''}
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
    }).join('') : `<div class="scorebug-empty">No ${sportFilter !== 'ALL' ? esc(sportFilter) : levelFilter !== 'ALL' ? esc(levelFilter.toLowerCase()) : ''} games on this slate.</div>`;
  };

  // ==================== PLAYER STATS TABLE ====================
  function renderPlayerTableHtml(state, players, sport, options) {
    const opts = options || {};
    const schema = FC.PLAYER_STAT_SCHEMAS[sport] || [];
    const enabledKeys = state.prefs.playerColumns[sport] || schema.filter((c) => c.defaultOn).map((c) => c.key);
    const cols = schema.filter((c) => enabledKeys.includes(c.key));
    const now = Date.now();

    const defaultSortKey = (FC.SPORTS[sport] && FC.SPORTS[sport].defaultSort) || (cols[0] && cols[0].key) || 'pts';
    const sortKey = schema.some((c) => c.key === state.playerSort.key) ? state.playerSort.key : defaultSortKey;
    const sortDir = state.playerSort.dir;

    // Sort with starred players easily floatable or purely by metric
    const sorted = [...players].sort((a, b) => {
      const av = a.stats[sortKey] || 0;
      const bv = b.stats[sortKey] || 0;
      return sortDir === 'desc' ? bv - av : av - bv;
    });

    const rowsHtml = sorted.length
      ? sorted.map((p) => {
          const isWatched = state.prefs.watchedPlayerIds.includes(p.id);
          const isHot = now - (p.lastPlayAt || 0) < 2600;
          const color = getTeamColor(state, p.teamAbbr);

          const cells = cols.map((c, idx) => {
            const val = p.stats[c.key] || 0;
            const formatted = c.fmt(val);
            return `<td class="${idx === 0 ? 'fpts-cell ' : ''}tabular">${formatted}</td>`;
          }).join('');

          const evCount = (p.visualEvents || []).length;
          return `
            <tr class="${isWatched ? 'row-watched' : ''} ${isHot ? 'row-flash' : ''}" data-open-player="${p.id}">
              <td>
                <div class="player-cell">
                  <button class="star-btn ${isWatched ? 'starred' : ''}" data-toggle-watch-player="${p.id}" title="${isWatched ? 'Unstar player' : 'Star favorite player'}">
                    ${starIcon(isWatched)}
                  </button>
                  <span class="player-avatar-chip" style="background:${color}">#${esc(p.num)}</span>
                  <div class="player-info-stack">
                    <span class="player-name">
                      ${esc(p.name)}
                      <span class="inline-team-pill" style="background:${color}">${esc(p.teamAbbr)}</span>
                      ${isHot ? `<span class="live-onfield-tag">ACTIVE</span>` : ''}
                    </span>
                    <span class="player-meta">${esc(p.pos)} • ${esc(p.sport)}${evCount > 0 ? ` • ${evCount} tracked` : ' • no shot chart'}</span>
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
            <span class="team-comp-val tabular">${esc(m.fmt(aVal))}</span>
            <span class="team-comp-metric">${esc(m.label)}</span>
            <span class="team-comp-val home tabular">${esc(m.fmt(hVal))}</span>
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
            <span class="wp-team-pill"><i class="team-dot" style="background:${game.away.color}"></i> ${esc(game.away.abbr)} <strong class="tabular">${awayProb}%</strong></span>
            <span style="color:var(--text-muted); font-size:10px; letter-spacing:0.08em;">WIN PROBABILITY</span>
            <span class="wp-team-pill"><strong class="tabular">${game.winProbHome}%</strong> ${esc(game.home.abbr)} <i class="team-dot" style="background:${game.home.color}"></i></span>
          </div>
          ${FC.renderWinProbChart(game, state.prefs.theme)}
        </div>
      </div>
    `;
  }

  // ==================== FAVORITE PLAYERS SIDEBAR (EASY ADVANCED STATS ACCESS) ====================
  function renderFavoritesPanelHtml(state) {
    const watched = [];
    const now = Date.now();

    state.prefs.watchedPlayerIds.forEach((pid) => {
      const found = findPlayerAndGame(state, pid);
      if (found && state.prefs.activeSports.includes(found.game.sport)) {
        watched.push(found);
      }
    });

    return `
      <section class="panel">
        <div class="panel-header">
          <div class="panel-title">
            <span>★ Favorite Players</span>
            <span class="panel-subtitle">${watched.length} Starred</span>
          </div>
          <button class="seg-btn active" data-open-customize="players">+ Manage</button>
        </div>

        <div class="watchlist-cards">
          ${watched.length ? watched.map(({ player, game }) => {
            const color = getTeamColor(state, player.teamAbbr);
            const isHot = now - (player.lastPlayAt || 0) < 2600;
            const hl = getHeadlineStat(player);
            const isStageActive = state.activeGameId === game.id && state.stagePlayerMapId === player.id;
            return `
              <div class="watch-player-row ${isHot ? 'hot-flash' : ''}" data-open-player="${player.id}">
                <div class="player-cell" style="min-width:0; flex:1;">
                  <span class="player-avatar-chip" style="background:${color}">${esc(player.teamAbbr)}</span>
                  <div class="player-info-stack" style="min-width:0;">
                    <span class="player-name">${esc(player.name)}</span>
                    <div class="watch-stat-summary">${esc(getPlayerSummaryLine(player))}</div>
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                  <div class="watch-fpts-box">
                    <div class="watch-fpts-num tabular">${esc(hl.val)}</div>
                    <div class="watch-fpts-lbl">${esc(hl.lbl)}</div>
                  </div>
                  <button class="watch-chart-btn ${isStageActive ? 'active' : ''}" data-stage-fav-player="${game.id}:${player.id}" title="Open ${esc(player.name)}'s advanced visual chart on main stage">
                    Map →
                  </button>
                </div>
              </div>
            `;
          }).join('') : `<div class="empty-state">Star any player to keep their live metrics &amp; shot/route charts 1 click away.</div>`}
        </div>
      </section>
    `;
  }

  // ==================== HERO LIVE CAST VIEW ====================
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

    let tablePlayers = game.players;
    if (state.castPlayerFilter === 'away') tablePlayers = game.players.filter((p) => p.teamAbbr === game.away.abbr);
    else if (state.castPlayerFilter === 'home') tablePlayers = game.players.filter((p) => p.teamAbbr === game.home.abbr);
    else if (state.castPlayerFilter === 'watched') tablePlayers = game.players.filter((p) => state.prefs.watchedPlayerIds.includes(p.id));

    if (state.playerSearch.trim()) {
      const q = state.playerSearch.toLowerCase();
      tablePlayers = tablePlayers.filter((p) => p.name.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q) || p.teamAbbr.toLowerCase().includes(q));
    }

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
            <strong>${esc(game[game.possession].abbr)} DRIVE:</strong>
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

    // Clean, permanent Minimal Scoreboard Header with broadcast-native possession caret + tag
    const showPoss = game.status === 'LIVE';
    const possWord = FC.getBaseSport(game.sport) === 'baseball' ? 'AT BAT' : 'POSS';
    const scoreboardHtml = `
      <div class="matchup-banner sb-minimal">
        <div class="team-side away">
          <div class="team-badge" style="background:${game.away.color}">${esc(game.away.abbr)}</div>
          <div class="team-meta">
            <div class="team-name-row">
              <span class="team-city-name">${esc(game.away.city)} ${esc(game.away.name)}</span>
              <button class="star-btn ${awayFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.away.abbr}" title="Follow ${esc(game.away.name)}">
                ${starIcon(awayFollowed)}
              </button>
            </div>
            <span class="team-record">
              ${esc(game.away.record)}
              ${showPoss && game.possession === 'away' ? `<span class="poss-tag">${possWord}</span>` : ''}
            </span>
          </div>
          <div class="poss-score-wrap">
            <div class="team-big-score tabular ${state.lastScoreGameId === game.id && state.lastScoreSide === 'away' ? 'score-pop' : ''}">${game.away.score}</div>
            ${showPoss && game.possession === 'away' ? `<span class="poss-caret" title="${esc(game.away.name)} possession"></span>` : ''}
          </div>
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
          <div class="team-badge" style="background:${game.home.color}">${esc(game.home.abbr)}</div>
          <div class="team-meta">
            <div class="team-name-row">
              <span class="team-city-name">${esc(game.home.city)} ${esc(game.home.name)}</span>
              <button class="star-btn ${homeFollowed ? 'starred' : ''}" data-toggle-watch-team="${game.home.abbr}" title="Follow ${esc(game.home.name)}">
                ${starIcon(homeFollowed)}
              </button>
            </div>
            <span class="team-record">
              ${showPoss && game.possession === 'home' ? `<span class="poss-tag" style="margin-left:0; margin-right:4px;">${possWord}</span>` : ''}
              ${esc(game.home.record)}
            </span>
          </div>
          <div class="poss-score-wrap">
            <div class="team-big-score tabular ${state.lastScoreGameId === game.id && state.lastScoreSide === 'home' ? 'score-pop' : ''}">${game.home.score}</div>
            ${showPoss && game.possession === 'home' ? `<span class="poss-caret" title="${esc(game.home.name)} possession"></span>` : ''}
          </div>
        </div>
      </div>
    `;

    // Decluttered Team-Grouped Player Visual Quick-Pills Strip (clear team colors & badges, starred pinned first!)
    const sortTeamPlayers = (arr) => [...arr].sort((a, b) => {
      const aStar = watchedSet.has(a.id) ? 1 : 0;
      const bStar = watchedSet.has(b.id) ? 1 : 0;
      if (aStar !== bStar) return bStar - aStar;
      return (b.visualEvents?.length || 0) - (a.visualEvents?.length || 0);
    });
    const awayQuick = sortTeamPlayers(game.players.filter((p) => p.teamAbbr === game.away.abbr)).slice(0, 5);
    const homeQuick = sortTeamPlayers(game.players.filter((p) => p.teamAbbr === game.home.abbr)).slice(0, 5);

    const stageFocusPlayer = state.stagePlayerMapId
      ? game.players.find((pl) => pl.id === state.stagePlayerMapId)
      : null;

    const renderTeamPills = (team, list) => {
      if (!list.length) return '';
      return `
        <span class="stage-team-tag" style="background:${team.color}">${esc(team.abbr)}</span>
        ${list.map((pl) => {
          const isStar = watchedSet.has(pl.id);
          const isOn = stageFocusPlayer && stageFocusPlayer.id === pl.id;
          const evCnt = (pl.visualEvents || []).length;
          const shortName = pl.name.split(' ').length > 1 ? `${pl.name[0]}. ${pl.name.split(' ').slice(1).join(' ')}` : pl.name;
          return `
            <button class="stage-player-pill ${isOn ? 'active' : ''} ${isStar ? 'is-starred' : ''} ${evCnt === 0 ? 'no-vis' : ''}" style="--team-col:${team.color}" data-set-stage-player="${esc(pl.id)}" title="${esc(pl.name)} (${esc(team.abbr)} ${esc(pl.pos)})${evCnt ? ' — ' + evCnt + ' tracked events' : ' — no tracked shots yet'}">
              <span class="pill-team-dot" style="background:${team.color}"></span>
              ${isStar ? `<span class="pill-star">★</span>` : ''}
              <span>${esc(shortName)}</span>
              <span class="pill-pos">${evCnt > 0 ? evCnt : '—'}</span>
            </button>
          `;
        }).join('')}
      `;
    };

    const playerStripHtml = `
      <div class="player-stage-strip" role="tablist" aria-label="Stage view">
        <button class="stage-player-pill ${!stageFocusPlayer ? 'active' : ''}" data-set-stage-player="">
          Live Game
        </button>
        <span class="stage-strip-divider" aria-hidden="true"></span>
        ${renderTeamPills(game.away, awayQuick)}
        <span class="stage-strip-divider" aria-hidden="true"></span>
        ${renderTeamPills(game.home, homeQuick)}
      </div>
    `;

    const stageContentHtml = stageFocusPlayer
      ? `
        <div class="field-stage-wrap" style="padding:12px 14px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:8px;">
              <strong style="font-family:var(--font-display); font-size:17px; letter-spacing:0.04em; text-transform:uppercase;">
                ${esc(stageFocusPlayer.name)} (${esc(stageFocusPlayer.teamAbbr)} ${esc(stageFocusPlayer.pos)})
              </strong>
              <span style="font-size:12px; color:var(--text-secondary);">${esc(getPlayerSummaryLine(stageFocusPlayer))}</span>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
              <button class="seg-btn" data-open-player="${esc(stageFocusPlayer.id)}">Full Profile</button>
              <button class="seg-btn active" data-set-stage-player="">← Live Game</button>
            </div>
          </div>
          ${FC.renderPlayerAnalyticsChart(stageFocusPlayer, {
            theme: state.prefs.theme,
            filter: state.visFilter,
            selectedEventId: state.visSelectedEventId,
          })}
        </div>
      `
      : `
        <div class="field-stage-wrap">
          ${FC.renderArenaVisualizer(game, {
            overridePlay: displayPlay,
            isExplicitReplay: !!state.replayPlayId,
            nonce: state.animNonce,
            theme: state.prefs.theme,
          })}
        </div>
      `;

    return `
      <div class="cast-layout">
        <!-- LEFT MAIN STAGE -->
        <div class="cast-main-col">
          <section class="panel hero-cast-card">
            ${scoreboardHtml}
            ${playerStripHtml}
            ${stageContentHtml}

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
                <button class="btn-replay" id="replayAnimBtn" title="Replay play diagram">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                  Replay
                </button>
              </div>
            </div>

            ${driveBarHtml}
          </section>

          <!-- CUSTOMIZABLE GAME PLAYER STATS -->
          <section class="panel">
            <div class="panel-header">
              <div class="panel-title">
                <span>Player Metrics</span>
                <span class="panel-subtitle">${esc(game.away.abbr)} @ ${esc(game.home.abbr)} • Click row for Shot / Route Map</span>
              </div>
              <button class="seg-btn" data-open-customize="columns">⚙ Columns</button>
            </div>
            <div class="table-toolbar">
              <div class="filter-seg">
                <button class="seg-btn ${state.castPlayerFilter === 'all' ? 'active' : ''}" data-cast-player-filter="all">All (${game.players.length})</button>
                <button class="seg-btn ${state.castPlayerFilter === 'away' ? 'active' : ''}" data-cast-player-filter="away">${esc(game.away.abbr)}</button>
                <button class="seg-btn ${state.castPlayerFilter === 'home' ? 'active' : ''}" data-cast-player-filter="home">${esc(game.home.abbr)}</button>
                <button class="seg-btn ${state.castPlayerFilter === 'watched' ? 'active' : ''}" data-cast-player-filter="watched">★ Starred</button>
              </div>
              <input class="search-input" type="search" placeholder="Filter player or pos..." value="${esc(state.playerSearch)}" id="castPlayerSearchInput" />
            </div>
            ${renderPlayerTableHtml(state, tablePlayers, game.sport)}
          </section>
        </div>

        <!-- RIGHT SIDEBAR -->
        <div class="cast-side-col">
          ${renderFavoritesPanelHtml(state)}

          <!-- TEAM STATS & WIN PROBABILITY -->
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
                <span class="panel-subtitle">Click play to view</span>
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
                return `
                  <div class="pbp-item ${idx === 0 ? 'is-new' : ''} ${isWatched ? 'is-watched' : ''} ${pl.isScore ? 'is-score' : ''}" data-replay-play="${pl.id}">
                    <div class="pbp-clock tabular">${esc(pl.clock)}</div>
                    <div class="pbp-body">
                      <div class="pbp-top-line">
                        <span class="pbp-team-tag" style="background:${teamCol}">${esc(pl.teamAbbr)}</span>
                        <span style="font-size:10.5px; font-family:var(--font-mono); color:var(--text-muted);">${esc(pl.headline)}</span>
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

  // ==================== MULTI-CAST GRID VIEW ====================
  function renderMultiCastView(state) {
    const games = FC.getFilteredGames(state);

    return `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <div>
          <h2 style="font-family:var(--font-display); font-size:22px; letter-spacing:0.05em; text-transform:uppercase;">Multi-Cast Grid</h2>
          <p style="font-size:12px; color:var(--text-secondary);">Monitor multiple live arenas simultaneously across Pro &amp; College sports.</p>
        </div>
        <button class="seg-btn active" data-open-customize="teams">⚙ Active Sports</button>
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
                  <span>${esc(g.away.abbr)} ${g.away.score}</span>
                  <span style="color:var(--text-muted); font-size:13px;">@</span>
                  <span>${esc(g.home.abbr)} ${g.home.score}</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  ${rz ? `<span class="scorebug-rz">RED ZONE</span>` : `<span style="font-family:var(--font-mono); font-size:11px; color:var(--text-secondary);">${esc(FC.formatClock(g))}</span>`}
                  <button class="seg-btn active" data-focus-cast="${g.id}">Open →</button>
                </div>
              </div>
              <div class="field-stage-wrap" style="padding:8px 10px;">
                ${FC.renderArenaVisualizer(g, { compact: true, nonce: state.animNonce, theme: state.prefs.theme })}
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

  // ==================== FULL PLAYER STATS BOARD ====================
  function renderPlayerBoardView(state) {
    const sport = state.boardSport;
    const allPlayers = [];
    state.games.forEach((g) => {
      if (g.sport === sport) allPlayers.push(...g.players);
    });

    let filtered = allPlayers;
    if (state.boardWatchedOnly) filtered = filtered.filter((p) => state.prefs.watchedPlayerIds.includes(p.id));
    if (state.playerSearch.trim()) {
      const q = state.playerSearch.toLowerCase();
      filtered = filtered.filter((p) => p.name.toLowerCase().includes(q) || p.teamAbbr.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q));
    }

    return `
      <section class="panel">
        <div class="panel-header">
          <div class="panel-title">
            <span>Player Metrics Board</span>
            <span class="panel-subtitle">Sort by any advanced metric • Click any player for Shot / Route Charts</span>
          </div>
          <button class="seg-btn active" data-open-customize="columns">⚙ Columns</button>
        </div>
        <div class="table-toolbar">
          <div class="filter-seg">
            ${Object.keys(FC.SPORTS).map((sp) => `
              <button class="seg-btn ${sport === sp ? 'active' : ''}" data-board-sport="${sp}">${FC.SPORTS[sp].icon} ${sp}</button>
            `).join('')}
            <button class="seg-btn ${state.boardWatchedOnly ? 'active' : ''}" data-toggle-board-watched="1">★ Starred Only</button>
          </div>
          <input class="search-input" type="search" placeholder="Search player, team, pos..." value="${esc(state.playerSearch)}" id="boardPlayerSearchInput" />
        </div>
        ${renderPlayerTableHtml(state, filtered, sport, { tall: true })}
      </section>
    `;
  }

  // ==================== TEAM STATS CENTER ====================
  function renderTeamsCenterView(state) {
    const teamCards = [];
    FC.getFilteredGames(state).forEach((g) => {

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
          <h2 style="font-family:var(--font-display); font-size:22px; letter-spacing:0.05em; text-transform:uppercase;">Team Stats Center</h2>
          <p style="font-size:12px; color:var(--text-secondary);">Track customized live team metrics across every Pro &amp; College matchup.</p>
        </div>
        <div class="filter-seg">
          <button class="seg-btn ${!state.teamsFollowedOnly ? 'active' : ''}" data-teams-filter="all">All Teams</button>
          <button class="seg-btn ${state.teamsFollowedOnly ? 'active' : ''}" data-teams-filter="followed">★ Followed</button>
          <button class="seg-btn" data-open-customize="columns">⚙ Team Metrics</button>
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
                  <div class="team-badge" style="background:${team.color}; width:36px; height:36px; font-size:15px;">${esc(team.abbr)}</div>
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
        }).join('') : `<div class="panel empty-state">No followed teams match the current filter.</div>`}
      </div>
    `;
  }

  // ==================== PLAYER ANALYTICS SPOTLIGHT DRAWER ====================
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
      <div class="spotlight-hero">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div class="team-badge" style="background:${color}; width:48px; height:48px; font-size:20px;">#${esc(player.num)}</div>
            <div>
              <div style="font-family:var(--font-display); font-size:26px; font-weight:800; line-height:1;">${esc(player.name)}</div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">${esc(player.teamAbbr)} • ${esc(player.pos)} • ${esc(player.sport)} (${esc(game.away.abbr)} ${game.away.score} - ${game.home.score} ${esc(game.home.abbr)})</div>
            </div>
          </div>
          <button class="close-icon-btn" id="closeSpotlightBtn" aria-label="Close">✕</button>
        </div>

        <div style="display:flex; align-items:center; gap:8px; margin-top:14px; flex-wrap:wrap;">
          <button class="ctrl-btn ${isWatched ? 'ctrl-btn-highlight' : ''}" data-toggle-watch-player="${player.id}">
            ${starIcon(isWatched)} ${isWatched ? 'Starred Favorite' : 'Star Favorite Player'}
          </button>
          <button class="ctrl-btn ctrl-btn-accent" data-stage-fav-player="${game.id}:${player.id}">Pin Chart on Main Stage →</button>
        </div>
      </div>

      <div class="spotlight-kpis">
        ${schema.slice(0, 6).map((c, idx) => `
          <div class="team-kpi" style="${idx === 0 ? 'border-color:var(--accent-brand);' : ''}">
            <div class="team-kpi-val tabular" style="${idx === 0 ? 'color:var(--accent-brand); font-size:20px;' : ''}">${esc(c.fmt(player.stats[c.key] || 0))}</div>
            <div class="team-kpi-lbl">${esc(c.label)}</div>
          </div>
        `).join('')}
      </div>

      <div style="padding:0 20px 16px;">
        <div class="section-label">
          ${FC.getBaseSport(player.sport) === 'football'
            ? 'Route Map: Air Pass (┄), Catch Spot (○), YAC Arrow (▸) & Drops (✕)'
            : FC.getBaseSport(player.sport) === 'basketball'
              ? 'Half-Court X & O Shot Chart & Efficiency Splits'
              : 'Player Spatial Chart'}
        </div>
        ${FC.renderPlayerAnalyticsChart(player, {
          theme: state.prefs.theme,
          filter: state.visFilter,
          selectedEventId: state.visSelectedEventId,
        })}
      </div>

      <div style="padding:0 20px 20px; flex:1;">
        <div class="section-label">Player Play Log (${player.plays.length})</div>
        <div class="panel" style="border-radius:8px;">
          ${player.plays.length ? player.plays.map((pl) => `
            <div class="pbp-item" data-replay-play="${pl.id}" data-focus-cast="${game.id}">
              <div class="pbp-clock tabular">${esc(pl.clock)}</div>
              <div class="pbp-body">
                <div class="pbp-text">${esc(pl.description)}</div>
              </div>
            </div>
          `).join('') : `<div class="empty-state">Click any play in the game feed or wait for live activity involving ${esc(player.name)}.</div>`}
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
                    <span class="player-meta">${esc(p.sport)} • ${esc(p.pos)} • ${esc(getPlayerSummaryLine(p))}</span>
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
        <div class="section-label">Active Sports</div>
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

        <div class="section-label">Followed Teams</div>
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
            <button class="seg-btn ${sp === k ? 'active' : ''}" data-custom-col-sport="${k}">${FC.SPORTS[k].icon} ${k}</button>
          `).join('')}
        </div>

        <div class="section-label">${sp} Player Stat Columns</div>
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

        <div class="section-label">${sp} Team Comparison Metrics</div>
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

        <div class="section-label">Live Alerts</div>
        <div class="chip-grid">
          <button class="toggle-chip ${state.prefs.alertsEnabled ? 'selected' : ''}" data-toggle-pref="alertsEnabled">
            <span>Starred Player Big-Play Alerts</span>
            <span>${state.prefs.alertsEnabled ? 'ON' : 'OFF'}</span>
          </button>
          <button class="toggle-chip ${state.prefs.autoSwitchBigPlay ? 'selected' : ''}" data-toggle-pref="autoSwitchBigPlay">
            <span>Auto-Jump on Starred Player Scoring Play</span>
            <span>${state.prefs.autoSwitchBigPlay ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      `;
    }

    modal.innerHTML = `
      <div class="modal-header">
        <div>
          <h3 style="font-family:var(--font-display); font-size:21px; letter-spacing:0.05em; text-transform:uppercase;">Customize PulseCast</h3>
          <div style="font-size:12px; color:var(--text-secondary);">Choose favorite players, teams, sports, stat columns &amp; UI theme — saved automatically.</div>
        </div>
        <button class="close-icon-btn" id="closeCustomizeBtn" aria-label="Close">✕</button>
      </div>
      <div class="modal-tabs">
        <button class="modal-tab ${tab === 'players' ? 'active' : ''}" data-custom-tab="players">★ Favorite Players (${state.prefs.watchedPlayerIds.length})</button>
        <button class="modal-tab ${tab === 'teams' ? 'active' : ''}" data-custom-tab="teams">🛡 Sports &amp; Teams (${state.prefs.watchedTeamAbbrs.length})</button>
        <button class="modal-tab ${tab === 'columns' ? 'active' : ''}" data-custom-tab="columns">📊 Stat Columns</button>
        <button class="modal-tab ${tab === 'prefs' ? 'active' : ''}" data-custom-tab="prefs">🎨 Theme &amp; Alerts</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-footer">
        <button class="ctrl-btn" id="resetPrefsBtn">Reset Defaults</button>
        <button class="btn-customize" id="doneCustomizeBtn">Done</button>
      </div>
    `;
  };

  // ==================== WORKSPACE ROUTER ====================
  FC.renderWorkspace = function (state) {
    const ws = document.getElementById('workspace');
    if (state.view === 'cast') ws.innerHTML = renderCastView(state);
    else if (state.view === 'multicast') ws.innerHTML = renderMultiCastView(state);
    else if (state.view === 'players') ws.innerHTML = renderPlayerBoardView(state);
    else if (state.view === 'teams') ws.innerHTML = renderTeamsCenterView(state);
  };

  FC.showToast = function (title, subtitle, tag, onClick) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const card = document.createElement('div');
    card.className = 'toast-card';
    card.innerHTML = `
      <div class="toast-points">${esc(tag || '★')}</div>
      <div style="min-width:0; flex:1;">
        <div style="font-weight:700; font-size:12.5px;">${esc(title)}</div>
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
    }, 4000);
  };
})(window.FantasyCast);
