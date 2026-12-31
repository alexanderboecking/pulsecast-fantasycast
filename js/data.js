/* ==========================================================================
   PULSECAST — Multi-Sport (Pro + College) Advanced Metrics & Spatial Data
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  FC.SPORTS = {
    NFL: { id: 'NFL', name: 'Pro Football', short: 'NFL', icon: '🏈', level: 'PRO', periodLabel: 'Q', baseSport: 'football', defaultSort: 'totalYds' },
    NCAAF: { id: 'NCAAF', name: 'College Football', short: 'NCAAF', icon: '🏟️', level: 'COLLEGE', periodLabel: 'Q', baseSport: 'football', defaultSort: 'totalYds' },
    NBA: { id: 'NBA', name: 'Pro Basketball', short: 'NBA', icon: '🏀', level: 'PRO', periodLabel: 'Q', baseSport: 'basketball', defaultSort: 'pts' },
    NCAAM: { id: 'NCAAM', name: 'College Basketball', short: 'NCAAM', icon: '🎓', level: 'COLLEGE', periodLabel: 'H', baseSport: 'basketball', defaultSort: 'pts' },
    MLB: { id: 'MLB', name: 'Baseball', short: 'MLB', icon: '⚾', level: 'PRO', periodLabel: 'INN', baseSport: 'baseball', defaultSort: 'hits' },
    NHL: { id: 'NHL', name: 'Hockey', short: 'NHL', icon: '🏒', level: 'PRO', periodLabel: 'P', baseSport: 'hockey', defaultSort: 'pts' },
  };

  FC.THEMES = {
    broadcast: { id: 'broadcast', name: 'Broadcast Dark', short: 'Broadcast', desc: 'Deep obsidian studio & high contrast', metaColor: '#080b10' },
    editorial: { id: 'editorial', name: 'Streamlined Light', short: 'Streamlined', desc: 'Crisp white canvas, straight gray lines', metaColor: '#ffffff' },
    twilight: { id: 'twilight', name: 'Twilight Slate', short: 'Twilight', desc: 'Mid-tone steel slate & sharp cyan accents', metaColor: '#1a2332' },
  };

  const FOOTBALL_PLAYER_SCHEMA = [
    { key: 'totalYds', label: 'Total Yards', short: 'YDS', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'epa', label: 'Expected Points Added', short: 'EPA', defaultOn: true, fmt: (v) => (v > 0 ? '+' : '') + (v || 0).toFixed(1) },
    { key: 'successRate', label: 'Success Rate %', short: 'SR%', defaultOn: true, fmt: (v) => Math.round(v || 0) + '%' },
    { key: 'passYds', label: 'Pass Yards', short: 'PASS', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'rushYds', label: 'Rush Yards', short: 'RUSH', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'rec', label: 'Receptions', short: 'REC', defaultOn: true, fmt: (v) => v },
    { key: 'recYds', label: 'Rec Yards', short: 'REC-Y', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'tgt', label: 'Targets', short: 'TGT', defaultOn: true, fmt: (v) => v },
    { key: 'airYds', label: 'Air Yards', short: 'AIR', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'yac', label: 'Yards After Catch', short: 'YAC', defaultOn: true, fmt: (v) => Math.round(v) },
    { key: 'adot', label: 'Avg Depth of Target', short: 'aDOT', defaultOn: false, fmt: (v) => (v || 0).toFixed(1) },
    { key: 'wpa', label: 'Win Prob Added %', short: 'WPA', defaultOn: false, fmt: (v) => (v > 0 ? '+' : '') + (v || 0).toFixed(1) + '%' },
    { key: 'drops', label: 'Drops', short: 'DRP', defaultOn: false, fmt: (v) => v },
    { key: 'td', label: 'Total TDs', short: 'TD', defaultOn: true, fmt: (v) => v },
    { key: 'int', label: 'Interceptions', short: 'INT', defaultOn: false, fmt: (v) => v },
  ];

  const BASKETBALL_PLAYER_SCHEMA = [
    { key: 'pts', label: 'Points', short: 'PTS', defaultOn: true, fmt: (v) => v },
    { key: 'reb', label: 'Rebounds', short: 'REB', defaultOn: true, fmt: (v) => v },
    { key: 'ast', label: 'Assists', short: 'AST', defaultOn: true, fmt: (v) => v },
    { key: 'tpm', label: '3PM', short: '3PM', defaultOn: true, fmt: (v) => v },
    { key: 'fgPct', label: 'FG %', short: 'FG%', defaultOn: true, fmt: (v) => v.toFixed(0) + '%' },
    { key: 'efgPct', label: 'eFG %', short: 'eFG%', defaultOn: true, fmt: (v) => v.toFixed(0) + '%' },
    { key: 'stl', label: 'Steals', short: 'STL', defaultOn: true, fmt: (v) => v },
    { key: 'blk', label: 'Blocks', short: 'BLK', defaultOn: true, fmt: (v) => v },
    { key: 'tov', label: 'Turnovers', short: 'TOV', defaultOn: false, fmt: (v) => v },
  ];

  FC.PLAYER_STAT_SCHEMAS = {
    NFL: FOOTBALL_PLAYER_SCHEMA,
    NCAAF: FOOTBALL_PLAYER_SCHEMA,
    NBA: BASKETBALL_PLAYER_SCHEMA,
    NCAAM: BASKETBALL_PLAYER_SCHEMA,
    MLB: [
      { key: 'hits', label: 'Hits', short: 'H', defaultOn: true, fmt: (v) => v },
      { key: 'ab', label: 'At Bats', short: 'AB', defaultOn: true, fmt: (v) => v },
      { key: 'hr', label: 'Home Runs', short: 'HR', defaultOn: true, fmt: (v) => v },
      { key: 'rbi', label: 'RBIs', short: 'RBI', defaultOn: true, fmt: (v) => v },
      { key: 'runs', label: 'Runs', short: 'R', defaultOn: true, fmt: (v) => v },
      { key: 'bb', label: 'Walks', short: 'BB', defaultOn: true, fmt: (v) => v },
      { key: 'so', label: 'Strikeouts', short: 'K', defaultOn: true, fmt: (v) => v },
      { key: 'exitVelo', label: 'Max Exit Velo', short: 'EV', defaultOn: true, fmt: (v) => v ? v + ' mph' : '—' },
    ],
    NHL: [
      { key: 'pts', label: 'Points', short: 'PTS', defaultOn: true, fmt: (v) => v },
      { key: 'goals', label: 'Goals', short: 'G', defaultOn: true, fmt: (v) => v },
      { key: 'assists', label: 'Assists', short: 'A', defaultOn: true, fmt: (v) => v },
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

  // Regulation field width = 160 ft (53.33 yds).
  // NFL hashes: 18.5 ft apart (70.75 ft from each sideline -> 44.2% and 55.8%)
  // NCAA hashes: 40 ft apart (60 ft from each sideline -> 37.5% and 62.5%)
  FC.getHashBounds = function (sportId) {
    return sportId === 'NCAAF' ? { left: 37.5, right: 62.5 } : { left: 44.2, right: 55.8 };
  };

  // Authentic football rule: if previous play ended outside the hashes, ball is spotted on the nearest hash;
  // if it ended between the hashes, it is spotted at that exact lateral position.
  FC.clampToHashes = function (yPct, sportId) {
    const h = FC.getHashBounds(sportId);
    const val = typeof yPct === 'number' && !isNaN(yPct) ? yPct : 50;
    return Math.round(Math.max(h.left, Math.min(h.right, val)) * 10) / 10;
  };

  // Empirically calibrated Football Expected Points model: EP(down, yardsToGo, yardsToGoal)
  // Returns expected next-score value for the possessing offense (-1.8 near own goal line to +6.2 at opp 1)
  FC.calcExpectedPoints = function (down, yardsToGo, yardsToGoal) {
    const ytg = Math.max(1, Math.min(99, yardsToGoal || 50));
    const d = Math.max(1, Math.min(4, down || 1));
    const dist = Math.max(1, Math.min(30, yardsToGo || 10));
    // Field position baseline (linear-curved from own 1 -> -1.4 to opp 1 -> +6.1)
    const fieldPos = (100 - ytg) / 100; // 0.01..0.99
    let ep = -1.35 + fieldPos * 7.25;
    // Down penalty
    const downAdj = [0, 0, -0.52, -1.28, -2.35][d] || 0;
    // Distance penalty (steeper on 3rd/4th down)
    const distFactor = d >= 3 ? 0.14 : 0.06;
    const distAdj = -Math.max(0, dist - 4) * distFactor;
    ep += downAdj + distAdj;
    // FG range floor on 4th down inside the 36
    if (d === 4 && ytg <= 36) {
      const fgProb = Math.max(0.45, Math.min(0.95, 1.05 - (ytg + 17) * 0.01));
      ep = Math.max(ep, fgProb * 3 - (1 - fgProb) * 1.1);
    }
    return Math.round(ep * 100) / 100;
  };

  FC.isFootballPlaySuccess = function (down, yardsToGo, yardsGained, isTd, isTurnover) {
    if (isTurnover) return false;
    if (isTd) return true;
    const d = down || 1;
    const dist = yardsToGo || 10;
    if (d === 1) return yardsGained >= dist * 0.4;
    if (d === 2) return yardsGained >= dist * 0.6;
    return yardsGained >= dist;
  };

  // Recompute derived advanced metrics cleanly (no fantasy points!)
  FC.computeDerivedStats = function (player) {
    const s = player.stats;
    const base = FC.getBaseSport(player.sport);
    if (base === 'football') {
      s.totalYds = Math.round((s.passYds || 0) + (s.rushYds || 0) + (s.recYds || 0));
      const evs = player.visualEvents || [];
      if (evs.length) {
        const epaSum = evs.reduce((acc, e) => acc + (typeof e.epa === 'number' ? e.epa : 0), 0);
        const wpaSum = evs.reduce((acc, e) => acc + (typeof e.wpa === 'number' ? e.wpa : 0), 0);
        const succCount = evs.filter((e) => e.success).length;
        const passEvs = evs.filter((e) => e.kind === 'target');
        const airSum = passEvs.reduce((acc, e) => acc + (e.airYds || 0), 0);
        s.epa = Math.round(epaSum * 10) / 10;
        s.wpa = Math.round(wpaSum * 10) / 10;
        s.successRate = Math.round((succCount / evs.length) * 100);
        s.adot = passEvs.length ? Math.round((airSum / passEvs.length) * 10) / 10 : 0;
      } else {
        s.epa = s.epa || 0;
        s.wpa = s.wpa || 0;
        s.successRate = s.successRate || 0;
        s.adot = s.tgt > 0 ? Math.round(((s.airYds || 0) / s.tgt) * 10) / 10 : 0;
      }
    } else if (base === 'basketball') {
      const fga = s.fga || 0;
      const fgm = s.fgm || 0;
      const tpm = s.tpm || 0;
      s.fgPct = fga > 0 ? Math.round((fgm / fga) * 100) : 0;
      s.efgPct = fga > 0 ? Math.round(((fgm + 0.5 * tpm) / fga) * 100) : 0;
    } else if (base === 'hockey') {
      s.pts = (s.goals || 0) + (s.assists || 0);
    }
  };

  // True Half-Court Feet Coordinates (50 ft wide x 47 ft deep; hoop at x=25, y=5.25; 3PT radius = 23.75 ft, corners x <= 3 or x >= 47)
  // Every 3PT coordinate is mathematically verified OUTSIDE the 3PT line; every 2PT coordinate is verified INSIDE!
  FC.BASKETBALL_ZONES = {
    three: [
      { name: 'Left Corner 3', xFt: 1.8, yFt: 6.5, pts: 3 },
      { name: 'Right Corner 3', xFt: 48.2, yFt: 6.5, pts: 3 },
      { name: 'Left Wing 3', xFt: 6.4, yFt: 22.8, pts: 3 },
      { name: 'Right Wing 3', xFt: 43.6, yFt: 22.8, pts: 3 },
      { name: 'Left Slot 3', xFt: 13.8, yFt: 28.4, pts: 3 },
      { name: 'Right Slot 3', xFt: 36.2, yFt: 28.4, pts: 3 },
      { name: 'Top of Key 3', xFt: 25.0, yFt: 30.8, pts: 3 },
    ],
    two: [
      { name: 'Restricted Area', xFt: 25.0, yFt: 6.8, pts: 2 },
      { name: 'Left Paint', xFt: 21.4, yFt: 9.2, pts: 2 },
      { name: 'Right Paint', xFt: 28.6, yFt: 9.2, pts: 2 },
      { name: 'Floater Lane', xFt: 25.0, yFt: 13.5, pts: 2 },
      { name: 'Left Baseline Mid', xFt: 11.2, yFt: 8.5, pts: 2 },
      { name: 'Right Baseline Mid', xFt: 38.8, yFt: 8.5, pts: 2 },
      { name: 'Left Elbow Mid', xFt: 17.5, yFt: 18.8, pts: 2 },
      { name: 'Right Elbow Mid', xFt: 32.5, yFt: 18.8, pts: 2 },
      { name: 'Free Throw Line', xFt: 25.0, yFt: 19.2, pts: 2 },
    ],
  };

  // Validate / snap a court coordinate (in feet) so 3PT shots are ALWAYS outside the 3PT arc and 2PT inside!
  FC.normalizeCourtShotFeet = function (xFt, yFt, pts) {
    let x = Math.max(1.2, Math.min(48.8, xFt));
    let y = Math.max(2.0, Math.min(41.0, yFt));
    const dx = x - 25.0;
    const dy = y - 5.25;
    const dist = Math.hypot(dx, dy);
    const inCorner = y <= 14.0 && (x <= 3.0 || x >= 47.0);
    const isOutside3 = inCorner || dist >= 23.75;

    if (pts === 3 && !isOutside3) {
      if (y <= 13.5 && Math.abs(dx) >= 14) {
        x = dx < 0 ? 1.8 : 48.2;
      } else {
        const angle = Math.atan2(Math.max(4, dy), dx);
        const r = 25.2;
        x = Math.max(1.8, Math.min(48.2, 25.0 + Math.cos(angle) * r));
        y = Math.max(14.5, Math.min(36.5, 5.25 + Math.sin(angle) * r));
      }
    } else if (pts === 2 && isOutside3) {
      const angle = Math.atan2(Math.max(1.5, dy), dx);
      const r = Math.min(20.5, Math.max(5.0, dist * 0.72));
      x = Math.max(6.5, Math.min(43.5, 25.0 + Math.cos(angle) * r));
      y = Math.max(4.5, Math.min(24.0, 5.25 + Math.sin(angle) * r));
    }
    return { xFt: +x.toFixed(1), yFt: +y.toFixed(1) };
  };

  // Seed realistic per-player spatial events with geometrically accurate coordinates
  function seedVisualEvents(player) {
    const base = FC.getBaseSport(player.sport);
    const seed = Math.abs(player.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 13, 7));
    const events = [];

    if (base === 'football') {
      // Routes paired with authentic lateral target zones (0=top sideline, 50=middle, 100=bottom sideline)
      const routeCatalog = [
        { name: 'Slant', catchY: 46, yacDeltaY: 6, side: 'middle' },
        { name: 'Post', catchY: 42, yacDeltaY: 4, side: 'deep middle' },
        { name: 'Out (Left)', catchY: 16, yacDeltaY: -4, side: 'short left' },
        { name: 'Out (Right)', catchY: 84, yacDeltaY: 4, side: 'short right' },
        { name: 'Corner (Left)', catchY: 14, yacDeltaY: -2, side: 'deep left' },
        { name: 'Dig', catchY: 54, yacDeltaY: -6, side: 'middle' },
        { name: 'Flat (Right)', catchY: 82, yacDeltaY: 6, side: 'short right' },
        { name: 'Go (Right)', catchY: 86, yacDeltaY: 0, side: 'deep right' },
      ];
      const recCount = player.stats.rec || 0;
      const tgtCount = Math.max(recCount, player.stats.tgt || 0);
      const dropCount = player.stats.drops || (tgtCount > recCount ? 1 : 0);

      if (tgtCount > 0) {
        const avgYds = recCount > 0 ? Math.max(6, Math.round((player.stats.recYds || 40) / recCount)) : 12;
        const hBounds = FC.getHashBounds(player.sport);
        const hashSpots = [hBounds.left, 50, hBounds.right];
        for (let i = 0; i < Math.min(tgtCount, 9); i++) {
          const isCatch = i < recCount;
          const isDrop = !isCatch && (i - recCount) < dropCount;
          const isTd = isCatch && i === 0 && (player.stats.recTd || 0) > 0;
          const los = isTd ? Math.max(58, 100 - avgYds - 6) : 22 + ((seed + i * 17) % 52);
          const losY = hashSpots[(seed + i) % hashSpots.length];
          const airYds = isTd ? Math.max(6, Math.round((100 - los) * 0.7)) : Math.max(3, Math.round(avgYds * (0.45 + ((seed + i * 7) % 40) / 100)));
          const yacYds = isCatch ? (isTd ? Math.max(0, 100 - (los + airYds)) : Math.max(1, avgYds - airYds + ((i % 3) * 2))) : 0;
          const catchYard = Math.min(99, los + airYds);
          const endYard = isTd ? 100 : Math.min(99, catchYard + yacYds);
          const rt = routeCatalog[(seed + i) % routeCatalog.length];
          const catchY = Math.max(10, Math.min(90, rt.catchY + (((seed + i * 5) % 9) - 4)));
          const endY = Math.max(8, Math.min(92, catchY + rt.yacDeltaY));

          const epBefore = FC.calcExpectedPoints(1 + (i % 3), 10, 100 - los);
          const epAfter = isTd ? 7.0 : isCatch ? FC.calcExpectedPoints(1, 10, Math.max(1, 100 - endYard)) : FC.calcExpectedPoints(Math.min(4, 2 + (i % 3)), 10, 100 - los);
          const epa = Math.round((epAfter - epBefore) * 100) / 100;
          const success = FC.isFootballPlaySuccess(1 + (i % 3), 10, isCatch ? (endYard - los) : 0, isTd, false);
          events.push({
            id: `${player.id}-ev-${i}`,
            kind: 'target',
            outcome: isTd ? 'td' : isCatch ? 'catch' : isDrop ? 'drop' : 'incomplete',
            losYard: los,
            losY,
            catchYard,
            catchY,
            endYard: isCatch ? endYard : catchYard,
            endY: isCatch ? endY : catchY,
            airYds,
            yacYds,
            totalYds: isCatch ? (endYard - los) : 0,
            epa,
            wpa: Math.round(epa * 2.4 * 10) / 10,
            success,
            down: 1 + (i % 3),
            distance: 10,
            route: rt.name,
            lateral: rt.side,
            sourceType: 'demo',
            clock: `Q${1 + (i % 3)} ${12 - (i % 9)}:${15 + ((i * 7) % 40)}`,
            desc: isTd
              ? `${rt.name} (${rt.side}) — caught at ${catchYard} yd line (+${airYds} air), +${yacYds} YAC into end zone for TD.`
              : isCatch
                ? `${rt.name} (${rt.side}) — caught (+${airYds} air), ran +${yacYds} YAC, down at ${endYard} yd line (+${endYard - los} yds).`
                : isDrop
                  ? `${rt.name} (${rt.side}) — targeted ${airYds} yds downfield, DROPPED.`
                  : `${rt.name} (${rt.side}) — targeted ${airYds} yds downfield, incomplete.`,
          });
        }
      } else if (player.pos === 'QB' || (player.stats.rushYds || 0) > 15) {
        const count = player.pos === 'QB' ? 6 : 5;
        const rushLanes = [
          { name: 'Left End', y: 18, side: 'left end' },
          { name: 'Left Tackle', y: 32, side: 'left tackle' },
          { name: 'Up the Middle', y: 50, side: 'middle' },
          { name: 'Right Guard', y: 66, side: 'right guard' },
          { name: 'Right End', y: 82, side: 'right end' },
        ];
        const hBounds = FC.getHashBounds(player.sport);
        const hashSpots = [hBounds.left, 50, hBounds.right];
        for (let i = 0; i < count; i++) {
          const isPass = player.pos === 'QB' && i < 5;
          const los = 24 + ((seed + i * 13) % 50);
          const losY = hashSpots[(seed + i) % hashSpots.length];
          const gain = isPass ? 8 + ((seed + i * 9) % 24) : 4 + ((seed + i * 7) % 14);
          const isInc = isPass && i === 4;
          const isTd = i === 0 && (player.stats.td || 0) > 0;
          const catchYard = isTd ? 100 : Math.min(98, los + gain);
          const rt = routeCatalog[(seed + i) % routeCatalog.length];
          const lane = rushLanes[(seed + i) % rushLanes.length];
          const ySpot = isPass ? rt.catchY : lane.y;
          const epBefore = FC.calcExpectedPoints(1 + (i % 3), 10, 100 - los);
          const epAfter = isTd ? 7.0 : isInc ? FC.calcExpectedPoints(Math.min(4, 2 + (i % 3)), 10, 100 - los) : FC.calcExpectedPoints(1, 10, Math.max(1, 100 - catchYard));
          const epa = Math.round((epAfter - epBefore) * 100) / 100;
          const success = FC.isFootballPlaySuccess(1 + (i % 3), 10, isInc ? 0 : gain, isTd, false);
          events.push({
            id: `${player.id}-ev-${i}`,
            kind: isPass ? 'target' : 'rush',
            outcome: isTd ? 'td' : isInc ? 'incomplete' : isPass ? 'catch' : 'rush',
            losYard: los,
            losY,
            catchYard,
            catchY: ySpot,
            endYard: catchYard,
            endY: ySpot,
            airYds: isPass ? Math.round(gain * 0.72) : 0,
            yacYds: isPass ? Math.round(gain * 0.28) : gain,
            totalYds: isInc ? 0 : gain,
            epa,
            wpa: Math.round(epa * 2.4 * 10) / 10,
            success,
            down: 1 + (i % 3),
            distance: 10,
            route: isPass ? rt.name : lane.name,
            lateral: isPass ? rt.side : lane.side,
            sourceType: 'demo',
            clock: `Q${1 + (i % 3)} ${11 - i}:${20 + i * 5}`,
            desc: isPass
              ? (isInc ? `Pass ${rt.side} incomplete (${gain} air yds).` : `Pass ${rt.side} complete +${gain} yds${isTd ? ' TD!' : '.'}`)
              : `Rush ${lane.side} for +${gain} yds${isTd ? ' TD!' : '.'}`,
          });
        }
      }
    } else if (base === 'basketball') {
      const fga = Math.min(14, Math.max(4, player.stats.fga || 8));
      const fgm = Math.min(fga, player.stats.fgm || Math.round(fga * 0.5));
      const tpm = Math.min(fgm, player.stats.tpm || 1);
      for (let i = 0; i < fga; i++) {
        const made = i < fgm;
        const isThree = made ? i < tpm : (i % 3 === 0);
        const pool = isThree ? FC.BASKETBALL_ZONES.three : FC.BASKETBALL_ZONES.two;
        const z = pool[(seed + i) % pool.length];
        const jx = (((seed + i * 17) % 5) - 2) * 0.65;
        const jy = (((seed + i * 11) % 5) - 2) * 0.55;
        const pt = FC.normalizeCourtShotFeet(z.xFt + jx, z.yFt + jy, z.pts);
        events.push({
          id: `${player.id}-shot-${i}`,
          kind: 'shot',
          made,
          pts: z.pts,
          zone: z.name,
          xFt: pt.xFt,
          yFt: pt.yFt,
          sourceType: 'demo',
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
      stats: Object.assign({ totalYds: 0, yac: 0, drops: 0, efgPct: 0, epa: 0, wpa: 0, successRate: 0, adot: 0 }, initialStats),
      lastPlayAt: 0,
      plays: [],
      visualEvents: [],
    };
    p.visualEvents = seedVisualEvents(p);
    FC.computeDerivedStats(p);
    return p;
  }

  FC.seedVisualEventsForPlayer = seedVisualEvents;

  FC.createInitialState = function () {
    const games = [
      // ==================== NFL: BUF @ KC ====================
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
        ballY: 44.2,
        down: 2,
        yardsToGo: 7,
        firstDownLine: 71,
        drivePlays: [
          { type: 'rush', yds: 8, text: 'J. Cook rush left +8', result: 'gain', from: 25, to: 33 },
          { type: 'pass', yds: 19, text: 'J. Allen → K. Shakir +19', result: 'gain', from: 33, to: 52 },
          { type: 'pass', yds: 9, text: 'J. Allen → D. Kincaid +9', result: 'gain', from: 52, to: 61 },
          { type: 'rush', yds: 3, text: 'J. Cook rush middle +3', result: 'gain', from: 61, to: 64 },
        ],
        driveStart: 25,
        winProbHome: 56,
        winProbHistory: [50, 54, 48, 42, 58, 63, 52, 60, 56],
        lastPlay: {
          id: 'init-nfl-1', sport: 'NFL', kind: 'pass', result: 'complete', teamSide: 'away', teamAbbr: 'BUF',
          clock: 'Q3 9:58', yards: 19, airYds: 12, yacYds: 7, fromYard: 45, catchYard: 57, toYard: 64,
          qbY: 44.2, targetY: 24, yacY: 18, headline: '+19 YDS • COMPLETE',
          description: 'J. Allen pass short left to K. Shakir (+12 air, +7 YAC) to the KC 36.',
          primaryPlayerId: 'nfl-shakir', secondaryPlayerId: 'nfl-allen',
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

      // ==================== NCAAF: #1 ORE @ #3 OSU ====================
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
        ballY: 37.5,
        down: 1,
        yardsToGo: 10,
        firstDownLine: 18,
        drivePlays: [
          { type: 'rush', yds: 14, text: 'T. Henderson rush right +14', result: 'gain', from: 66, to: 52 },
          { type: 'pass', yds: 24, text: 'W. Howard → J. Smith +24', result: 'gain', from: 52, to: 28 },
        ],
        driveStart: 66,
        winProbHome: 61,
        winProbHistory: [48, 52, 57, 46, 51, 56, 61],
        lastPlay: {
          id: 'init-ncaaf-1', sport: 'NCAAF', kind: 'pass', result: 'complete', teamSide: 'home', teamAbbr: 'OSU',
          clock: 'Q3 8:04', yards: 24, airYds: 16, yacYds: 8, fromYard: 52, catchYard: 36, toYard: 28,
          qbY: 62.5, targetY: 22, yacY: 16, headline: '+24 YDS • BIG PLAY',
          description: 'W. Howard pass deep left to J. Smith (+16 air, +8 YAC) down to the Oregon 28.',
          primaryPlayerId: 'cfb-smith', secondaryPlayerId: 'cfb-howard',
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

      // ==================== NBA: BOS @ LAL ====================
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
          { x: 64, y: 14, made: true, teamSide: 'away', pts: 3 },
          { x: 24, y: 50, made: true, teamSide: 'home', pts: 2 },
          { x: 65, y: 84, made: false, teamSide: 'away', pts: 3 },
          { x: 35, y: 20, made: true, teamSide: 'home', pts: 3 },
          { x: 78, y: 52, made: true, teamSide: 'away', pts: 2 },
        ],
        winProbHome: 44,
        winProbHistory: [48, 52, 59, 55, 49, 43, 46, 44],
        lastPlay: {
          id: 'init-nba-1', sport: 'NBA', kind: '3pt', result: 'made', teamSide: 'away', teamAbbr: 'BOS',
          clock: 'Q4 5:54', fromX: 65, fromY: 18, assistX: 54, assistY: 48, rimX: 91, rimY: 50, pts: 3,
          headline: '3PT MADE • +3 PTS',
          description: 'J. Tatum drills a step-back 3-pointer from the left wing (assist D. White).',
          primaryPlayerId: 'nba-tatum', secondaryPlayerId: 'nba-white',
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

      // ==================== NCAAM: #2 DUKE @ #5 UNC ====================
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
          { x: 64, y: 20, made: true, teamSide: 'away', pts: 3 },
          { x: 34, y: 78, made: true, teamSide: 'home', pts: 3 },
          { x: 84, y: 50, made: true, teamSide: 'away', pts: 2 },
          { x: 18, y: 46, made: false, teamSide: 'home', pts: 2 },
        ],
        winProbHome: 41,
        winProbHistory: [52, 48, 45, 53, 50, 44, 41],
        lastPlay: {
          id: 'init-ncaam-1', sport: 'NCAAM', kind: 'dunk', result: 'made', teamSide: 'away', teamAbbr: 'DUKE',
          clock: 'H2 6:44', fromX: 84, fromY: 48, assistX: 66, assistY: 28, rimX: 91, rimY: 50, pts: 2,
          headline: 'DUNK • +2 PTS',
          description: 'C. Flagg cuts backdoor off a feed from T. Proctor for a two-handed slam.',
          primaryPlayerId: 'cbb-flagg', secondaryPlayerId: 'cbb-proctor',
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

      // ==================== MLB: NYY @ LAD ====================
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
          description: 'S. Ohtani rips a 109 MPH laser into the right-center gap for a go-ahead RBI double.',
          primaryPlayerId: 'mlb-ohtani', secondaryPlayerId: 'mlb-cole',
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

      // ==================== NHL: EDM @ FLA ====================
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
          description: 'C. McDavid threads a cross-ice pass to L. Draisaitl for a one-timer goal.',
          primaryPlayerId: 'nhl-draisaitl', secondaryPlayerId: 'nhl-mcdavid',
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
        'nfl-shakir',
        'nfl-kelce',
        'cfb-smith',
        'nba-tatum',
        'cbb-flagg',
        'mlb-ohtani',
        'nhl-mcdavid',
      ],
      watchedTeamAbbrs: ['BUF', 'KC', 'ORE', 'OSU', 'DUKE', 'BOS', 'LAD', 'EDM'],
      activeSports: ['NFL', 'NCAAF', 'NBA', 'NCAAM', 'MLB', 'NHL'],
      theme: 'broadcast',
      playerColumns: playerCols,
      teamMetrics: teamMetrics,
      alertsEnabled: true,
      autoSwitchBigPlay: false,
    };
  };
})(window.FantasyCast);
