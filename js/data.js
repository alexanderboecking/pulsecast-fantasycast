/* ==========================================================================
   PULSECAST — Multi-Sport Data, Teams, Players, Stat Schemas & Scoring
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  FC.SPORTS = {
    NFL: { id: 'NFL', name: 'Football', short: 'NFL', icon: '🏈', periodLabel: 'Q' },
    NBA: { id: 'NBA', name: 'Basketball', short: 'NBA', icon: '🏀', periodLabel: 'Q' },
    MLB: { id: 'MLB', name: 'Baseball', short: 'MLB', icon: '⚾', periodLabel: 'INN' },
    NHL: { id: 'NHL', name: 'Hockey', short: 'NHL', icon: '🏒', periodLabel: 'P' },
  };

  FC.SCORING_FORMATS = {
    PPR: { id: 'PPR', label: 'Full PPR', recPts: 1.0 },
    HALF_PPR: { id: 'HALF_PPR', label: 'Half PPR', recPts: 0.5 },
    STANDARD: { id: 'STANDARD', label: 'Standard', recPts: 0.0 },
  };

  FC.THEMES = {
    broadcast: { id: 'broadcast', name: 'Broadcast Dark', short: 'Broadcast', desc: 'ESPN obsidian studio & stadium glow', metaColor: '#080b10' },
    editorial: { id: 'editorial', name: 'Streamlined Light', short: 'Streamlined', desc: 'Crisp white canvas, straight gray lines', metaColor: '#ffffff' },
    twilight: { id: 'twilight', name: 'Twilight Slate', short: 'Twilight', desc: 'Mid-tone steel slate & sharp cyan accents', metaColor: '#1a2332' },
  };

  // Customizable Player Stat Columns per Sport
  FC.PLAYER_STAT_SCHEMAS = {
    NFL: [
      { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
      { key: 'passYds', label: 'Pass Yards', short: 'P-YDS', defaultOn: true, fmt: (v) => Math.round(v) },
      { key: 'passTd', label: 'Pass TDs', short: 'P-TD', defaultOn: false, fmt: (v) => v },
      { key: 'rushYds', label: 'Rush Yards', short: 'R-YDS', defaultOn: true, fmt: (v) => Math.round(v) },
      { key: 'rec', label: 'Receptions', short: 'REC', defaultOn: true, fmt: (v) => v },
      { key: 'recYds', label: 'Rec Yards', short: 'REC-Y', defaultOn: true, fmt: (v) => Math.round(v) },
      { key: 'tgt', label: 'Targets', short: 'TGT', defaultOn: true, fmt: (v) => v },
      { key: 'td', label: 'Total TDs', short: 'TD', defaultOn: true, fmt: (v) => v },
      { key: 'airYds', label: 'Air Yards', short: 'AIR', defaultOn: false, fmt: (v) => Math.round(v) },
      { key: 'int', label: 'Interceptions', short: 'INT', defaultOn: false, fmt: (v) => v },
    ],
    NBA: [
      { key: 'fpts', label: 'Fantasy Pts', short: 'FPTS', defaultOn: true, fmt: (v) => v.toFixed(1) },
      { key: 'pts', label: 'Points', short: 'PTS', defaultOn: true, fmt: (v) => v },
      { key: 'reb', label: 'Rebounds', short: 'REB', defaultOn: true, fmt: (v) => v },
      { key: 'ast', label: 'Assists', short: 'AST', defaultOn: true, fmt: (v) => v },
      { key: 'stl', label: 'Steals', short: 'STL', defaultOn: true, fmt: (v) => v },
      { key: 'blk', label: 'Blocks', short: 'BLK', defaultOn: true, fmt: (v) => v },
      { key: 'tpm', label: '3-Pointers Made', short: '3PM', defaultOn: true, fmt: (v) => v },
      { key: 'fgPct', label: 'FG %', short: 'FG%', defaultOn: false, fmt: (v) => v.toFixed(0) + '%' },
      { key: 'tov', label: 'Turnovers', short: 'TOV', defaultOn: false, fmt: (v) => v },
    ],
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

  // Customizable Team Stat Comparison Metrics per Sport
  FC.TEAM_STAT_SCHEMAS = {
    NFL: [
      { key: 'totalYds', label: 'Total Yards', defaultOn: true, fmt: (v) => v },
      { key: 'passYds', label: 'Passing Yards', defaultOn: true, fmt: (v) => v },
      { key: 'rushYds', label: 'Rushing Yards', defaultOn: true, fmt: (v) => v },
      { key: 'firstDowns', label: '1st Downs', defaultOn: true, fmt: (v) => v },
      { key: 'thirdDownPct', label: '3rd Down %', defaultOn: true, fmt: (v) => v + '%' },
      { key: 'turnovers', label: 'Turnovers', defaultOn: true, fmt: (v) => v },
      { key: 'sacks', label: 'Sacks By Def', defaultOn: false, fmt: (v) => v },
      { key: 'redZoneTd', label: 'Red Zone TDs', defaultOn: false, fmt: (v) => v },
    ],
    NBA: [
      { key: 'fgPct', label: 'Field Goal %', defaultOn: true, fmt: (v) => v.toFixed(1) + '%' },
      { key: 'tpMade', label: '3-Pointers Made', defaultOn: true, fmt: (v) => v },
      { key: 'rebounds', label: 'Rebounds', defaultOn: true, fmt: (v) => v },
      { key: 'assists', label: 'Assists', defaultOn: true, fmt: (v) => v },
      { key: 'fastBreakPts', label: 'Fast Break Pts', defaultOn: true, fmt: (v) => v },
      { key: 'turnovers', label: 'Turnovers', defaultOn: true, fmt: (v) => v },
      { key: 'blocks', label: 'Blocks', defaultOn: false, fmt: (v) => v },
    ],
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

  FC.calcFantasyPoints = function (player, scoringFormat) {
    const fmt = FC.SCORING_FORMATS[scoringFormat] || FC.SCORING_FORMATS.PPR;
    const s = player.stats;
    switch (player.sport) {
      case 'NFL': {
        const pass = (s.passYds || 0) * 0.04 + (s.passTd || 0) * 4 - (s.int || 0) * 2;
        const rush = (s.rushYds || 0) * 0.1 + (s.rushTd || 0) * 6;
        const rec = (s.rec || 0) * fmt.recPts + (s.recYds || 0) * 0.1 + (s.recTd || 0) * 6;
        return Math.round((pass + rush + rec) * 10) / 10;
      }
      case 'NBA': {
        const pts = (s.pts || 0) * 1 + (s.reb || 0) * 1.2 + (s.ast || 0) * 1.5 + (s.stl || 0) * 3 + (s.blk || 0) * 3 + (s.tpm || 0) * 0.5 - (s.tov || 0) * 1;
        return Math.round(pts * 10) / 10;
      }
      case 'MLB': {
        const hitPts = (s.hits || 0) * 3 + (s.hr || 0) * 6 + (s.rbi || 0) * 2 + (s.runs || 0) * 2 + (s.bb || 0) * 1.5;
        const pitchPts = player.pos === 'P' ? (s.so || 0) * 2.5 - (s.er || 0) * 2 : -(s.so || 0) * 0.5;
        return Math.round((hitPts + pitchPts) * 10) / 10;
      }
      case 'NHL': {
        const skater = (s.goals || 0) * 6 + (s.assists || 0) * 4 + (s.sog || 0) * 0.9 + (s.hits || 0) * 0.5 + (s.blk || 0) * 0.5;
        const goalie = (s.saves || 0) * 0.6;
        return Math.round((skater + goalie) * 10) / 10;
      }
      default:
        return 0;
    }
  };

  function makePlayer(id, name, num, pos, teamAbbr, sport, initialStats) {
    const p = {
      id,
      name,
      num,
      pos,
      teamAbbr,
      sport,
      stats: Object.assign({ fpts: 0 }, initialStats),
      lastDelta: 0,
      lastPlayAt: 0,
      fptsHistory: [],
      plays: [],
    };
    p.stats.fpts = FC.calcFantasyPoints(p, 'PPR');
    p.fptsHistory.push(p.stats.fpts);
    return p;
  }

  FC.createInitialState = function () {
    const games = [
      // ==================== NFL GAME 1: BUF @ KC ====================
      {
        id: 'nfl-buf-kc',
        sport: 'NFL',
        status: 'LIVE',
        period: 3,
        clockSec: 582, // 9:42 Q3
        away: {
          abbr: 'BUF',
          city: 'Buffalo',
          name: 'Bills',
          record: '12-3',
          color: '#00539B',
          color2: '#C60C30',
          score: 21,
          stats: { totalYds: 294, passYds: 218, rushYds: 76, firstDowns: 16, thirdDownPct: 55, turnovers: 0, sacks: 2, redZoneTd: 2 },
        },
        home: {
          abbr: 'KC',
          city: 'Kansas City',
          name: 'Chiefs',
          record: '13-2',
          color: '#E31837',
          color2: '#FFB612',
          score: 24,
          stats: { totalYds: 312, passYds: 239, rushYds: 73, firstDowns: 18, thirdDownPct: 60, turnovers: 1, sacks: 1, redZoneTd: 3 },
        },
        possession: 'away', // 'away' drives left->right (0->100), 'home' drives right->left (100->0)
        ballOn: 64, // 0..100 (away endzone=0, home endzone=100 -> 64 = KC 36!)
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
          id: 'init-nfl-1',
          sport: 'NFL',
          kind: 'pass',
          result: 'complete',
          teamSide: 'away',
          teamAbbr: 'BUF',
          clock: 'Q3 9:58',
          yards: 19,
          fromYard: 45,
          toYard: 64,
          qbY: 50,
          targetY: 26,
          yacY: 22,
          headline: '+19 YDS • COMPLETE',
          description: 'J. Allen fires a dart over the middle to K. Shakir for 19 yards to the KC 36.',
          primaryPlayerId: 'nfl-allen',
          secondaryPlayerId: 'nfl-shakir',
          fptsAwarded: [{ playerId: 'nfl-allen', delta: 0.8 }, { playerId: 'nfl-shakir', delta: 2.9 }],
          isScore: false,
          isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nfl-allen', 'Josh Allen', '17', 'QB', 'BUF', 'NFL', { passYds: 218, passTd: 2, rushYds: 38, rushTd: 1, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 162, int: 0 }),
          makePlayer('nfl-cook', 'James Cook', '4', 'RB', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 54, rushTd: 0, rec: 3, recYds: 28, recTd: 0, tgt: 4, td: 0, airYds: 6, int: 0 }),
          makePlayer('nfl-shakir', 'Khalil Shakir', '10', 'WR', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 6, recYds: 92, recTd: 1, tgt: 7, td: 1, airYds: 64, int: 0 }),
          makePlayer('nfl-kincaid', 'Dalton Kincaid', '86', 'TE', 'BUF', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 5, recYds: 64, recTd: 1, tgt: 6, td: 1, airYds: 49, int: 0 }),
          makePlayer('nfl-mahomes', 'Patrick Mahomes', '15', 'QB', 'KC', 'NFL', { passYds: 239, passTd: 3, rushYds: 21, rushTd: 0, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 3, airYds: 175, int: 1 }),
          makePlayer('nfl-pacheco', 'Isiah Pacheco', '10', 'RB', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 62, rushTd: 0, rec: 2, recYds: 19, recTd: 0, tgt: 2, td: 0, airYds: 4, int: 0 }),
          makePlayer('nfl-kelce', 'Travis Kelce', '87', 'TE', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 7, recYds: 86, recTd: 1, tgt: 9, td: 1, airYds: 58, int: 0 }),
          makePlayer('nfl-worthy', 'Xavier Worthy', '1', 'WR', 'KC', 'NFL', { passYds: 0, passTd: 0, rushYds: 14, rushTd: 0, rec: 4, recYds: 94, recTd: 2, tgt: 6, td: 2, airYds: 108, int: 0 }),
        ],
      },

      // ==================== NFL GAME 2: DET @ SF ====================
      {
        id: 'nfl-det-sf',
        sport: 'NFL',
        status: 'LIVE',
        period: 2,
        clockSec: 214, // 3:34 Q2
        away: {
          abbr: 'DET',
          city: 'Detroit',
          name: 'Lions',
          record: '13-2',
          color: '#0076B6',
          color2: '#B0B7BC',
          score: 17,
          stats: { totalYds: 224, passYds: 146, rushYds: 78, firstDowns: 13, thirdDownPct: 50, turnovers: 0, sacks: 1, redZoneTd: 2 },
        },
        home: {
          abbr: 'SF',
          city: 'San Francisco',
          name: '49ers',
          record: '11-4',
          color: '#AA0000',
          color2: '#B3995D',
          score: 14,
          stats: { totalYds: 208, passYds: 132, rushYds: 76, firstDowns: 11, thirdDownPct: 44, turnovers: 0, sacks: 1, redZoneTd: 2 },
        },
        possession: 'home',
        ballOn: 18, // Home drives right->left (toward 0), so ballOn=18 is INSIDE DET 18 = RED ZONE!
        down: 1,
        yardsToGo: 10,
        firstDownLine: 8,
        drivePlays: [
          { type: 'pass', yds: 22, text: 'B. Purdy → G. Kittle +22', result: 'gain', from: 68, to: 46 },
          { type: 'rush', yds: 16, text: 'C. McCaffrey rush +16', result: 'gain', from: 46, to: 30 },
          { type: 'pass', yds: 12, text: 'B. Purdy → D. Samuel +12', result: 'gain', from: 30, to: 18 },
        ],
        driveStart: 68,
        winProbHome: 49,
        winProbHistory: [52, 46, 42, 47, 45, 49],
        lastPlay: {
          id: 'init-nfl-2',
          sport: 'NFL',
          kind: 'rush',
          result: 'gain',
          teamSide: 'home',
          teamAbbr: 'SF',
          clock: 'Q2 3:48',
          yards: 16,
          fromYard: 34,
          toYard: 18,
          qbY: 50,
          targetY: 74,
          yacY: 76,
          headline: '+16 YDS • RED ZONE',
          description: 'C. McCaffrey bounces outside left tackle for 16 yards into the Lions red zone!',
          primaryPlayerId: 'nfl-cmc',
          secondaryPlayerId: null,
          fptsAwarded: [{ playerId: 'nfl-cmc', delta: 1.6 }],
          isScore: false,
          isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nfl-goff', 'Jared Goff', '16', 'QB', 'DET', 'NFL', { passYds: 146, passTd: 1, rushYds: 2, rushTd: 0, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 1, airYds: 98, int: 0 }),
          makePlayer('nfl-gibbs', 'Jahmyr Gibbs', '26', 'RB', 'DET', 'NFL', { passYds: 0, passTd: 0, rushYds: 76, rushTd: 1, rec: 3, recYds: 24, recTd: 0, tgt: 4, td: 1, airYds: 5, int: 0 }),
          makePlayer('nfl-arsb', 'Amon-Ra St. Brown', '14', 'WR', 'DET', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 6, recYds: 78, recTd: 1, tgt: 7, td: 1, airYds: 52, int: 0 }),
          makePlayer('nfl-laporta', 'Sam LaPorta', '87', 'TE', 'DET', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 4, recYds: 44, recTd: 0, tgt: 5, td: 0, airYds: 34, int: 0 }),
          makePlayer('nfl-purdy', 'Brock Purdy', '13', 'QB', 'SF', 'NFL', { passYds: 132, passTd: 1, rushYds: 11, rushTd: 0, rec: 0, recYds: 0, recTd: 0, tgt: 0, td: 1, airYds: 94, int: 0 }),
          makePlayer('nfl-cmc', 'Christian McCaffrey', '23', 'RB', 'SF', 'NFL', { passYds: 0, passTd: 0, rushYds: 65, rushTd: 1, rec: 4, recYds: 36, recTd: 0, tgt: 5, td: 1, airYds: 8, int: 0 }),
          makePlayer('nfl-kittle', 'George Kittle', '85', 'TE', 'SF', 'NFL', { passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 4, recYds: 62, recTd: 1, tgt: 5, td: 1, airYds: 44, int: 0 }),
          makePlayer('nfl-deebo', 'Deebo Samuel', '19', 'WR', 'SF', 'NFL', { passYds: 0, passTd: 0, rushYds: 12, rushTd: 0, rec: 3, recYds: 34, recTd: 0, tgt: 4, td: 0, airYds: 24, int: 0 }),
        ],
      },

      // ==================== NBA GAME 1: BOS @ LAL ====================
      {
        id: 'nba-bos-lal',
        sport: 'NBA',
        status: 'LIVE',
        period: 4,
        clockSec: 346, // 5:46 Q4
        away: {
          abbr: 'BOS',
          city: 'Boston',
          name: 'Celtics',
          record: '27-6',
          color: '#008348',
          color2: '#BB9753',
          score: 104,
          stats: { fgm: 38, fga: 78, fgPct: 48.7, tpMade: 16, rebounds: 41, assists: 26, fastBreakPts: 14, turnovers: 9, blocks: 6 },
        },
        home: {
          abbr: 'LAL',
          city: 'Los Angeles',
          name: 'Lakers',
          record: '22-11',
          color: '#552583',
          color2: '#FDB927',
          score: 102,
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
          id: 'init-nba-1',
          sport: 'NBA',
          kind: '3pt',
          result: 'made',
          teamSide: 'away',
          teamAbbr: 'BOS',
          clock: 'Q4 5:54',
          fromX: 67,
          fromY: 22,
          assistX: 54,
          assistY: 48,
          rimX: 91,
          rimY: 50,
          pts: 3,
          headline: 'SPLASH! +3 PTS',
          description: 'J. Tatum drills a step-back 3-pointer from the left wing (assist D. White).',
          primaryPlayerId: 'nba-tatum',
          secondaryPlayerId: 'nba-white',
          fptsAwarded: [{ playerId: 'nba-tatum', delta: 3.5 }, { playerId: 'nba-white', delta: 1.5 }],
          isScore: true,
          isBigPlay: true,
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

      // ==================== NBA GAME 2: DEN @ OKC ====================
      {
        id: 'nba-den-okc',
        sport: 'NBA',
        status: 'LIVE',
        period: 3,
        clockSec: 410, // 6:50 Q3
        away: {
          abbr: 'DEN',
          city: 'Denver',
          name: 'Nuggets',
          record: '23-10',
          color: '#0E2240',
          color2: '#FEC524',
          score: 76,
          stats: { fgm: 29, fga: 59, fgPct: 49.2, tpMade: 8, rebounds: 33, assists: 22, fastBreakPts: 11, turnovers: 8, blocks: 3 },
        },
        home: {
          abbr: 'OKC',
          city: 'Oklahoma City',
          name: 'Thunder',
          record: '28-5',
          color: '#007AC1',
          color2: '#EF3B24',
          score: 81,
          stats: { fgm: 31, fga: 62, fgPct: 50.0, tpMade: 10, rebounds: 30, assists: 20, fastBreakPts: 16, turnovers: 6, blocks: 6 },
        },
        possession: 'home',
        shotClock: 18,
        shots: [
          { x: 19, y: 44, made: true, teamSide: 'home', pts: 2 },
          { x: 82, y: 50, made: true, teamSide: 'away', pts: 2 },
          { x: 28, y: 78, made: true, teamSide: 'home', pts: 3 },
        ],
        winProbHome: 64,
        winProbHistory: [55, 58, 60, 57, 63, 64],
        lastPlay: {
          id: 'init-nba-2',
          sport: 'NBA',
          kind: 'drive',
          result: 'made',
          teamSide: 'home',
          teamAbbr: 'OKC',
          clock: 'Q3 7:02',
          fromX: 29,
          fromY: 62,
          assistX: null,
          assistY: null,
          rimX: 9,
          rimY: 50,
          pts: 2,
          headline: 'AND-1 DRIVE! +2 PTS',
          description: 'S. Gilgeous-Alexander euro-steps through the lane for a smooth finger roll!',
          primaryPlayerId: 'nba-sga',
          secondaryPlayerId: null,
          fptsAwarded: [{ playerId: 'nba-sga', delta: 2.0 }],
          isScore: true,
          isBigPlay: false,
        },
        playLog: [],
        players: [
          makePlayer('nba-jokic', 'Nikola Jokic', '15', 'C', 'DEN', 'NBA', { pts: 25, reb: 13, ast: 11, stl: 2, blk: 1, tpm: 2, fgm: 10, fga: 15, fgPct: 67, tov: 2 }),
          makePlayer('nba-murray', 'Jamal Murray', '27', 'PG', 'DEN', 'NBA', { pts: 19, reb: 3, ast: 6, stl: 1, blk: 0, tpm: 3, fgm: 7, fga: 14, fgPct: 50, tov: 2 }),
          makePlayer('nba-gordon', 'Aaron Gordon', '32', 'PF', 'DEN', 'NBA', { pts: 14, reb: 7, ast: 3, stl: 0, blk: 2, tpm: 1, fgm: 6, fga: 10, fgPct: 60, tov: 1 }),
          makePlayer('nba-sga', 'Shai Gilgeous-Alexander', '2', 'PG', 'OKC', 'NBA', { pts: 28, reb: 5, ast: 7, stl: 3, blk: 1, tpm: 2, fgm: 11, fga: 19, fgPct: 58, tov: 1 }),
          makePlayer('nba-jdub', 'Jalen Williams', '8', 'SF', 'OKC', 'NBA', { pts: 21, reb: 5, ast: 5, stl: 2, blk: 1, tpm: 3, fgm: 8, fga: 15, fgPct: 53, tov: 1 }),
          makePlayer('nba-chet', 'Chet Holmgren', '7', 'C', 'OKC', 'NBA', { pts: 16, reb: 9, ast: 2, stl: 1, blk: 4, tpm: 2, fgm: 6, fga: 11, fgPct: 55, tov: 1 }),
        ],
      },

      // ==================== MLB GAME: NYY @ LAD ====================
      {
        id: 'mlb-nyy-lad',
        sport: 'MLB',
        status: 'LIVE',
        period: 7,
        half: 'BOT', // TOP or BOT
        outs: 1,
        balls: 2,
        strikes: 1,
        bases: [true, true, false], // [1B, 2B, 3B]
        away: {
          abbr: 'NYY',
          city: 'New York',
          name: 'Yankees',
          record: '94-68',
          color: '#1C2841',
          color2: '#C4CED4',
          score: 4,
          stats: { hits: 8, homeRuns: 2, strikeouts: 9, walks: 3, lob: 5, hardHit: 7 },
        },
        home: {
          abbr: 'LAD',
          city: 'Los Angeles',
          name: 'Dodgers',
          record: '98-64',
          color: '#005A9C',
          color2: '#EF3E42',
          score: 5,
          stats: { hits: 9, homeRuns: 2, strikeouts: 8, walks: 4, lob: 6, hardHit: 9 },
        },
        possession: 'home',
        winProbHome: 69,
        winProbHistory: [50, 44, 53, 49, 62, 66, 69],
        lastPitch: { x: 64, y: 38, speed: 98, type: '4-Seam Fastball', call: 'BALL' },
        lastPlay: {
          id: 'init-mlb-1',
          sport: 'MLB',
          kind: 'double',
          result: 'hit',
          teamSide: 'home',
          teamAbbr: 'LAD',
          clock: 'BOT 7 • 1 OUT',
          landX: 78,
          landY: 24,
          exitVelo: 109,
          distance: 374,
          headline: 'RBI DOUBLE • 109 MPH',
          description: 'S. Ohtani rips a 109 MPH laser into the right-center gap for a go-ahead RBI double!',
          primaryPlayerId: 'mlb-ohtani',
          secondaryPlayerId: 'mlb-cole',
          fptsAwarded: [{ playerId: 'mlb-ohtani', delta: 5.0 }],
          isScore: true,
          isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('mlb-judge', 'Aaron Judge', '99', 'CF', 'NYY', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 2, runs: 1, bb: 1, so: 1, exitVelo: 114 }),
          makePlayer('mlb-soto', 'Juan Soto', '22', 'RF', 'NYY', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 1, runs: 2, bb: 1, so: 0, exitVelo: 108 }),
          makePlayer('mlb-stanton', 'Giancarlo Stanton', '27', 'DH', 'NYY', 'MLB', { hits: 1, ab: 3, hr: 0, rbi: 1, runs: 0, bb: 0, so: 1, exitVelo: 116 }),
          makePlayer('mlb-cole', 'Gerrit Cole', '45', 'P', 'NYY', 'MLB', { hits: 0, ab: 0, hr: 0, rbi: 0, runs: 0, bb: 2, so: 8, er: 3, exitVelo: 0 }),
          makePlayer('mlb-ohtani', 'Shohei Ohtani', '17', 'DH', 'LAD', 'MLB', { hits: 3, ab: 4, hr: 1, rbi: 3, runs: 2, bb: 0, so: 1, exitVelo: 115 }),
          makePlayer('mlb-betts', 'Mookie Betts', '50', 'SS', 'LAD', 'MLB', { hits: 2, ab: 3, hr: 0, rbi: 1, runs: 2, bb: 1, so: 0, exitVelo: 102 }),
          makePlayer('mlb-freeman', 'Freddie Freeman', '5', '1B', 'LAD', 'MLB', { hits: 2, ab: 3, hr: 1, rbi: 1, runs: 1, bb: 1, so: 0, exitVelo: 106 }),
          makePlayer('mlb-glasnow', 'Tyler Glasnow', '31', 'P', 'LAD', 'MLB', { hits: 0, ab: 0, hr: 0, rbi: 0, runs: 0, bb: 2, so: 9, er: 3, exitVelo: 0 }),
        ],
      },

      // ==================== NHL GAME: EDM @ FLA ====================
      {
        id: 'nhl-edm-fla',
        sport: 'NHL',
        status: 'LIVE',
        period: 3,
        clockSec: 495, // 8:15 P3
        powerPlay: null, // 'away' | 'home' | null
        away: {
          abbr: 'EDM',
          city: 'Edmonton',
          name: 'Oilers',
          record: '25-11-3',
          color: '#FF4C00',
          color2: '#041E42',
          score: 3,
          stats: { sog: 29, hits: 24, faceoffPct: 53, saves: 25, ppGoals: 1, blockedShots: 14 },
        },
        home: {
          abbr: 'FLA',
          city: 'Florida',
          name: 'Panthers',
          record: '26-10-2',
          color: '#C8102E',
          color2: '#B9975B',
          score: 3,
          stats: { sog: 28, hits: 31, faceoffPct: 47, saves: 26, ppGoals: 1, blockedShots: 16 },
        },
        possession: 'away',
        winProbHome: 51,
        winProbHistory: [50, 56, 48, 52, 46, 51],
        lastPlay: {
          id: 'init-nhl-1',
          sport: 'NHL',
          kind: 'goal',
          result: 'goal',
          teamSide: 'away',
          teamAbbr: 'EDM',
          clock: 'P3 8:42',
          fromX: 74,
          fromY: 32,
          passX: 66,
          passY: 66,
          goalX: 92,
          goalY: 50,
          headline: 'GOAL! ONE-TIMER',
          description: 'C. McDavid threads a cross-ice saucer pass to L. Draisaitl who blasts a one-timer top shelf!',
          primaryPlayerId: 'nhl-draisaitl',
          secondaryPlayerId: 'nhl-mcdavid',
          fptsAwarded: [{ playerId: 'nhl-draisaitl', delta: 6.9 }, { playerId: 'nhl-mcdavid', delta: 4.0 }],
          isScore: true,
          isBigPlay: true,
        },
        playLog: [],
        players: [
          makePlayer('nhl-mcdavid', 'Connor McDavid', '97', 'C', 'EDM', 'NHL', { goals: 1, assists: 2, pts: 3, sog: 5, hits: 1, saves: 0, blk: 0 }),
          makePlayer('nhl-draisaitl', 'Leon Draisaitl', '29', 'C', 'EDM', 'NHL', { goals: 2, assists: 1, pts: 3, sog: 6, hits: 2, saves: 0, blk: 1 }),
          makePlayer('nhl-hyman', 'Zach Hyman', '18', 'LW', 'EDM', 'NHL', { goals: 0, assists: 1, pts: 1, sog: 4, hits: 3, saves: 0, blk: 1 }),
          makePlayer('nhl-skinner', 'Stuart Skinner', '74', 'G', 'EDM', 'NHL', { goals: 0, assists: 0, pts: 0, sog: 0, hits: 0, saves: 25, blk: 0 }),
          makePlayer('nhl-barkov', 'Aleksander Barkov', '16', 'C', 'FLA', 'NHL', { goals: 1, assists: 1, pts: 2, sog: 4, hits: 3, saves: 0, blk: 2 }),
          makePlayer('nhl-tkachuk', 'Matthew Tkachuk', '19', 'LW', 'FLA', 'NHL', { goals: 1, assists: 2, pts: 3, sog: 5, hits: 5, saves: 0, blk: 0 }),
          makePlayer('nhl-reinhart', 'Sam Reinhart', '13', 'RW', 'FLA', 'NHL', { goals: 1, assists: 0, pts: 1, sog: 4, hits: 1, saves: 0, blk: 1 }),
          makePlayer('nhl-bobrovsky', 'Sergei Bobrovsky', '72', 'G', 'FLA', 'NHL', { goals: 0, assists: 0, pts: 0, sog: 0, hits: 0, saves: 26, blk: 0 }),
        ],
      },
    ];

    // Seed initial play log with each game's opening highlight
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

  // Default user customization preferences (all customizable & persisted to localStorage)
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
        'nfl-cmc',
        'nfl-arsb',
        'nba-tatum',
        'nba-jokic',
        'mlb-ohtani',
        'nhl-mcdavid',
      ],
      watchedTeamAbbrs: ['BUF', 'KC', 'BOS', 'LAD', 'EDM'],
      activeSports: ['NFL', 'NBA', 'MLB', 'NHL'],
      scoringFormat: 'PPR',
      theme: 'broadcast',
      playerColumns: playerCols,
      teamMetrics: teamMetrics,
      alertsEnabled: true,
      redZoneAlerts: true,
      autoSwitchBigPlay: false,
    };
  };
})(window.FantasyCast);
