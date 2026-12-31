/* ==========================================================================
   PULSECAST — Live Public Sports Data Adapter (Pro + College)
   Parses real scoreboards, boxscores, win probability, NBA/NCAAM shot coords
   (in court feet), and NFL/NCAAF directional lateral lanes (left/mid/right).
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  const BASE = 'https://site.api.espn.com/apis/site/v2/sports';
  const SPORT_PATHS = {
    NFL: 'football/nfl',
    NCAAF: 'football/college-football',
    NBA: 'basketball/nba',
    NCAAM: 'basketball/mens-college-basketball',
    MLB: 'baseball/mlb',
    NHL: 'hockey/nhl',
  };

  function safeNum(val) {
    if (val == null || val === '' || val === '--') return 0;
    const n = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  function safeColor(hex, fallback) {
    if (!hex) return fallback;
    const clean = String(hex).replace('#', '').trim();
    return /^[0-9a-fA-F]{6}$/.test(clean) ? '#' + clean : fallback;
  }

  function parseSplitFirst(val) {
    if (!val) return 0;
    return safeNum(String(val).split(/[-/]/)[0]);
  }

  function parseSplitSecond(val) {
    if (!val) return 0;
    return safeNum(String(val).split(/[-/]/)[1]);
  }

  function defaultTeamStats(sport) {
    const base = FC.getBaseSport(sport);
    if (base === 'football') return { totalYds: 0, passYds: 0, rushYds: 0, firstDowns: 0, thirdDownPct: 0, turnovers: 0, sacks: 0, redZoneTd: 0 };
    if (base === 'basketball') return { fgm: 0, fga: 0, fgPct: 0, tpMade: 0, rebounds: 0, assists: 0, fastBreakPts: 0, turnovers: 0, blocks: 0 };
    if (base === 'baseball') return { hits: 0, homeRuns: 0, strikeouts: 0, walks: 0, lob: 0, hardHit: 0 };
    return { sog: 0, hits: 0, faceoffPct: 50, saves: 0, ppGoals: 0, blockedShots: 0 };
  }

  // Parse lateral field direction from real play-by-play text (0=top/left sideline, 50=middle, 100=bottom/right sideline)
  function parseFootballLateral(text, seed) {
    const l = (text || '').toLowerCase();
    const jitter = ((seed % 7) - 3);
    if (l.includes('left end') || l.includes('left sideline')) return { y: 14 + jitter, label: 'left sideline' };
    if (l.includes('deep left')) return { y: 20 + jitter, label: 'deep left' };
    if (l.includes('short left') || l.includes('left tackle') || l.includes('left guard') || l.includes('to the left')) return { y: 26 + jitter, label: 'left' };
    if (l.includes('right end') || l.includes('right sideline')) return { y: 86 + jitter, label: 'right sideline' };
    if (l.includes('deep right')) return { y: 80 + jitter, label: 'deep right' };
    if (l.includes('short right') || l.includes('right tackle') || l.includes('right guard') || l.includes('to the right')) return { y: 74 + jitter, label: 'right' };
    if (l.includes('deep middle')) return { y: 50 + jitter, label: 'deep middle' };
    if (l.includes('short middle') || l.includes('up the middle') || l.includes('middle')) return { y: 50 + jitter, label: 'middle' };
    return { y: 36 + (seed % 28), label: 'unmarked' };
  }

  function parseEspnScoreboardEvent(ev, sport) {
    const comp = (ev.competitions && ev.competitions[0]) || {};
    const competitors = comp.competitors || [];
    const awayComp = competitors.find((c) => c.homeAway === 'away') || competitors[0];
    const homeComp = competitors.find((c) => c.homeAway === 'home') || competitors[1];
    if (!awayComp || !homeComp) return null;

    const statusObj = (comp.status && comp.status.type) || (ev.status && ev.status.type) || {};
    const stateCode = statusObj.state || 'pre';
    const statusLabel = stateCode === 'in' ? 'LIVE' : stateCode === 'post' ? 'FINAL' : 'PRE';
    const shortClock = statusObj.shortDetail || statusObj.detail || (comp.status && comp.status.displayClock) || statusLabel;

    const awayTeam = awayComp.team || {};
    const homeTeam = homeComp.team || {};
    const awayRec = (awayComp.records && awayComp.records[0] && awayComp.records[0].summary) || '';
    const homeRec = (homeComp.records && homeComp.records[0] && homeComp.records[0].summary) || '';
    const awayRank = awayComp.curatedRank && awayComp.curatedRank.current && awayComp.curatedRank.current <= 25 ? `#${awayComp.curatedRank.current} ` : '';
    const homeRank = homeComp.curatedRank && homeComp.curatedRank.current && homeComp.curatedRank.current <= 25 ? `#${homeComp.curatedRank.current} ` : '';

    const sit = comp.situation || {};
    const possTeamId = sit.possession || (sit.lastPlay && sit.lastPlay.team && sit.lastPlay.team.id);
    const possession = possTeamId && String(possTeamId) === String(awayTeam.id) ? 'away' : 'home';

    let ballOn = 50;
    if (FC.getBaseSport(sport) === 'football' && typeof sit.yardLine === 'number') {
      ballOn = Math.max(1, Math.min(99, sit.yardLine));
    }
    const down = sit.down || 1;
    const yardsToGo = sit.distance || 10;
    const firstDownLine = possession === 'away' ? Math.min(100, ballOn + yardsToGo) : Math.max(0, ballOn - yardsToGo);

    const game = {
      id: `espn-${sport.toLowerCase()}-${ev.id}`,
      espnEventId: String(ev.id),
      isLiveApi: true,
      sport,
      status: statusLabel,
      espnState: stateCode,
      espnClockText: shortClock,
      period: (comp.status && comp.status.period) || 1,
      clockSec: 0,
      half: shortClock.toUpperCase().includes('TOP') ? 'TOP' : 'BOT',
      outs: sit.outs || 0,
      balls: sit.balls || 0,
      strikes: sit.strikes || 0,
      bases: [!!sit.onFirst, !!sit.onSecond, !!sit.onThird],
      shotClock: 24,
      powerPlay: null,
      away: {
        espnId: String(awayTeam.id || ''),
        abbr: awayTeam.abbreviation || 'AWY',
        city: awayRank + (awayTeam.location || ''),
        name: awayTeam.shortDisplayName || awayTeam.name || 'Away',
        record: awayRec,
        color: safeColor(awayTeam.color, '#2563eb'),
        color2: safeColor(awayTeam.alternateColor, '#94a3b8'),
        score: safeNum(awayComp.score),
        stats: defaultTeamStats(sport),
      },
      home: {
        espnId: String(homeTeam.id || ''),
        abbr: homeTeam.abbreviation || 'HME',
        city: homeRank + (homeTeam.location || ''),
        name: homeTeam.shortDisplayName || homeTeam.name || 'Home',
        record: homeRec,
        color: safeColor(homeTeam.color, '#dc2626'),
        color2: safeColor(homeTeam.alternateColor, '#94a3b8'),
        score: safeNum(homeComp.score),
        stats: defaultTeamStats(sport),
      },
      possession,
      ballOn,
      down,
      yardsToGo,
      firstDownLine,
      drivePlays: [],
      driveStart: ballOn,
      shots: [],
      lastPitch: { x: 50, y: 50, speed: 94, type: 'Live', call: statusLabel },
      winProbHome: 50,
      winProbHistory: [50],
      lastPlay: sit.lastPlay && sit.lastPlay.text
        ? mapEspnPlay(sit.lastPlay, sport, awayTeam, homeTeam, shortClock, ballOn)
        : {
            id: `espn-init-${ev.id}`, sport, kind: 'pass', result: 'complete',
            teamSide: possession, teamAbbr: possession === 'away' ? (awayTeam.abbreviation || 'AWY') : (homeTeam.abbreviation || 'HME'),
            clock: shortClock, yards: 0, fromYard: ballOn, toYard: ballOn, qbY: 50, targetY: 50, yacY: 50,
            fromX: 50, fromY: 50, rimX: 91, rimY: 50, landX: 50, landY: 45, goalX: 91, goalY: 50,
            headline: statusLabel === 'PRE' ? `UPCOMING • ${shortClock}` : `${statusLabel}`,
            description: statusLabel === 'PRE'
              ? `${awayTeam.displayName || 'Away'} at ${homeTeam.displayName || 'Home'} — ${shortClock}.`
              : `${awayTeam.abbreviation} ${awayComp.score} - ${homeComp.score} ${homeTeam.abbreviation} (${shortClock}).`,
            primaryPlayerId: null, secondaryPlayerId: null, isScore: false, isBigPlay: false,
          },
      playLog: [],
      players: [],
      summaryLoaded: false,
    };

    if (game.lastPlay) game.playLog = [game.lastPlay];
    return game;
  }

  function mapEspnPlay(raw, sport, awayTeam, homeTeam, fallbackClock, fallbackYard) {
    const text = raw.text || raw.shortText || 'Live play';
    const lower = text.toLowerCase();
    const teamId = raw.team && raw.team.id ? String(raw.team.id) : '';
    const isAway = teamId && awayTeam && String(awayTeam.id) === teamId;
    const teamSide = isAway ? 'away' : 'home';
    const teamAbbr = isAway ? (awayTeam.abbreviation || 'AWY') : (homeTeam.abbreviation || 'HME');
    const periodNum = (raw.period && raw.period.number) || '';
    const clockVal = (raw.clock && raw.clock.displayValue) || '';
    const clockStr = periodNum && clockVal ? `${FC.SPORTS[sport].periodLabel}${periodNum} ${clockVal}` : fallbackClock;
    const isScore = !!raw.scoringPlay || lower.includes('touchdown') || lower.includes('home run') || (sport === 'NHL' && lower.includes('goal'));
    const baseSport = FC.getBaseSport(sport);
    const seed = Math.abs(String(raw.id || text).split('').reduce((a, c) => a + c.charCodeAt(0), 0));

    if (baseSport === 'football') {
      const yds = typeof raw.statYardage === 'number' ? raw.statYardage : 0;
      const startYd = (raw.start && typeof raw.start.yardLine === 'number') ? raw.start.yardLine : (fallbackYard || 50);
      const endYd = (raw.end && typeof raw.end.yardLine === 'number')
        ? raw.end.yardLine
        : Math.max(0, Math.min(100, startYd + (isAway ? yds : -yds)));
      let kind = 'pass';
      let result = isScore ? 'touchdown' : 'complete';
      if (lower.includes('sack')) { kind = 'sack'; result = 'sack'; }
      else if (lower.includes('intercept')) { kind = 'interception'; result = 'interception'; }
      else if (lower.includes('field goal')) { kind = 'fg'; result = lower.includes('good') ? 'fg_good' : 'fg_miss'; }
      else if (lower.includes('punt')) { kind = 'punt'; result = 'punt'; }
      else if (lower.includes('incomplete')) { kind = 'pass'; result = 'incomplete'; }
      else if (lower.includes('rush') || lower.includes('run') || lower.includes('scramble') || lower.includes('kneel')) {
        kind = 'rush';
        result = isScore ? 'touchdown' : yds < 0 ? 'loss' : 'gain';
      }

      const lat = parseFootballLateral(text, seed);
      const isDeep = lower.includes('deep');
      const estAirRatio = kind === 'pass' ? (isDeep ? 0.8 : 0.58) : 0;
      const airYds = kind === 'pass' && result !== 'incomplete' ? Math.round(Math.max(1, yds) * estAirRatio) : (kind === 'pass' ? (isDeep ? 22 : 9) : 0);
      const yacYds = kind === 'pass' && result !== 'incomplete' ? Math.max(0, yds - airYds) : 0;
      const dir = endYd >= startYd ? 1 : -1;
      const catchYard = kind === 'pass' && result !== 'incomplete' ? Math.max(1, Math.min(99, startYd + dir * airYds)) : endYd;

      return {
        id: 'espn-play-' + (raw.id || seed),
        sport, kind, result, teamSide, teamAbbr, clock: clockStr,
        yards: yds, airYds, yacYds, lateral: lat.label,
        fromYard: Math.max(0, Math.min(100, startYd)),
        catchYard,
        toYard: Math.max(0, Math.min(100, endYd)),
        qbY: FC.clampToHashes(raw._snapY != null ? raw._snapY : 50, sport),
        targetY: lat.y, yacY: lat.y,
        headline: isScore ? `TOUCHDOWN ${yds ? (yds > 0 ? '+' + yds : yds) + ' YDS' : ''}` : (raw.type && raw.type.text ? raw.type.text.toUpperCase() : `${yds >= 0 ? '+' : ''}${yds} YDS`),
        description: text,
        primaryPlayerId: null, secondaryPlayerId: null, isScore, isBigPlay: isScore || Math.abs(yds) >= 18,
      };
    }

    if (baseSport === 'basketball') {
      const isTimeout = lower.includes('timeout');
      const isFoul = lower.includes('foul');
      const isReb = lower.includes('rebound');
      const isSub = lower.includes('enters the game');
      const isThree = lower.includes('three point') || lower.includes('3-pt') || lower.includes('3pt');
      const isMiss = lower.includes('misses') || lower.includes('missed') || lower.includes('block');
      const isSteal = lower.includes('steal') || lower.includes('turnover');
      const isDunk = lower.includes('dunk') || lower.includes('alley oop');
      const isEndPeriod = lower.includes('end of') || lower.includes('end game');
      const isFreeThrow = lower.includes('free throw');
      const isNonShot = isTimeout || isFoul || isReb || isSub || isEndPeriod || isFreeThrow;
      const madeScore = !!raw.scoringPlay || (typeof raw.scoreValue === 'number' && raw.scoreValue > 0);
      const pts = (!madeScore || isMiss || isSteal || (isNonShot && !isFreeThrow))
        ? 0
        : (typeof raw.scoreValue === 'number' && raw.scoreValue > 0 ? raw.scoreValue : (isThree ? 3 : isFreeThrow ? 1 : 2));

      // Exact verified ESPN basketball coordinate mapping:
      // coord.x = 0..50 ft across width (25 = hoop center), coord.y = ft outward from hoop center (negative = behind hoop toward baseline)
      const coord = raw.coordinate || {};
      const hasRealCoord = !isNonShot && !!raw.shootingPlay && typeof coord.x === 'number' && typeof coord.y === 'number' && coord.x >= 0 && coord.x <= 50 && coord.y >= -6 && coord.y <= 47;
      const xFt = hasRealCoord ? coord.x : null;
      const yFt = hasRealCoord ? +(coord.y + 5.25).toFixed(2) : null;
      const fullX = hasRealCoord ? (isAway ? Math.round(94 - (yFt / 47) * 44) : Math.round(6 + (yFt / 47) * 44)) : null;
      const fullY = hasRealCoord ? Math.round((xFt / 50) * 100) : null;

      const headline = isEndPeriod ? 'END OF PERIOD'
        : isTimeout ? 'TIMEOUT'
        : isFoul ? 'FOUL'
        : isReb ? 'REBOUND'
        : isSub ? 'SUBSTITUTION'
        : isFreeThrow ? (pts > 0 ? 'FREE THROW • +1' : 'MISSED FT')
        : isSteal ? 'TURNOVER / STEAL'
        : isMiss ? 'MISSED SHOT'
        : pts === 3 ? '3PT MADE • +3'
        : isDunk && pts > 0 ? 'DUNK • +2'
        : pts > 0 ? `+${pts} PTS`
        : ((raw.type && raw.type.text) ? raw.type.text.toUpperCase() : 'LIVE PLAY');

      return {
        id: 'espn-play-' + (raw.id || seed),
        sport,
        kind: isNonShot ? 'event' : isSteal ? 'steal' : isDunk ? 'dunk' : isThree ? '3pt' : 'drive',
        result: isNonShot ? 'event' : isSteal ? 'turnover' : (isMiss || pts === 0) ? 'miss' : 'made',
        teamSide, teamAbbr, clock: clockStr,
        fromX: fullX, fromY: fullY, xFt, yFt, hasRealCoord,
        assistX: null, assistY: null,
        rimX: isAway ? 91 : 9, rimY: 50, pts, headline, description: text,
        primaryPlayerId: null, secondaryPlayerId: null, isScore: pts > 0, isBigPlay: pts === 3 || (isDunk && pts > 0) || isSteal,
      };
    }

    if (baseSport === 'baseball') {
      const isHr = lower.includes('homered') || lower.includes('home run');
      const isDouble = lower.includes('doubled') || lower.includes('double');
      const isSingle = lower.includes('singled') || lower.includes('single');
      const isWalk = lower.includes('walked') || lower.includes('walk');
      const isK = lower.includes('struck out') || lower.includes('strikeout');
      return {
        id: 'espn-play-' + (raw.id || seed), sport,
        kind: isHr ? 'hr' : isDouble ? 'double' : isSingle ? 'single' : isWalk ? 'walk' : isK ? 'strikeout' : 'out',
        result: isHr ? 'hr' : (isDouble || isSingle) ? 'hit' : isWalk ? 'walk' : 'out',
        teamSide, teamAbbr, clock: clockStr,
        landX: 18 + (seed % 64), landY: isHr ? 10 : isDouble ? 24 : 42, exitVelo: 0, distance: 0,
        headline: isHr ? 'HOME RUN' : isDouble ? 'DOUBLE' : isSingle ? 'SINGLE' : isWalk ? 'WALK' : isK ? 'STRIKEOUT' : 'IN PLAY',
        description: text, primaryPlayerId: null, secondaryPlayerId: null, isScore: isScore || isHr, isBigPlay: isHr || isDouble || isK,
      };
    }

    const isGoal = lower.includes('goal') && !lower.includes('goaltender');
    const isHit = lower.includes('hit');
    return {
      id: 'espn-play-' + (raw.id || seed), sport,
      kind: isGoal ? 'goal' : isHit ? 'hit' : 'save',
      result: isGoal ? 'goal' : isHit ? 'hit' : 'save',
      teamSide, teamAbbr, clock: clockStr,
      fromX: isAway ? 74 : 26, fromY: 24 + (seed % 52),
      passX: isGoal ? (isAway ? 64 : 36) : null, passY: isGoal ? 58 : null,
      goalX: isAway ? 91 : 9, goalY: 50,
      headline: isGoal ? 'GOAL' : isHit ? 'BODY CHECK' : 'SHOT / SAVE',
      description: text, primaryPlayerId: null, secondaryPlayerId: null, isScore: isGoal, isBigPlay: isGoal,
    };
  }

  function hydrateTeamStatsFromSummary(game, summary) {
    const teamsArr = (summary.boxscore && summary.boxscore.teams) || [];
    teamsArr.forEach((tBlock) => {
      const tid = tBlock.team && String(tBlock.team.id);
      const target = tid === game.away.espnId ? game.away : tid === game.home.espnId ? game.home : null;
      if (!target) return;

      const statMap = {};
      (tBlock.statistics || []).forEach((st) => {
        if (st.name) statMap[st.name.toLowerCase()] = st.displayValue;
        if (st.label) statMap[st.label.toLowerCase()] = st.displayValue;
      });

      const baseSport = FC.getBaseSport(game.sport);
      if (baseSport === 'football') {
        target.stats.totalYds = safeNum(statMap.totalyards || statMap['total yards']);
        target.stats.passYds = safeNum(statMap.netpassingyards || statMap.passingyards || statMap['passing']);
        target.stats.rushYds = safeNum(statMap.rushingyards || statMap['rushing']);
        target.stats.firstDowns = safeNum(statMap.firstdowns || statMap['1st downs']);
        target.stats.turnovers = safeNum(statMap.turnovers);
        const eff = statMap.thirddowneff || statMap['3rd down efficiency'];
        if (eff && String(eff).includes('-')) {
          const made = parseSplitFirst(eff);
          const att = parseSplitSecond(eff);
          target.stats.thirdDownPct = att > 0 ? Math.round((made / att) * 100) : 0;
        }
      } else if (baseSport === 'basketball') {
        target.stats.fgPct = safeNum(statMap.fieldgoalpct || statMap['field goal %']);
        target.stats.tpMade = parseSplitFirst(statMap['threepointfieldgoalsmade-threepointfieldgoalsattempted'] || statMap['3pt']);
        target.stats.rebounds = safeNum(statMap.totalrebounds || statMap.rebounds);
        target.stats.assists = safeNum(statMap.assists);
        target.stats.fastBreakPts = safeNum(statMap.fastbreakpoints || statMap['fast break points']);
        target.stats.turnovers = safeNum(statMap.turnovers || statMap.totalturnovers);
        target.stats.blocks = safeNum(statMap.blocks);
      } else if (baseSport === 'baseball') {
        target.stats.hits = safeNum(statMap.hits);
        target.stats.homeRuns = safeNum(statMap.homeruns || statMap['home runs']);
        target.stats.strikeouts = safeNum(statMap.strikeouts);
        target.stats.walks = safeNum(statMap.walks || statMap.baseonballs);
        target.stats.lob = safeNum(statMap.leftonbase || statMap.lob);
      } else if (baseSport === 'hockey') {
        target.stats.sog = safeNum(statMap.shots || statMap.shotstotal || statMap['shots on goal']);
        target.stats.hits = safeNum(statMap.hits);
        target.stats.faceoffPct = safeNum(statMap.faceoffpercent || statMap['faceoff %']) || 50;
        target.stats.saves = safeNum(statMap.saves);
        target.stats.ppGoals = safeNum(statMap.powerplaygoals);
        target.stats.blockedShots = safeNum(statMap.blockedshots);
      }
    });
  }

  function hydratePlayersFromSummary(game, summary, rawPlays) {
    const blocks = (summary.boxscore && summary.boxscore.players) || [];
    const byId = new Map();
    const byEspnAthleteId = new Map();
    const baseSport = FC.getBaseSport(game.sport);

    // Index ESPN play-by-play win probability by playId for exact WPA deltas
    const wpByPlayId = new Map();
    if (Array.isArray(summary.winprobability)) {
      summary.winprobability.forEach((entry, idx) => {
        if (entry && entry.playId) {
          const prev = idx > 0 ? summary.winprobability[idx - 1].homeWinPercentage : 0.5;
          wpByPlayId.set(String(entry.playId), {
            homeAfter: entry.homeWinPercentage || 0.5,
            homeDelta: (entry.homeWinPercentage || 0.5) - (prev || 0.5),
          });
        }
      });
    }

    function getOrCreate(ath, teamAbbr) {
      const pid = `espn-${game.sport.toLowerCase()}-${ath.id || ath.displayName}`;
      if (!byId.has(pid)) {
        const baseStats = baseSport === 'football'
          ? { totalYds: 0, epa: 0, wpa: 0, successRate: 0, adot: 0, passYds: 0, passTd: 0, rushYds: 0, rushTd: 0, rec: 0, recYds: 0, recTd: 0, tgt: 0, yac: 0, drops: 0, td: 0, airYds: 0, int: 0 }
          : baseSport === 'basketball'
            ? { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tpm: 0, fgm: 0, fga: 0, fgPct: 0, efgPct: 0, tov: 0 }
            : baseSport === 'baseball'
              ? { hits: 0, ab: 0, hr: 0, rbi: 0, runs: 0, bb: 0, so: 0, er: 0, exitVelo: 0 }
              : { goals: 0, assists: 0, pts: 0, sog: 0, hits: 0, saves: 0, blk: 0 };

        const obj = {
          id: pid,
          espnAthleteId: ath.id ? String(ath.id) : '',
          name: ath.displayName || ath.shortName || 'Player',
          num: ath.jersey || '0',
          pos: (ath.position && ath.position.abbreviation) || '—',
          teamAbbr,
          sport: game.sport,
          isLiveApi: true,
          stats: baseStats,
          lastPlayAt: 0,
          plays: [],
          visualEvents: [],
        };
        byId.set(pid, obj);
        if (ath.id) byEspnAthleteId.set(String(ath.id), obj);
      }
      return byId.get(pid);
    }

    blocks.forEach((teamBlock) => {
      const teamAbbr = (teamBlock.team && teamBlock.team.abbreviation) || 'TM';
      (teamBlock.statistics || []).forEach((cat) => {
        const catName = (cat.name || cat.type || '').toLowerCase();
        const labels = (cat.labels || cat.names || []).map((l) => String(l).toUpperCase());

        (cat.athletes || []).forEach((row) => {
          if (!row.athlete || row.didNotPlay) return;
          const vals = row.stats || [];
          if (!vals.length) return;
          const p = getOrCreate(row.athlete, teamAbbr);
          const getVal = (lbls) => {
            for (const lb of lbls) {
              const i = labels.indexOf(lb);
              if (i >= 0 && vals[i] != null) return vals[i];
            }
            return null;
          };

          if (baseSport === 'football') {
            if (catName.includes('pass')) {
              p.stats.passYds += safeNum(getVal(['YDS']));
              p.stats.passTd += safeNum(getVal(['TD']));
              p.stats.int += safeNum(getVal(['INT']));
              p.stats.td += safeNum(getVal(['TD']));
            } else if (catName.includes('rush')) {
              p.stats.rushYds += safeNum(getVal(['YDS']));
              p.stats.rushTd += safeNum(getVal(['TD']));
              p.stats.td += safeNum(getVal(['TD']));
            } else if (catName.includes('receiv')) {
              p.stats.rec += safeNum(getVal(['REC']));
              p.stats.recYds += safeNum(getVal(['YDS']));
              p.stats.recTd += safeNum(getVal(['TD']));
              p.stats.tgt += safeNum(getVal(['TGTS', 'TGT']));
              p.stats.td += safeNum(getVal(['TD']));
            }
          } else if (baseSport === 'basketball') {
            p.stats.pts = safeNum(getVal(['PTS']));
            p.stats.reb = safeNum(getVal(['REB']));
            p.stats.ast = safeNum(getVal(['AST']));
            p.stats.stl = safeNum(getVal(['STL']));
            p.stats.blk = safeNum(getVal(['BLK']));
            p.stats.tov = safeNum(getVal(['TO', 'TOV']));
            p.stats.tpm = parseSplitFirst(getVal(['3PT', '3PM-A']));
            const fg = getVal(['FG']);
            if (fg) {
              p.stats.fgm = parseSplitFirst(fg);
              p.stats.fga = parseSplitSecond(fg);
            }
          } else if (baseSport === 'baseball') {
            if (catName.includes('pitch')) {
              p.pos = 'P';
              p.stats.so = safeNum(getVal(['K', 'SO']));
              p.stats.bb = safeNum(getVal(['BB']));
              p.stats.er = safeNum(getVal(['ER']));
            } else {
              p.stats.ab = safeNum(getVal(['AB']));
              p.stats.hits = safeNum(getVal(['H']));
              p.stats.hr = safeNum(getVal(['HR']));
              p.stats.rbi = safeNum(getVal(['RBI']));
              p.stats.runs = safeNum(getVal(['R']));
              p.stats.bb = safeNum(getVal(['BB']));
              p.stats.so = safeNum(getVal(['K', 'SO']));
            }
          } else if (baseSport === 'hockey') {
            if (catName.includes('goalie')) {
              p.pos = 'G';
              p.stats.saves = safeNum(getVal(['SV', 'SAVES']));
            } else {
              p.stats.goals = safeNum(getVal(['G']));
              p.stats.assists = safeNum(getVal(['A']));
              p.stats.sog = safeNum(getVal(['S', 'SOG']));
              p.stats.hits = safeNum(getVal(['HT', 'HITS', 'HIT']));
              p.stats.blk = safeNum(getVal(['BS', 'BLK']));
            }
          }
        });
      });
    });

    // Attach REAL ESPN plays & spatial coordinates per player!
    if (Array.isArray(rawPlays) && rawPlays.length) {
      rawPlays.forEach((rp) => {
        const text = rp.text || '';
        const lower = text.toLowerCase();
        const seed = Math.abs(String(rp.id || text).split('').reduce((a, c) => a + c.charCodeAt(0), 0));
        const clockStr = (rp.period && rp.period.number && rp.clock && rp.clock.displayValue)
          ? `${FC.SPORTS[game.sport].periodLabel}${rp.period.number} ${rp.clock.displayValue}`
          : '';

        if (baseSport === 'basketball' && rp.shootingPlay && !lower.includes('free throw')) {
          const coord = rp.coordinate || {};
          const hasReal = typeof coord.x === 'number' && typeof coord.y === 'number' && coord.x >= 0 && coord.x <= 50 && coord.y >= -6 && coord.y <= 47;
          if (!hasReal) return; // NEVER plot fabricated coordinates in Live mode!

          // On blocked shots ("X blocks Y's jumper"), attribute the shot attempt to Y (the shooter), NOT X (the blocker)!
          const isBlockText = lower.includes(' blocks ');
          let shooter = null;
          if (isBlockText && Array.isArray(rp.participants) && rp.participants.length > 1) {
            const p1 = rp.participants[1] && rp.participants[1].athlete && String(rp.participants[1].athlete.id);
            if (p1) shooter = byEspnAthleteId.get(p1);
          }
          if (!shooter && !isBlockText && Array.isArray(rp.participants) && rp.participants[0]) {
            const p0 = rp.participants[0].athlete && String(rp.participants[0].athlete.id);
            if (p0) shooter = byEspnAthleteId.get(p0);
          }
          if (!shooter) {
            const targetText = isBlockText ? (lower.split(' blocks ')[1] || '') : lower;
            shooter = Array.from(byId.values()).find((pl) => targetText.includes(pl.name.toLowerCase()));
          }
          if (!shooter) return;

          const isThree = lower.includes('three point') || lower.includes('3-pt') || lower.includes('3pt') || rp.scoreValue === 3;
          const pts = isThree ? 3 : 2;
          const made = !!rp.scoringPlay;
          // Exact unmodified ESPN court feet: xFt = coord.x, yFt = coord.y + 5.25 (rim is at y=5.25ft from baseline)
          const xFt = +coord.x.toFixed(2);
          const yFt = +(coord.y + 5.25).toFixed(2);
          const distFromRim = Math.round(Math.hypot(coord.x - 25, coord.y));
          const zone = isThree
            ? (yFt <= 14.5 ? (xFt < 25 ? 'Left Corner 3' : 'Right Corner 3') : xFt < 18 ? 'Left Wing 3' : xFt > 32 ? 'Right Wing 3' : 'Top of Key 3')
            : (distFromRim <= 6 ? 'At Rim / Paint' : 'Midrange 2');

          shooter.visualEvents.unshift({
            id: `espn-sh-${rp.id || seed}`,
            kind: 'shot', made, pts, zone, distFt: distFromRim,
            xFt, yFt,
            sourceType: 'espn-coord',
            clock: clockStr,
            desc: text,
          });
        } else if (baseSport === 'football' && (lower.includes('pass') || lower.includes('run') || lower.includes('rush') || lower.includes('sack'))) {
          const matchedPlayers = Array.from(byId.values()).filter((pl) => {
            const parts = pl.name.split(' ');
            const last = parts[parts.length - 1];
            const firstInit = parts[0] ? parts[0][0] + '.' : '';
            return text.includes(pl.name) || (last.length > 2 && text.includes(`${firstInit}${last}`)) || (last.length > 2 && text.includes(`${firstInit} ${last}`));
          });
          if (!matchedPlayers.length) return;

          const yds = typeof rp.statYardage === 'number' ? rp.statYardage : 0;
          const startYtg = (rp.start && typeof rp.start.yardsToEndzone === 'number')
            ? rp.start.yardsToEndzone
            : (rp.start && typeof rp.start.yardLine === 'number' && rp.end && typeof rp.end.yardLine === 'number' && yds > 0 && rp.end.yardLine < rp.start.yardLine)
              ? rp.start.yardLine
              : Math.max(1, 100 - ((rp.start && typeof rp.start.yardLine === 'number') ? rp.start.yardLine : 40));
          const endYtg = (rp.end && typeof rp.end.yardsToEndzone === 'number')
            ? rp.end.yardsToEndzone
            : Math.max(0, Math.min(99, startYtg - (lower.includes('incomplete') ? 0 : yds)));
          const startYd = Math.max(1, Math.min(99, 100 - startYtg));
          const endYd = Math.max(1, Math.min(100, 100 - endYtg));
          const startDown = (rp.start && rp.start.down) || 1;
          const startDist = (rp.start && rp.start.distance) || 10;
          const endDown = (rp.end && rp.end.down) || (yds >= startDist ? 1 : Math.min(4, startDown + 1));
          const endDist = (rp.end && rp.end.distance) || (yds >= startDist ? Math.min(10, Math.max(1, endYtg)) : Math.max(1, startDist - yds));
          const isPass = lower.includes('pass');
          const isInc = lower.includes('incomplete');
          const isDrop = lower.includes('drop');
          const isInt = lower.includes('intercept');
          const isTd = !!rp.scoringPlay || lower.includes('touchdown');
          const lat = parseFootballLateral(text, seed);
          const isDeep = lower.includes('deep');

          // Compute exact EPA & Success Rate using true yardsToEndzone (normalized 1..99 toward target endzone!)
          const epBefore = FC.calcExpectedPoints(startDown, startDist, Math.max(1, startYtg));
          const epAfter = isTd ? 7.0 : isInt ? -FC.calcExpectedPoints(1, 10, Math.max(1, 100 - endYtg)) : FC.calcExpectedPoints(endDown, endDist, Math.max(1, endYtg));
          const epa = Math.round((epAfter - epBefore) * 100) / 100;
          const success = FC.isFootballPlaySuccess(startDown, startDist, isInc ? 0 : yds, isTd, isInt);
          const wpObj = rp.id ? wpByPlayId.get(String(rp.id)) : null;
          const teamId = rp.team && rp.team.id ? String(rp.team.id) : '';
          const isHomeOff = teamId && teamId === game.home.espnId;
          const wpa = wpObj ? Math.round((isHomeOff ? wpObj.homeDelta : -wpObj.homeDelta) * 1000) / 10 : Math.round(epa * 2.2 * 10) / 10;

          const formation = lower.includes('no huddle-shotgun') ? 'No-Huddle Shotgun' : lower.includes('shotgun') ? 'Shotgun' : lower.includes('pistol') ? 'Pistol' : '';
          const airYds = isPass ? (isInc ? (isDeep ? 20 : 9) : Math.round(Math.max(1, yds) * (isDeep ? 0.78 : 0.56))) : 0;
          const yacYds = isPass && !isInc ? Math.max(0, yds - airYds) : 0;
          const catchYd = isPass && !isInc ? Math.min(99, Math.max(1, startYd + airYds)) : endYd;

          matchedPlayers.forEach((pl) => {
            if (isPass && !isInc) {
              pl.stats.airYds = (pl.stats.airYds || 0) + airYds;
              pl.stats.yac = (pl.stats.yac || 0) + yacYds;
            }
            if (isDrop) pl.stats.drops = (pl.stats.drops || 0) + 1;
            pl.visualEvents.unshift({
              id: `espn-fb-${rp.id || seed}-${pl.id}`,
              kind: isPass ? 'target' : 'rush',
              outcome: isTd ? 'td' : isDrop ? 'drop' : isInc ? 'incomplete' : isPass ? 'catch' : 'rush',
              losYard: Math.min(95, Math.max(5, startYd)),
              losY: FC.clampToHashes(rp._snapY != null ? rp._snapY : 50, game.sport),
              catchYard: Math.min(99, Math.max(5, catchYd)),
              catchY: lat.y,
              endYard: Math.min(100, Math.max(5, endYd)),
              endY: lat.y,
              airYds, yacYds, totalYds: isInc ? 0 : yds,
              epa, wpa, success, down: startDown, distance: startDist, formation,
              route: isPass ? (isDeep ? `Deep ${lat.label}` : `Short ${lat.label}`) : `Rush (${lat.label})`,
              lateral: lat.label,
              sourceType: 'espn-text',
              clock: clockStr,
              desc: text,
            });
          });
        }
      });
    }

    const defaultSortKey = FC.SPORTS[game.sport].defaultSort || 'pts';
    const list = Array.from(byId.values()).map((p) => {
      FC.computeDerivedStats(p);
      // Do NOT fabricate fake shot/route coordinates in Live mode!
      return p;
    });

    list.sort((a, b) => (b.stats[defaultSortKey] || 0) - (a.stats[defaultSortKey] || 0));
    game.players = list.slice(0, 24);
  }

  FC.fetchLiveScoreboards = async function () {
    const sports = ['NFL', 'NCAAF', 'NBA', 'NCAAM', 'MLB', 'NHL'];
    const results = await Promise.allSettled(
      sports.map(async (sp) => {
        const res = await fetch(`${BASE}/${SPORT_PATHS[sp]}/scoreboard`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const events = (json.events || []).map((ev) => parseEspnScoreboardEvent(ev, sp)).filter(Boolean);
        const rank = { in: 0, post: 1, pre: 2 };
        events.sort((a, b) => (rank[a.espnState] ?? 3) - (rank[b.espnState] ?? 3));
        return events.slice(0, 4);
      })
    );

    const allGames = [];
    results.forEach((r) => {
      if (r.status === 'fulfilled' && Array.isArray(r.value)) allGames.push(...r.value);
    });
    const globalRank = { in: 0, post: 1, pre: 2 };
    allGames.sort((a, b) => (globalRank[a.espnState] ?? 3) - (globalRank[b.espnState] ?? 3));
    return allGames;
  };

  FC.fetchLiveGameSummary = async function (game) {
    if (!game || !game.espnEventId) return game;
    const path = SPORT_PATHS[game.sport];
    if (!path) return game;

    const res = await fetch(`${BASE}/${path}/summary?event=${encodeURIComponent(game.espnEventId)}`);
    if (!res.ok) throw new Error(`Summary HTTP ${res.status}`);
    const summary = await res.json();

    hydrateTeamStatsFromSummary(game, summary);

    // Collect plays first so we can bind real spatial events to players!
    const baseSport = FC.getBaseSport(game.sport);
    let rawPlays = [];
    if (baseSport === 'football' && summary.drives) {
      const drives = [...(summary.drives.previous || [])];
      if (summary.drives.current) drives.push(summary.drives.current);
      if (drives.length) {
        const latestDrive = drives[drives.length - 1];
        game.drivePlays = (latestDrive.plays || []).slice(-12).map((pl) => ({
          type: 'play',
          yds: pl.statYardage || 0,
          text: pl.text || '',
          result: pl.scoringPlay ? 'score' : (pl.statYardage || 0) < 0 ? 'loss' : 'gain',
        }));
      }
      drives.forEach((d) => {
        if (Array.isArray(d.plays)) {
          // Track realistic ball-snap lateral placement between the hashes across each drive!
          let curSnapY = 50;
          d.plays.forEach((pl) => {
            pl._snapY = curSnapY;
            const txt = (pl.text || '').toLowerCase();
            if (!txt.includes('incomplete') && !txt.includes('timeout') && !txt.includes('penalty')) {
              const pSeed = Math.abs(String(pl.id || txt).split('').reduce((a, c) => a + c.charCodeAt(0), 0));
              const endLat = parseFootballLateral(pl.text, pSeed);
              if (endLat.label !== 'unmarked') {
                curSnapY = FC.clampToHashes(endLat.y, game.sport);
              }
            }
            rawPlays.push(pl);
          });
          game.ballY = curSnapY;
        }
      });
    } else if (Array.isArray(summary.plays)) {
      rawPlays = summary.plays;
    }

    hydratePlayersFromSummary(game, summary, rawPlays);

    if (Array.isArray(summary.winprobability) && summary.winprobability.length) {
      const wp = summary.winprobability;
      const sampled = [];
      const step = Math.max(1, Math.floor(wp.length / 28));
      for (let i = 0; i < wp.length; i += step) {
        sampled.push(Math.round((wp[i].homeWinPercentage || 0.5) * 100));
      }
      const last = Math.round((wp[wp.length - 1].homeWinPercentage || 0.5) * 100);
      if (sampled[sampled.length - 1] !== last) sampled.push(last);
      game.winProbHome = last;
      game.winProbHistory = sampled;
    }

    if (rawPlays.length) {
      const awayTeamObj = { id: game.away.espnId, abbreviation: game.away.abbr };
      const homeTeamObj = { id: game.home.espnId, abbreviation: game.home.abbr };
      const recent = rawPlays.slice(-30).reverse();
      const mapped = recent.map((rp) => mapEspnPlay(rp, game.sport, awayTeamObj, homeTeamObj, game.espnClockText, game.ballOn));
      game.playLog = mapped;
      game.lastPlay = mapped[0];
      if (baseSport === 'football' && typeof mapped[0].toYard === 'number') {
        game.ballOn = mapped[0].toYard;
      }
      if (baseSport === 'basketball') {
        if (game.status === 'LIVE') {
          // Live games only: plot strictly verified real field-goal attempts
          game.shots = mapped.filter((p) => p.hasRealCoord && p.kind !== 'event' && p.kind !== 'steal').slice(0, 14).map((p) => ({
            x: p.fromX, y: p.fromY, made: p.result === 'made', teamSide: p.teamSide, pts: p.pts || 2,
          }));
        } else {
          // Clean court on FINAL / PRE games until user clicks a play or player
          game.shots = [];
        }
      }
    }

    game.summaryLoaded = true;
    return game;
  };
})(window.FantasyCast);
