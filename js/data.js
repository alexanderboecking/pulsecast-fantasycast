/* ==========================================================================
   PULSECAST — Multi-Sport (Pro + College) Data, Schemas, Visual Presets
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  FC.SPORTS = {
    NFL: { id: 'NFL', name: 'Pro Football', short: 'NFL', icon: '🏈', level: 'PRO', periodLabel: 'Q', baseSport: 'football' },
    NCAAF: { id: 'NCAAF', name: 'College Football', short: 'NCAAF', icon: '🏟️', level: 'COLLEGE', periodLabel: 'Q', baseSport: 'football' },
    NBA: { id: 'NBA', name: 'Pro Basketball', short: 'NBA', icon: '🏀', level: 'PRO', periodLabel: 'Q', baseSport: 'basketball' },
    NCAAM: { id: 'NCAAM', name: 'College Basketball', short: 'NCAAM', icon: '🎓', level: 'COLLEGE', periodLabel: 'H', baseSport: 'basketball' },
    MLB: { id: 'MLB', name: 'Baseball', short: 'MLB', icon: '⚾', level: 'PRO', periodLabel: 'INN', baseSport: 'baseball' },
    NHL: { id: 'NHL', name: 'Hockey', short: 'NHL', icon: '🏒', level: 'PRO', periodLabel: 'P', baseSport: 'hockey' },
  };

  FC.SCORING_FORMATS = {
    PPR: { id: 'PPR', label: 'Full PPR', recPts: 1.0 },
    HALF_PPR: { id: 'HALF_PPR', label: 'Half PPR', recPts: 0.5 },
    STANDARD: { id: 'STANDARD', label: 'Standard', recPts: 0.0 },
  };

  FC.THEMES = {
    broadcast: { id: 'broadcast', name: 'Broadcast Dark', short: 'Broadcast', desc: 'Deep obsidian studio & high contrast', metaColor: '#080b10' },
    editorial: { id: 'editorial', name: 'Streamlined Light', short: 'Streamlined', desc: 'Crisp white canvas, straight gray lines', metaColor: '#ffffff' },
    twilight: { id: 'twilight', name: 'Twilight Slate', short: 'Twilight', desc: 'Mid-tone steel slate & sharp cyan accents', metaColor: '#1a2332' },
  };

  FC.VISUAL_PRESETS = {
    arenaStyle: [
      { id: 'analytic', name: 'Tactical Analytic', desc: 'Clean matte film-room graphics, zero arcade flash' },
      { id: 'chalkboard', name: 'Chalkboard X & O', desc: 'Minimalist coach schematic with sharp X & O vectors' },
      { id: 'broadcast', name: 'Broadcast Live', desc: 'Full ESPN-style stadium turf, glow & celebrations' },
    ],
    scoreboardStyle: [
      { id: 'minimal', name: 'Minimal Wire', desc: 'Clean flat lines, sharp typography, no tint' },
      { id: 'compact', name: 'Compact Bar', desc: 'Single-row ultra-lean score strip' },
      { id: 'broadcast', name: 'Broadcast Banner', desc: 'Full team-tinted matchup header' },
    ],
    animIntensity: [
      { id: 'subtle', name: 'Subtle', desc: 'Crisp vector draws, no strobe or bounce' },
      { id: 'full', name: 'Full Motion', desc: 'Flying ball arcs, bursts & celebrations' },
      { id: 'static', name: 'Static', desc: 'Instant crisp tactical diagram, zero motion' },
    ],
  };

  const FOOTBALL_PLAYER_SCHEMA = [
    { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
    { key: 'passYds', label: 'Pass Yards', short: 'P-YDS', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'passTd', label: 'Pass TDs', short: 'P-TD', defaultOn: false, fmt: (v) => v },
    { key: 'rushYds', label: 'Rush Yards', short: 'R-YDS', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'rec', label: 'Receptions', short: 'REC', defaultOn: true, fmt: (v) => v },
    { key: 'recYds', label: 'Rec Yards', short: 'REC-Y', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'tgt', label: 'Targets', short: 'TGT', defaultOn: true, fmt: (v) => v },
    { key: 'yac', label: 'Yards After Catch', short: 'YAC', defaultOn: false, fmt: (v) => Math.round(v) },
    { key: 'drops', label: 'Drops', short: 'DRP', defaultOn: false, fmt: (v) => v },
    { key: 'td', label: 'Total TDs', short: 'TD', defaultOn: true, fmt: (v) => v },
    { key: 'airYds', label: 'Air Yards', short: 'AIR', defaultOn: false, fmt: (v) => Math.round(v) },
    { key: 'int', label: 'Interceptions', short: 'INT', defaultOn: false, fmt: (v) => v },
  ];

  const BASKETBALL_PLAYER_SCHEMA = [
    { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
    { key: 'pts', label: 'Points', short: 'PTS', defaultOn: true, fmt: (v) => v },
    { key: 'reb', label: 'Rebounds', short: 'REB', defaultOn: true, fmt: (v) => v },
    { key: 'ast', label: 'Assists', short: 'AST', defaultOn: true, fmt: (v) => v },
    { key: 'stl', label: 'Steals', short: 'STL', defaultOn: true, fmt: (v) => v },
    { key: 'blk', label: 'Blocks', short: 'BLK', defaultOn: true, fmt: (v) => v },
    { key: 'tpm', label: '3-Pointers Made', short: '3PM', defaultOn: true, fmt: (v) => v },
    { key: 'fgPct', label: 'FG %', short: 'FG%', defaultOn: false, fmt: (v) => v.toFixed(0) + '%' },
    { key: 'tov', label: 'Turnovers', short: 'TOV', defaultOn: false, fmt: (v) => v },
  ];

  FC.PLAYER_STAT_SCHEMAS = {
    NFL: FOOTBALL_PLAYER_SCHEMA,
    NCAAF: FOOTBALL_PLAYER_SCHEMA,
    NBA: BASKETBALL_PLAYER_SCHEMA,
    NCAAM: BASKETBALL_PLAYER_SCHEMA,
    MLB: [
      { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
      { key: 'hits', label: 'Hits', short: 'H', defaultOn: true, fmt: (v) => v },
      { key: 'ab', label: 'At Bats', short: 'AB', defaultOn: true, fmt: (v) => v },
      { key: 'hr', label: 'Home Runs', short: 'HR', defaultOn: true, fmt: (v) => v },
      { key: 'rbi', label: 'RBIs', short: 'RBI', defaultOn: true, fmt: (v) => v },
      { key: 'runs', label: 'Runs', short: 'R', defaultOn: true, fmt: (v) => v },
      { key: 'bb', label: 'Walks', short: 'BB', defaultOn: false, fmt: (v) => v },
      { key: 'so', label: 'Strikeouts', short: 'K', defaultOn: true, fmt: (v) => v },
      { key: 'exitVelo', label: 'Max Exit Velo', short: 'EV', defaultOn: false, fmt: (v) => v ? v + ' mph' : '—' },
    ],
    NHL: [
      { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
      { key: 'goals', label: 'Goals', short: 'G', defaultOn: true, fmt: (v) => v },
      { key: 'assists', label: 'Assists', short: 'A', defaultOn: true, fmt: (v) => v },
      { key: 'pts', label: 'Points', short: 'PTS', defaultOn: true, fmt: (v) => v },
      { key: 'sog', label: 'Shots on Goal', short: 'SOG', defaultOn: true, fmt: (v) => v },
      { key: 'hits', label: 'Hits', short: 'HIT', defaultOn: true, fmt: (v) => v },
      { key: 'saves', label: 'Goalie Saves', short: 'SV', defaultOn: true, fmt: (v) => v },
      { key: 'blk', label: 'Blocked Shots', short: 'BLK', defaultOn: false, fmt: (v) => v },
    ],
  };

  const FOOTBALL_TEAM_SCHEMA = [
    { key: 'totalYds', label: 'Total Yards', defaultOn: true, fmt: (v) => v },
    { key: 'passYds', label: 'Passing Yards', defaultOn: true, fmt: (v) => v },
    { key: 'rushYds', label: 'Rushing Yards', defaultOn: true, fmt: (v) => v },
    { key: 'firstDowns', label: '1st Downs', defaultOn: true, fmt: (v) => v },
    { key: 'thirdDownPct', label: '3rd Down %', defaultOn: true, fmt: (v) => v + '%' },
    { key: 'turnovers', label: 'Turnovers', defaultOn: true, fmt: (v) => v },
    { key: 'sacks', label: 'Sacks By Def', defaultOn: false, fmt: (v) => v },
    { key: 'redZoneTd', label: 'Red Zone TDs', defaultOn: false, fmt: (v) => v },
  ];

  const BASKETBALL_TEAM_SCHEMA = [
    { key: 'fgPct', label: 'Field Goal %', defaultOn: true, fmt: (v) => v.toFixed(1) + '%' },
    { key: 'tpMade', label: '3-Pointers Made', defaultOn: true, fmt: (v) => v },
    { key: 'rebounds', label: 'Rebounds', defaultOn: true, fmt: (v) => v },
    { key: 'assists', label: 'Assists', defaultOn: true, fmt: (v) => v },
    { key: 'fastBreakPts', label: 'Fast Break Pts', defaultOn: true, fmt: (v) => v },
    { key: 'turnovers', label: 'Turnovers', defaultOn: true, fmt: (v) => v },
    { key: 'blocks', label: 'Blocks', defaultOn: false, fmt: (v) => v },
  ];

  FC.TEAM_STAT_SCHEMAS = {
    NFL: FOOTBALL_TEAM_SCHEMA,
    NCAAF: FOOTBALL_TEAM_SCHEMA,
    NBA: BASKETBALL_TEAM_SCHEMA,
    NCAAM: BASKETBALL_TEAM_SCHEMA,
    MLB: [
      { key: 'hits', label: 'Hits', defaultOn: true, fmt: (v) => v },
      { key: 'homeRuns', label: 'Home Runs', defaultOn: true, fmt: (v) => v },
      { key: 'strikeouts', label: 'Pitcher Ks', defaultOn: true, fmt: (v) => v },
      { key: 'walks', label: 'Walks', defaultOn: true, fmt: (v) => v },
      { key: 'lob', label: 'Left On Base', defaultOn: true, fmt: (v) => v },
      { key: 'hardHit', label: 'Hard-Hit Balls', defaultOn: false, fmt: (v) => v },
    ],
    NHL: [
      { key: 'sog', label: 'Shots on Goal', defaultOn: true, fmt: (v) => v },
      { key: 'hits', label: 'Hits', defaultOn: true, fmt: (v) => v },
      { key: 'faceoffPct', label: 'Faceoff %', defaultOn: true, fmt: (v) => v + '%' },
      { key: 'saves', label: 'Saves', defaultOn: true, fmt: (v) => v },
      { key: 'ppGoals', label: 'Power Play Goals', defaultOn: true, fmt: (v) => v },
      { key: 'blockedShots', label: 'Blocked Shots', defaultOn: false, fmt: (v) => v },
    ],
  };

  FC.getBaseSport = function (sportId) {
    return (FC.SPORTS[sportId] && FC.SPORTS[sportId].baseSport) || 'football';
  };

  FC.calcFantasyPoints = function (player, scoringFormat) {
    const fmt = FC.SCORING_FORMATS[scoringFormat] || FC.SCORING_FORMATS.PPR;
    const s = player.stats;
    const base = FC.getBaseSport(player.sport);
    if (base === 'football') {
      const pass = (s.passYds || 0) * 0.04 + (s.passTd || 0) * 4 - (s.int || 0) * 2;
      const rush = (s.rushYds || 0) * 0.1 + (s.rushTd || 0) * 6;
      const rec = (s.rec || 0) * fmt.recPts + (s.recYds || 0) * 0.1 + (s.recTd || 0) * 6;
      return Math.round((pass + rush + rec) * 10) / 10;
    }
    if (base === 'basketball') {
      const pts = (s.pts || 0) * 1 + (s.reb || 0) * 1.2 + (s.ast || 0) * 1.5 + (s.stl || 0) * 3 + (s.blk || 0) * 3 + (s.tpm || 0) * 0.5 - (s.tov || 0) * 1;
      return Math.round(pts * 10) / 10;
    }
    if (base === 'baseball') {
      const hitPts = (s.hits || 0) * 3 + (s.hr || 0) * 6 + (s.rbi || 0) * 2 + (s.runs || 0) * 2 + (s.bb || 0) * 1.5;
      const pitchPts = player.pos === 'P' ? (s.so || 0) * 2.5 - (s.er || 0) * 2 : -(s.so || 0) * 0.5;
      return Math.round((hitPts + pitchPts) * 10) / 10;
    }
    if (base === 'hockey') {
      const skater = (s.goals || 0) * 6 + (s.assists || 0) * 4 + (s.sog || 0) * 0.9 + (s.hits || 0) * 0.5 + (s.blk || 0) * 0.5;
      const goalie = (s.saves || 0) * 0.6;
      return Math.round((skater + goalie) * 10) / 10;
    }
    return 0;
  };

  // Seed realistic per-player spatial events so advanced visuals (WR catch+YAC+drop maps,
  // NBA/NCAAM X's & O's shot charts, MLB spray charts, NHL shot maps) are immediately rich!
  function seedVisualEvents(player) {
    const base = FC.getBaseSport(player.sport);
    const seed = Math.abs(player.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 13, 7));
    const events = [];

    if (base === 'football') {
      const routes = ['Slant', 'Post', 'Out', 'Dig', 'Corner', 'Flat', 'Go', 'Cross'];
      const recCount = player.stats.rec || 0;
      const tgtCount = Math.max(recCount, player.stats.tgt || 0);
      const dropCount = player.stats.drops || (tgtCount > recCount ? 1 : 0);

      if (tgtCount > 0) {
        const avgYds = recCount > 0 ? Math.max(6, Math.round((player.stats.recYds || 40) / recCount)) : 12;
        for (let i = 0; i < Math.min(tgtCount, 9); i++) {
          const isCatch = i < recCount;
          const isDrop = !isCatch && (i - recCount) < dropCount;
          const isTd = isCatch && i === 0 && (player.stats.recTd || 0) > 0;
          const los = isTd ? Math.max(58, 100 - avgYds - 6) : 22 + ((seed + i * 17) % 52);
          const airYds = isTd ? Math.max(6, Math.round((100 - los) * 0.7)) : Math.max(3, Math.round(avgYds * (0.45 + ((seed + i * 7) % 40) / 100)));
          const yacYds = isCatch ? (isTd ? Math.max(0, 100 - (los + airYds)) : Math.max(1, avgYds - airYds + ((i % 3) * 2))) : 0;
          const catchYard = Math.min(99, los + airYds);
          const endYard = isTd ? 100 : Math.min(99, catchYard + yacYds);
          const catchY = 16 + ((seed + i * 29) % 68);
          const endY = Math.max(10, Math.min(90, catchY + (i % 2 === 0 ? -9 : 11)));
          const route = routes[(seed + i) % routes.length];

          events.push({
            id: `${player.id}-ev-${i}`,
            kind: 'target',
            outcome: isTd ? 'td' : isCatch ? 'catch' : isDrop ? 'drop' : 'incomplete',
            losYard: los,
            catchYard,
            catchY,
            endYard: isCatch ? endYard : catchYard,
            endY: isCatch ? endY : catchY,
            airYds,
            yacYds,
            totalYds: isCatch ? (endYard - los) : 0,
            route,
            clock: `Q${1 + (i % 3)} ${12 - (i % 9)}:${15 + ((i * 7) % 40)}`,
            desc: isTd
              ? `${route} route — caught at ${catchYard} yd line (+${airYds} air), ${yacYds} YAC into end zone for TD!`
              : isCatch
                ? `${route} route — caught (+${airYds} air), ran +${yacYds} YAC, tackled at ${endYard} yd line (+${endYard - los} yds).`
                : isDrop
                  ? `${route} route — targeted ${airYds} yds downfield, DROPPED in coverage.`
                  : `${route} route — targeted ${airYds} yds downfield, pass broken up (incomplete).`,
          });
        }
      } else if (player.pos === 'QB' || (player.stats.rushYds || 0) > 15) {
        const count = player.pos === 'QB' ? 6 : 5;
        for (let i = 0; i < count; i++) {
          const isPass = player.pos === 'QB' && i < 5;
          const los = 24 + ((seed + i * 13) % 50);
          const gain = isPass ? 8 + ((seed + i * 9) % 24) : 4 + ((seed + i * 7) % 14);
          const isInc = isPass && i === 4;
          const isTd = i === 0 && (player.stats.td || 0) > 0;
          const catchYard = isTd ? 100 : Math.min(98, los + gain);
          const catchY = 18 + ((seed + i * 23) % 64);
          events.push({
            id: `${player.id}-ev-${i}`,
            kind: isPass ? 'target' : 'rush',
            outcome: isTd ? 'td' : isInc ? 'incomplete' : isPass ? 'catch' : 'rush',
            losYard: los,
            catchYard,
            catchY,
            endYard: catchYard,
            endY: catchY,
            airYds: isPass ? Math.round(gain * 0.72) : 0,
            yacYds: isPass ? Math.round(gain * 0.28) : gain,
            totalYds: isInc ? 0 : gain,
            route: isPass ? routes[(seed + i) % routes.length] : 'Rush',
            clock: `Q${1 + (i % 3)} ${11 - i}:${20 + i * 5}`,
            desc: isPass
              ? (isInc ? `Pass incomplete ${gain} yds downfield.` : `Completed pass +${gain} yds${isTd ? ' for TD!' : '.'}`)
              : `Rush attempt for +${gain} yds${isTd ? ' TD!' : '.'}`,
          });
        }
      }
    } else if (base === 'basketball') {
      const fga = Math.min(14, Math.max(4, player.stats.fga || 8));
      const fgm = Math.min(fga, player.stats.fgm || Math.round(fga * 0.5));
      const tpm = Math.min(fgm, player.stats.tpm || 1);
      const zones = [
        { name: 'Left Corner 3', x: 10, y: 14, pts: 3 },
        { name: 'Right Corner 3', x: 90, y: 14, pts: 3 },
        { name: 'Left Wing 3', x: 20, y: 46, pts: 3 },
        { name: 'Top of Key 3', x: 50, y: 58, pts: 3 },
        { name: 'Right Wing 3', x: 80, y: 46, pts: 3 },
        { name: 'Paint / Rim', x: 46, y: 16, pts: 2 },
        { name: 'Restricted Area', x: 54, y: 15, pts: 2 },
        { name: 'Left Elbow Mid', x: 34, y: 34, pts: 2 },
        { name: 'Right Elbow Mid', x: 66, y: 34, pts: 2 },
        { name: 'Floater Lane', x: 50, y: 26, pts: 2 },
      ];
      for (let i = 0; i < fga; i++) {
        const made = i < fgm;
        const isThree = made ? i < tpm : (i % 3 === 0);
        const pool = zones.filter((z) => z.pts === (isThree ? 3 : 2));
        const z = pool[(seed + i) % pool.length];
        const jx = ((seed + i * 17) % 9) - 4;
        const jy = ((seed + i * 11) % 7) - 3;
        events.push({
          id: `${player.id}-shot-${i}`,
          kind: 'shot',
          made,
          pts: z.pts,
          zone: z.name,
          x: Math.max(6, Math.min(94, z.x + jx)),
          y: Math.max(9, Math.min(72, z.y + jy)),
          clock: `${FC.SPORTS[player.sport].periodLabel}${1 + (i % 2)} ${10 - (i % 8)}:${12 + (i * 4) % 45}`,
          desc: `${made ? 'MADE' : 'MISSED'} ${z.pts}PT from ${z.name}`,
        });
      }
    } else if (base === 'baseball') {
      const count = player.pos === 'P' ? 10 : Math.max(3, player.stats.ab || 3);
      for (let i = 0; i < count; i++) {
        if (player.pos === 'P') {
          const isK = i < Math.min(6, player.stats.so || 4);
          events.push({
            id: `${player.id}-p-${i}`,
            kind: 'pitch',
            outcome: isK ? 'strike' : i % 3 === 0 ? 'ball' : 'inplay',
            x: isK ? 26 + ((seed + i * 19) % 48) : (i % 2 === 0 ? 12 : 88),
            y: isK ? 24 + ((seed + i * 23) % 52) : 45,
            speed: 86 + ((seed + i * 5) % 14),
            pitchType: ['4-Seam', 'Slider', 'Curve', 'Changeup'][i % 4],
            desc: `${isK ? 'Strikeout pitch' : 'Pitch'} (${86 + ((seed + i * 5) % 14)} mph)`,
          });
        } else {
          const isHr = i < (player.stats.hr || 0);
          const isHit = i < (player.stats.hits || 0);
          events.push({
            id: `${player.id}-b-${i}`,
            kind: 'batted',
            outcome: isHr ? 'hr' : isHit ? 'hit' : 'out',
            landX: 18 + ((seed + i * 27) % 64),
            landY: isHr ? 12 : isHit ? 34 + (i * 8) : 46 + (i * 6),
            ev: isHr ? 112 : isHit ? 101 : 86,
            dist: isHr ? 426 : isHit ? 285 : 220,
            desc: isHr ? 'Home Run (112 mph • 426 ft)' : isHit ? 'Base Hit (101 mph)' : 'Out in play',
          });
        }
      }
    } else if (base === 'hockey') {
      const sog = Math.max(3, player.stats.sog || 4);
      const g = player.stats.goals || 0;
      for (let i = 0; i < Math.min(8, sog); i++) {
        const isGoal = i < g;
        events.push({
          id: `${player.id}-nhl-${i}`,
          kind: 'shot',
          outcome: isGoal ? 'goal' : 'save',
          x: 64 + ((seed + i * 11) % 24),
          y: 24 + ((seed + i * 19) % 52),
          desc: isGoal ? 'GOAL from attacking zone!' : 'Shot on goal (saved)',
        });
      }
    }
    return events;
  }

  function makePlayer(id, name, num, pos, teamAbbr, sport, initialStats) {
    const p = {
      id,
      name,
      num,
      pos,
      teamAbbr,
      sport,
      stats: Object.assign({ fpts: 0, yac: 0, drops: 0 }, initialStats),
      lastDelta: 0,
      lastPlayAt: 0,
      fptsHistory: [],
      plays: [],
      visualEvents: [],
    };
    p.stats.fpts = FC.calcFantasyPoints(p, 'PPR');
    p.fptsHistory.push(p.stats.fpts);
    p.visualEvents = seedVisualEvents(p);
    return p;
  }

  FC.seedVisualEventsForPlayer = seedVisualEvents;

  FC.createInitialState = function () {
    const games = [
      // ==================== NFL GAME 1: BUF @ KC ====================
      {
        id: 'nfl-buf-kc',
        sport: 'NFL',
        status: 'LIVE',
        period: 3,
        clockSec: 582,
        away: {
          abbr: 'BUF', city: 'Buffalo', name: 'Bills', record: '12-3',
          color: '#00539B', color2: '#C60C30', score: 21,
          stats: { totalYds: 294, passYds: 218, rushYds: 76, firstDowns: 16, thirdDownPct: 55, turnovers: 0, sacks: 2, redZoneTd: 2 },
        },
        home: {
          abbr: 'KC', city: 'Kansas City', name: 'Chiefs', record: '13-2',
          color: '#E31837', color2: '#FFB612', score: 24,
          stats: { totalYds: 312, passYds: 239, rushYds: 73, firstDowns: 18, thirdDownPct: 60, turnovers: 1, sacks: 1, redZoneTd: 3 },
        },
        possession: 'away',
        ballOn: 64,
        down: 2,
        yardsToGo: 7,
        firstDownLine: 71,
        drivePlays: [
          { type: 'rush', yds: 8, text: 'J. Cook rush +8', result: 'gain', from: 25, to: 33 },
          { type: 'pass', yds: 19, text: 'J. Allen → K. Shakir +19', result: 'gain', from: 33, to: 52 },
          { type: 'pass', yds: 9, text: 'J. Allen → D. Kincaid +9', result: 'gain', from: 52, to: 61 },
          { type: 'rush', yds: 3, text: 'J. Cook rush +3', result: 'gain', from: 61, to: 64 },
        ],
        driveStart: 25,
        winProbHome: 56,
        winProbHistory: [50, 54, 48, 61, 58, 52, 60, 56],
        lastPlay: {
          id: 'init-nfl-1', sport: 'NFL', kind: 'pass', result: 'complete', teamSide: 'away', teamAbbr: 'BUF',
          clock: 'Q3 9:58', yards: 19, airYds: 12, yacYds: 7, fromYard: 45, catchYard: 57, toYard: 64,
          qbY: 50, targetY: 28, yacY: 22, headline: '+19 YDS • COMPLETE',
          description: 'J. Allen hits K. Shakir at the KC 43 (+12 air), +7 YAC to the KC 36.',
          primaryPlayerId: 'nfl-shakir', secondaryPlayerId: 'nfl-allen',
          fptsAwarded: [{ playerId: 'nfl-shakir', name: 'Khalil Shakir', delta: 2.9 }, { playerId: 'nfl-allen', name: 'Josh Allen', delta: 0.8 }],
          isScore: false, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nfl-allen', 'Josh Allen', '17', 'QB', 'BUF', 'NFL', { passYds: 218, passTd: 2, rushYds: 38, rushTd: 1, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 162, yac: 0, drops: 0, int: 0 }),
          makePlayer('nfl-cook', 'James Cook', '4', 'RB', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 54, rushTd: 0, rec: 3, recYds: 28, recTd: 0, tgt: 4, td: 0, airYds: 6, yac: 22, drops: 0, int: 0 }),
          makePlayer('nfl-shakir', 'Khalil Shakir', '10', 'WR', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 6, recYds: 92, recTd: 1, tgt: 8, td: 1, airYds: 58, yac: 34, drops: 1, int: 0 }),
          makePlayer('nfl-kincaid', 'Dalton Kincaid', '86', 'TE', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 5, recYds: 64, recTd: 1, tgt: 6, td: 1, airYds: 44, yac: 20, drops: 0, int: 0 }),
          makePlayer('nfl-mahomes', 'Patrick Mahomes', '15', 'QB', 'KC', 'NFL', { passYds: 239, passTd: 3, rushYds: 21, rushTd: 0, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 175, yac: 0, drops: 0, int: 1 }),
          makePlayer('nfl-pacheco', 'Isiah Pacheco', '10', 'RB', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 62, rushTd: 0, rec: 2, recYds: 19, recTd: 0, tgt: 2, td: 0, airYds: 4, yac: 15, drops: 0, int: 0 }),
          makePlayer('nfl-kelce', 'Travis Kelce', '87', 'TE', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 7, recYds: 86, recTd: 1, tgt: 9, td: 1, airYds: 52, yac: 34, drops: 1, int: 0 }),
          makePlayer('nfl-worthy', 'Xavier Worthy', '1', 'WR', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 14, rushTd: 0, rec: 4, recYds: 94, recTd: 2, tgt: 7, td: 2, airYds: 66, yac: 28, drops: 1, int: 0 }),
        ],
      },

      // ==================== NCAAF COLLEGE FOOTBALL: #1 ORE @ #3 OSU ====================
      {
        id: 'ncaaf-ore-osu',
        sport: 'NCAAF',
        status: 'LIVE',
        period: 3,
        clockSec: 470,
        away: {
          abbr: 'ORE', city: '#1 Oregon', name: 'Ducks', record: '13-0',
          color: '#154733', color2: '#FEE123', score: 24,
          stats: { totalYds: 338, passYds: 234, rushYds: 104, firstDowns: 19, thirdDownPct: 58, turnovers: 0, sacks: 2, redZoneTd: 3 },
        },
        home: {
          abbr: 'OSU', city: '#3 Ohio State', name: 'Buckeyes', record: '11-2',
          color: '#BB0000', color2: '#666666', score: 27,
          stats: { totalYds: 356, passYds: 248, rushYds: 108, firstDowns: 20, thirdDownPct: 62, turnovers: 1, sacks: 2, redZoneTd: 3 },
        },
        possession: 'home',
        ballOn: 28,
        down: 1,
        yardsToGo: 10,
        firstDownLine: 18,
        drivePlays: [
          { type: 'rush', yds: 14, text: 'T. Henderson rush +14', result: 'gain', from: 66, to: 52 },
          { type: 'pass', yds: 24, text: 'W. Howard → J. Smith +24', result: 'gain', from: 52, to: 28 },
        ],
        driveStart: 66,
        winProbHome: 61,
        winProbHistory: [48, 52, 57, 51, 56, 61],
        lastPlay: {
          id: 'init-ncaaf-1', sport: 'NCAAF', kind: 'pass', result: 'complete', teamSide: 'home', teamAbbr: 'OSU',
          clock: 'Q3 8:04', yards: 24, airYds: 16, yacYds: 8, fromYard: 52, catchYard: 36, toYard: 28,
          qbY: 50, targetY: 24, yacY: 18, headline: '+24 YDS • BIG PLAY',
          description: 'W. Howard fires a post route to J. Smith (+16 air, +8 YAC) down to the Oregon 28!',
          primaryPlayerId: 'cfb-smith', secondaryPlayerId: 'cfb-howard',
          fptsAwarded: [{ playerId: 'cfb-smith', name: 'Jeremiah Smith', delta: 3.4 }, { playerId: 'cfb-howard', name: 'Will Howard', delta: 1.0 }],
          isScore: false, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('cfb-gabriel', 'Dillon Gabriel', '8', 'QB', 'ORE', 'NCAAF', { passYds: 234, passTd: 2, rushYds: 29, rushTd: 1, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 168, yac: 0, drops: 0, int: 0 }),
          makePlayer('cfb-james', 'Jordan James', '20', 'RB', 'ORE', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 75, rushTd: 0, rec: 3, recYds: 26, recTd: 0, tgt: 4, td: 0, airYds: 5, yac: 21, drops: 0, int: 0 }),
          makePlayer('cfb-tez', 'Tez Johnson', '15', 'WR', 'ORE', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 7, recYds: 108, recTd: 1, tgt: 9, td: 1, airYds: 62, yac: 46, drops: 1, int: 0 }),
          makePlayer('cfb-stewart', 'Evan Stewart', '7', 'WR', 'ORE', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 5, recYds: 78, recTd: 1, tgt: 7, td: 1, airYds: 55, yac: 23, drops: 1, int: 0 }),
          makePlayer('cfb-howard', 'Will Howard', '18', 'QB', 'OSU', 'NCAAF', { passYds: 248, passTd: 2, rushYds: 31, rushTd: 1, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 184, yac: 0, drops: 0, int: 1 }),
          makePlayer('cfb-henderson', 'TreVeyon Henderson', '32', 'RB', 'OSU', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 77, rushTd: 1, rec: 2, recYds: 22, recTd: 0, tgt: 3, td: 1, airYds: 4, yac: 18, drops: 0, int: 0 }),
          makePlayer('cfb-smith', 'Jeremiah Smith', '4', 'WR', 'OSU', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 6, recYds: 124, recTd: 2, tgt: 8, td: 2, airYds: 82, yac: 42, drops: 0, int: 0 }),
          makePlayer('cfb-egbuka', 'Emeka Egbuka', '2', 'WR', 'OSU', 'NCAAF', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 5, recYds: 74, recTd: 0, tgt: 7, td: 0, airYds: 48, yac: 26, drops: 1, int: 0 }),
        ],
      },

      // ==================== NBA GAME: BOS @ LAL ====================
      {
        id: 'nba-bos-lal',
        sport: 'NBA',
        status: 'LIVE',
        period: 4,
        clockSec: 346,
        away: {
          abbr: 'BOS', city: 'Boston', name: 'Celtics', record: '27-6',
          color: '#008348', color2: '#BB9753', score: 104,
          stats: { fgm: 38, fga: 78, fgPct: 48.7, tpMade: 16, rebounds: 41, assists: 26, fastBreakPts: 14, turnovers: 9, blocks: 6 },
        },
        home: {
          abbr: 'LAL', city: 'Los Angeles', name: 'Lakers', record: '22-11',
          color: '#552583', color2: '#FDB927', score: 102,
          stats: { fgm: 39, fga: 81, fgPct: 48.1, tpMade: 11, rebounds: 39, assists: 25, fastBreakPts: 18, turnovers: 11, blocks: 5 },
        },
        possession: 'away',
        shotClock: 14,
        shots: [
          { x: 76, y: 18, made: true, teamSide: 'away', pts: 3 },
          { x: 24, y: 50, made: true, teamSide: 'home', pts: 2 },
          { x: 84, y: 80, made: false, teamSide: 'away', pts: 3 },
          { x: 18, y: 34, made: true, teamSide: 'home', pts: 3 },
          { x: 72, y: 52, made: true, teamSide: 'away', pts: 2 },
        ],
        winProbHome: 44,
        winProbHistory: [48, 52, 55, 49, 43, 46, 44],
        lastPlay: {
          id: 'init-nba-1', sport: 'NBA', kind: '3pt', result: 'made', teamSide: 'away', teamAbbr: 'BOS',
          clock: 'Q4 5:54', fromX: 67, fromY: 22, assistX: 54, assistY: 48, rimX: 91, rimY: 50, pts: 3,
          headline: '3PT MADE • +3 PTS',
          description: 'J. Tatum drills a step-back 3-pointer from the left wing (assist D. White).',
          primaryPlayerId: 'nba-tatum', secondaryPlayerId: 'nba-white',
          fptsAwarded: [{ playerId: 'nba-tatum', name: 'Jayson Tatum', delta: 3.5 }, { playerId: 'nba-white', name: 'Derrick White', delta: 1.5 }],
          isScore: true, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nba-tatum', 'Jayson Tatum', '0', 'SF', 'BOS', 'NBA', { pts: 31, reb: 9, ast: 6, stl: 1, blk: 1, tpm: 5, fgm: 11, fga: 21, fgPct: 52, tov: 2 }),
          makePlayer('nba-brown', 'Jaylen Brown', '7', 'SG', 'BOS', 'NBA', { pts: 24, reb: 5, ast: 4, stl: 2, blk: 0, tpm: 3, fgm: 9, fga: 17, fgPct: 53, tov: 2 }),
          makePlayer('nba-white', 'Derrick White', '9', 'PG', 'BOS', 'NBA', { pts: 16, reb: 4, ast: 8, stl: 2, blk: 2, tpm: 4, fgm: 6, fga: 12, fgPct: 50, tov: 1 }),
          makePlayer('nba-kp', 'Kristaps Porzingis', '8', 'C', 'BOS', 'NBA', { pts: 19, reb: 10, ast: 2, stl: 0, blk: 3, tpm: 2, fgm: 7, fga: 14, fgPct: 50, tov: 1 }),
          makePlayer('nba-lebron', 'LeBron James', '23', 'SF', 'LAL', 'NBA', { pts: 29, reb: 8, ast: 10, stl: 1, blk: 1, tpm: 3, fgm: 11, fga: 20, fgPct: 55, tov: 3 }),
          makePlayer('nba-ad', 'Anthony Davis', '3', 'C', 'LAL', 'NBA', { pts: 27, reb: 14, ast: 3, stl: 1, blk: 4, tpm: 0, fgm: 11, fga: 18, fgPct: 61, tov: 2 }),
          makePlayer('nba-reaves', 'Austin Reaves', '15', 'SG', 'LAL', 'NBA', { pts: 18, reb: 4, ast: 7, stl: 1, blk: 0, tpm: 3, fgm: 6, fga: 13, fgPct: 46, tov: 2 }),
          makePlayer('nba-rui', 'Rui Hachimura', '28', 'PF', 'LAL', 'NBA', { pts: 14, reb: 6, ast: 1, stl: 0, blk: 0, tpm: 2, fgm: 6, fga: 11, fgPct: 55, tov: 1 }),
        ],
      },

      // ==================== NCAAM COLLEGE BASKETBALL: #2 DUKE @ #5 UNC ====================
      {
        id: 'ncaam-duke-unc',
        sport: 'NCAAM',
        status: 'LIVE',
        period: 2,
        clockSec: 392,
        away: {
          abbr: 'DUKE', city: '#2 Duke', name: 'Blue Devils', record: '13-2',
          color: '#003087', color2: '#FFFFFF', score: 68,
          stats: { fgm: 25, fga: 51, fgPct: 49.0, tpMade: 9, rebounds: 31, assists: 17, fastBreakPts: 12, turnovers: 7, blocks: 5 },
        },
        home: {
          abbr: 'UNC', city: '#5 North Carolina', name: 'Tar Heels', record: '11-4',
          color: '#4B9CD3', color2: '#13294B', score: 65,
          stats: { fgm: 24, fga: 53, fgPct: 45.3, tpMade: 7, rebounds: 29, assists: 15, fastBreakPts: 14, turnovers: 9, blocks: 3 },
        },
        possession: 'away',
        shotClock: 19,
        shots: [
          { x: 75, y: 24, made: true, teamSide: 'away', pts: 3 },
          { x: 22, y: 68, made: true, teamSide: 'home', pts: 3 },
          { x: 84, y: 50, made: true, teamSide: 'away', pts: 2 },
          { x: 18, y: 46, made: false, teamSide: 'home', pts: 2 },
        ],
        winProbHome: 41,
        winProbHistory: [52, 48, 45, 50, 44, 41],
        lastPlay: {
          id: 'init-ncaam-1', sport: 'NCAAM', kind: 'dunk', result: 'made', teamSide: 'away', teamAbbr: 'DUKE',
          clock: 'H2 6:44', fromX: 82, fromY: 46, assistX: 66, assistY: 28, rimX: 91, rimY: 50, pts: 2,
          headline: 'DUNK • +2 PTS',
          description: 'C. Flagg cuts backdoor off a feed from T. Proctor for a two-handed slam!',
          primaryPlayerId: 'cbb-flagg', secondaryPlayerId: 'cbb-proctor',
          fptsAwarded: [{ playerId: 'cbb-flagg', name: 'Cooper Flagg', delta: 2.0 }, { playerId: 'cbb-proctor', name: 'Tyrese Proctor', delta: 1.5 }],
          isScore: true, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('cbb-flagg', 'Cooper Flagg', '2', 'F', 'DUKE', 'NCAAM', { pts: 22, reb: 9, ast: 5, stl: 2, blk: 3, tpm: 2, fgm: 8, fga: 14, fgPct: 57, tov: 1 }),
          makePlayer('cbb-knueppel', 'Kon Knueppel', '7', 'G', 'DUKE', 'NCAAM', { pts: 16, reb: 4, ast: 3, stl: 1, blk: 0, tpm: 4, fgm: 6, fga: 11, fgPct: 55, tov: 1 }),
          makePlayer('cbb-proctor', 'Tyrese Proctor', '5', 'G', 'DUKE', 'NCAAM', { pts: 13, reb: 3, ast: 7, stl: 1, blk: 0, tpm: 3, fgm: 5, fga: 10, fgPct: 50, tov: 2 }),
          makePlayer('cbb-davis', 'RJ Davis', '4', 'G', 'UNC', 'NCAAM', { pts: 21, reb: 3, ast: 5, stl: 2, blk: 0, tpm: 4, fgm: 7, fga: 16, fgPct: 44, tov: 2 }),
          makePlayer('cbb-cadeau', 'Elliot Cadeau', '3', 'G', 'UNC', 'NCAAM', { pts: 12, reb: 4, ast: 8, stl: 2, blk: 0, tpm: 1, fgm: 5, fga: 10, fgPct: 50, tov: 3 }),
          makePlayer('cbb-jackson', 'Ian Jackson', '11', 'G', 'UNC', 'NCAAM', { pts: 17, reb: 5, ast: 2, stl: 1, blk: 1, tpm: 2, fgm: 7, fga: 13, fgPct: 54, tov: 1 }),
        ],
      },

      // ==================== MLB GAME: NYY @ LAD ====================
      {
        id: 'mlb-nyy-lad',
        sport: 'MLB',
        status: 'LIVE',
        period: 7,
        half: 'BOT',
        outs: 1,
        balls: 2,
        strikes: 1,
        bases: [true, true, false],
        away: {
          abbr: 'NYY', city: 'New York', name: 'Yankees', record: '94-68',
          color: '#1C2841', color2: '#C4CED4', score: 4,
          stats: { hits: 8, homeRuns: 2, strikeouts: 9, walks: 3, lob: 5, hardHit: 7 },
        },
        home: {
          abbr: 'LAD', city: 'Los Angeles', name: 'Dodgers', record: '98-64',
          color: '#005A9C', color2: '#EF3E42', score: 5,
          stats: { hits: 9, homeRuns: 2, strikeouts: 8, walks: 4, lob: 6, hardHit: 9 },
        },
        possession: 'home',
        winProbHome: 69,
        winProbHistory: [50, 44, 53, 49, 62, 66, 69],
        lastPitch: { x: 64, y: 38, speed: 98, type: '4-Seam Fastball', call: 'BALL' },
        lastPlay: {
          id: 'init-mlb-1', sport: 'MLB', kind: 'double', result: 'hit', teamSide: 'home', teamAbbr: 'LAD',
          clock: 'BOT 7 • 1 OUT', landX: 78, landY: 24, exitVelo: 109, distance: 374,
          headline: 'RBI DOUBLE • 109 MPH',
          description: 'S. Ohtani rips a 109 MPH laser into the right-center gap for a go-ahead RBI double!',
          primaryPlayerId: 'mlb-ohtani', secondaryPlayerId: 'mlb-cole',
          fptsAwarded: [{ playerId: 'mlb-ohtani', name: 'Shohei Ohtani', delta: 5.0 }],
          isScore: true, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('mlb-judge', 'Aaron Judge', '99', 'CF', 'NYY', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 2, runs: 1, bb: 1, so: 1, exitVelo: 114 }),
          makePlayer('mlb-soto', 'Juan Soto', '22', 'RF', 'NYY', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 1, runs: 2, bb: 1, so: 0, exitVelo: 108 }),
          makePlayer('mlb-cole', 'Gerrit Cole', '45', 'P', 'NYY', 'MLB', { hits: 0, ab: 0, hr: 0, rbi: 0, runs: 0, bb: 2, so: 8, er: 3, exitVelo: 0 }),
          makePlayer('mlb-ohtani', 'Shohei Ohtani', '17', 'DH', 'LAD', 'MLB', { hits: 3, ab: 4, hr: 1, rbi: 3, runs: 2, bb: 0, so: 1, exitVelo: 115 }),
          makePlayer('mlb-betts', 'Mookie Betts', '50', 'SS', 'LAD', 'MLB', { hits: 2, ab: 3, hr: 0, rbi: 1, runs: 2, bb: 1, so: 0, exitVelo: 102 }),
          makePlayer('mlb-freeman', 'Freddie Freeman', '5', '1B', 'LAD', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 1, runs: 1, bb: 1, so: 0, exitVelo: 106 }),
        ],
      },

      // ==================== NHL GAME: EDM @ FLA ====================
      {
        id: 'nhl-edm-fla',
        sport: 'NHL',
        status: 'LIVE',
        period: 3,
        clockSec: 495,
        powerPlay: null,
        away: {
          abbr: 'EDM', city: 'Edmonton', name: 'Oilers', record: '25-11-3',
          color: '#FF4C00', color2: '#041E42', score: 3,
          stats: { sog: 29, hits: 24, faceoffPct: 53, saves: 25, ppGoals: 1, blockedShots: 14 },
        },
        home: {
          abbr: 'FLA', city: 'Florida', name: 'Panthers', record: '26-10-2',
          color: '#C8102E', color2: '#B9975B', score: 3,
          stats: { sog: 28, hits: 31, faceoffPct: 47, saves: 26, ppGoals: 1, blockedShots: 16 },
        },
        possession: 'away',
        winProbHome: 51,
        winProbHistory: [50, 56, 48, 52, 46, 51],
        lastPlay: {
          id: 'init-nhl-1', sport: 'NHL', kind: 'goal', result: 'goal', teamSide: 'away', teamAbbr: 'EDM',
          clock: 'P3 8:42', fromX: 74, fromY: 32, passX: 66, passY: 66, goalX: 92, goalY: 50,
          headline: 'GOAL • ONE-TIMER',
          description: 'C. McDavid threads a cross-ice saucer pass to L. Draisaitl who blasts a one-timer top shelf!',
          primaryPlayerId: 'nhl-draisaitl', secondaryPlayerId: 'nhl-mcdavid',
          fptsAwarded: [{ playerId: 'nhl-draisaitl', name: 'Leon Draisaitl', delta: 6.9 }, { playerId: 'nhl-mcdavid', name: 'Connor McDavid', delta: 4.0 }],
          isScore: true, isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nhl-mcdavid', 'Connor McDavid', '97', 'C', 'EDM', 'NHL', { goals: 1, assists: 2, pts: 3, sog: 5, hits: 1, saves: 0, blk: 0 }),
          makePlayer('nhl-draisaitl', 'Leon Draisaitl', '29', 'C', 'EDM', 'NHL', { goals: 2, assists: 1, pts: 3, sog: 6, hits: 2, saves: 0, blk: 1 }),
          makePlayer('nhl-skinner', 'Stuart Skinner', '74', 'G', 'EDM', 'NHL', { goals: 0, assists: 0, pts: 0, sog: 0, hits: 0, saves: 25, blk: 0 }),
          makePlayer('nhl-barkov', 'Aleksander Barkov', '16', 'C', 'FLA', 'NHL', { goals: 1, assists: 1, pts: 2, sog: 4, hits: 3, saves: 0, blk: 2 }),
          makePlayer('nhl-tkachuk', 'Matthew Tkachuk', '19', 'LW', 'FLA', 'NHL', { goals: 1, assists: 2, pts: 3, sog: 5, hits: 5, saves: 0, blk: 0 }),
          makePlayer('nhl-bobrovsky', 'Sergei Bobrovsky', '72', 'G', 'FLA', 'NHL', { goals: 0, assists: 0, pts: 0, sog: 0, hits: 0, saves: 26, blk: 0 }),
        ],
      },
    ];

    games.forEach((g) => {
      if (g.lastPlay) {
        g.playLog.unshift(g.lastPlay);
        if (g.lastPlay.primaryPlayerId) {
          const p = g.players.find((pl) => pl.id === g.lastPlay.primaryPlayerId);
          if (p) p.plays.unshift(g.lastPlay);
        }
      }
    });

    return games;
  };

  FC.getDefaultPrefs = function () {
    const playerCols = {};
    Object.keys(FC.PLAYER_STAT_SCHEMAS).forEach((sp) => {
      playerCols[sp] = FC.PLAYER_STAT_SCHEMAS[sp].filter((c) => c.defaultOn).map((c) => c.key);
    });
    const teamMetrics = {};
    Object.keys(FC.TEAM_STAT_SCHEMAS).forEach((sp) => {
      teamMetrics[sp] = FC.TEAM_STAT_SCHEMAS[sp].filter((m) => m.defaultOn).map((m) => m.key);
    });

    return {
      watchedPlayerIds: [
        'nfl-allen',
        'nfl-kelce',
        'cfb-smith',
        'nba-tatum',
        'cbb-flagg',
        'mlb-ohtani',
        'nhl-mcdavid',
      ],
      watchedTeamAbbrs: ['BUF', 'KC', 'ORE', 'OSU', 'DUKE', 'BOS', 'LAD', 'EDM'],
      activeSports: ['NFL', 'NCAAF', 'NBA', 'NCAAM', 'MLB', 'NHL'],
      scoringFormat: 'PPR',
      theme: 'broadcast',
      arenaStyle: 'analytic',        // 'analytic' | 'chalkboard' | 'broadcast'
      scoreboardStyle: 'minimal',    // 'minimal' | 'compact' | 'broadcast'
      animIntensity: 'subtle',       // 'subtle' | 'full' | 'static'
      playerColumns: playerCols,
      teamMetrics: teamMetrics,
      alertsEnabled: true,
      redZoneAlerts: true,
      autoSwitchBigPlay: false,
    };
  };
})(window.FantasyCast);
