/* ==========================================================================
   PULSECAST — Live Multi-Sport Play-by-Play Demo Engine (Pure Analytics)
   Generates rules-accurate plays with true court-feet & lateral field coords
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  let playSeq = 100;

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function articleFor(num) {
    const n = Math.abs(Math.round(num));
    return n === 8 || n === 11 || n === 18 || (n >= 80 && n <= 89) ? 'an' : 'a';
  }

  FC.formatClock = function (game) {
    if (game.isLiveApi && game.espnClockText) {
      return game.espnClockText;
    }
    if (game.sport === 'MLB') {
      return `${game.half} ${game.period}`;
    }
    const mins = Math.floor(game.clockSec / 60);
    const secs = game.clockSec % 60;
    const prefix = FC.SPORTS[game.sport].periodLabel + game.period;
    return `${prefix} ${mins}:${secs < 10 ? '0' + secs : secs}`;
  };

  FC.formatNflBallSpot = function (game) {
    const b = Math.round(game.ballOn);
    if (b === 50) return '50 YD';
    if (b < 50) return `${game.away.abbr} ${b}`;
    return `${game.home.abbr} ${100 - b}`;
  };

  FC.isNflRedZone = function (game) {
    if (FC.getBaseSport(game.sport) !== 'football') return false;
    return game.possession === 'away' ? game.ballOn >= 80 : game.ballOn <= 20;
  };

  FC.formatSituation = function (game) {
    if (game.isLiveApi && game.status !== 'LIVE') {
      return game.status === 'FINAL' ? 'FINAL • CLICK ANY PLAY TO INSPECT' : 'UPCOMING MATCHUP';
    }
    const base = FC.getBaseSport(game.sport);
    if (base === 'football') {
      const ord = ['1ST', '2ND', '3RD', '4TH'][clamp(game.down - 1, 0, 3)];
      const distToGoal = game.possession === 'away' ? 100 - game.ballOn : game.ballOn;
      const toGo = game.yardsToGo >= distToGoal ? 'GOAL' : game.yardsToGo;
      const rz = FC.isNflRedZone(game) ? ' • RED ZONE' : '';
      return `${ord} & ${toGo} • ${FC.formatNflBallSpot(game)}${rz}`;
    }
    if (base === 'basketball') {
      const possTeam = game[game.possession].abbr;
      return `${possTeam} BALL • SHOT CLOCK :${game.shotClock < 10 ? '0' + game.shotClock : game.shotClock}`;
    }
    if (base === 'baseball') {
      const basesCount = game.bases.filter(Boolean).length;
      const baseText = basesCount === 3 ? 'BASES LOADED' : basesCount === 0 ? 'BASES EMPTY' : `${basesCount} ON BASE`;
      return `${game.balls}-${game.strikes} • ${game.outs} OUT${game.outs === 1 ? '' : 'S'} • ${baseText}`;
    }
    if (base === 'hockey') {
      const pp = game.powerPlay ? ` • ${game[game.powerPlay].abbr} POWER PLAY` : ' • 5v5 EVEN';
      return `${game[game.possession].abbr} ATTACK${pp}`;
    }
    return 'LIVE';
  };

  function markPlayerPlay(player, play) {
    FC.computeDerivedStats(player);
    player.lastPlayAt = Date.now();
    player.plays.unshift(play);
    if (player.plays.length > 30) player.plays.pop();
  }

  function updateWinProb(game) {
    const diff = game.home.score - game.away.score;
    const baseSport = FC.getBaseSport(game.sport);
    const scale = baseSport === 'basketball' ? 2.4 : baseSport === 'football' ? 3.2 : baseSport === 'baseball' ? 9.5 : 12;
    const base = clamp(Math.round(50 + diff * scale + randInt(-3, 3)), 6, 94);
    game.winProbHome = base;
    game.winProbHistory.push(base);
    if (game.winProbHistory.length > 28) game.winProbHistory.shift();
  }

  // ==================== FOOTBALL SIMULATION (NFL & NCAAF) ====================
  function simulateFootballPlay(game, forceBigPlay) {
    const side = game.possession;
    const defSide = side === 'away' ? 'home' : 'away';
    const offTeam = game[side];
    const defTeam = game[defSide];
    const dir = side === 'away' ? 1 : -1;

    const teamPlayers = game.players.filter((p) => p.teamAbbr === offTeam.abbr);
    const qb = teamPlayers.find((p) => p.pos === 'QB') || teamPlayers[0];
    const rb = teamPlayers.find((p) => p.pos === 'RB') || teamPlayers[1];
    const receivers = teamPlayers.filter((p) => p.pos === 'WR' || p.pos === 'TE');
    const rec = pick(receivers.length ? receivers : [rb]);

    game.clockSec -= randInt(18, 36);
    if (game.clockSec <= 0) {
      game.period = game.period >= 4 ? 1 : game.period + 1;
      game.clockSec = 900;
    }

    const fromYard = game.ballOn;
    const distToGoal = side === 'away' ? 100 - fromYard : fromYard;
    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;

    if (!forceBigPlay && game.down >= 4) {
      if (distToGoal <= 38) {
        const fgDist = distToGoal + 17;
        const good = Math.random() < (fgDist < 48 ? 0.86 : 0.65);
        if (good) offTeam.score += 3;
        const play = {
          id: playId, sport: game.sport, kind: 'fg', result: good ? 'fg_good' : 'fg_miss',
          teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr, yards: 0,
          fromYard, toYard: side === 'away' ? 100 : 0, qbY: 50, targetY: 50, yacY: 50,
          headline: good ? `FG GOOD (${fgDist} YDS)` : `FG WIDE (${fgDist} YDS)`,
          description: good ? `${offTeam.abbr} converts a ${fgDist}-yard field goal (+3).` : `${offTeam.abbr} ${fgDist}-yard field goal sails wide.`,
          primaryPlayerId: null, secondaryPlayerId: null, isScore: good, isBigPlay: good,
        };
        game.possession = defSide;
        game.ballOn = defSide === 'away' ? 25 : 75;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = defSide === 'away' ? 35 : 65;
        game.drivePlays = [];
        game.driveStart = game.ballOn;
        return play;
      } else {
        const puntYds = randInt(38, 52);
        const land = clamp(fromYard + dir * puntYds, 10, 90);
        const play = {
          id: playId, sport: game.sport, kind: 'punt', result: 'punt',
          teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr, yards: puntYds,
          fromYard, toYard: land, qbY: 50, targetY: randInt(25, 75), yacY: 50,
          headline: `PUNT • ${puntYds} YDS`,
          description: `${offTeam.abbr} punts ${puntYds} yards; ${defTeam.abbr} takes over.`,
          primaryPlayerId: null, secondaryPlayerId: null, isScore: false, isBigPlay: false,
        };
        game.possession = defSide;
        game.ballOn = land;
        game.ballY = FC.clampToHashes(play.targetY, game.sport);
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = clamp(land + (defSide === 'away' ? 10 : -10), 0, 100);
        game.drivePlays = [];
        game.driveStart = land;
        return play;
      }
    }

    const r = Math.random();
    let kind;
    if (forceBigPlay) kind = Math.random() < 0.72 ? 'pass_big' : 'rush_big';
    else if (r < 0.44) kind = 'pass_complete';
    else if (r < 0.67) kind = 'rush';
    else if (r < 0.85) kind = 'pass_incomplete';
    else if (r < 0.94) kind = 'sack';
    else kind = 'interception';

    const routes = [
      { name: 'Slant', y: 46, side: 'short middle', dy: 5 },
      { name: 'Post', y: 42, side: 'deep middle', dy: 4 },
      { name: 'Out (Left)', y: 18, side: 'short left', dy: -4 },
      { name: 'Out (Right)', y: 82, side: 'short right', dy: 4 },
      { name: 'Corner (Left)', y: 15, side: 'deep left', dy: -2 },
      { name: 'Dig', y: 54, side: 'middle', dy: -6 },
      { name: 'Flat (Right)', y: 80, side: 'short right', dy: 6 },
      { name: 'Go (Right)', y: 86, side: 'deep right', dy: 0 },
    ];
    const rt = pick(routes);
    // Authentic football snap rule: ball is snapped from current ballY (clamped between hashes from previous play!)
    const qbY = FC.clampToHashes(game.ballY != null ? game.ballY : 50, game.sport);
    const targetY = clamp(rt.y + randInt(-4, 4), 10, 90);
    const yacY = clamp(targetY + rt.dy + randInt(-4, 4), 8, 92);
    let play;

    if (kind === 'pass_complete' || kind === 'pass_big') {
      const rawYds = kind === 'pass_big' ? Math.max(distToGoal, randInt(24, 48)) : randInt(4, 24);
      const yards = Math.min(rawYds, distToGoal);
      const airYds = Math.max(1, Math.round(yards * rand(0.45, 0.85)));
      const yacYds = Math.max(0, yards - airYds);
      const catchYard = clamp(fromYard + dir * airYds, 1, 99);
      const toYard = clamp(fromYard + dir * yards, 0, 100);
      const isTd = toYard === 0 || toYard === 100;

      qb.stats.passYds += yards;
      qb.stats.airYds += airYds;
      rec.stats.rec += 1;
      rec.stats.tgt += 1;
      rec.stats.recYds += yards;
      rec.stats.airYds += airYds;
      rec.stats.yac = (rec.stats.yac || 0) + yacYds;
      offTeam.stats.passYds += yards;
      offTeam.stats.totalYds += yards;

      if (isTd) {
        qb.stats.passTd += 1;
        qb.stats.td += 1;
        rec.stats.recTd += 1;
        rec.stats.td += 1;
        offTeam.score += 7;
        if (distToGoal <= 20) offTeam.stats.redZoneTd += 1;
      }

      play = {
        id: playId, sport: game.sport, kind: 'pass', result: isTd ? 'touchdown' : 'complete',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        yards, airYds, yacYds, route: rt.name, fromYard, catchYard, toYard, qbY, targetY, yacY,
        headline: isTd ? `TOUCHDOWN • +${yards} YDS` : `+${yards} YDS • COMPLETE`,
        description: isTd
          ? `TOUCHDOWN ${offTeam.name.toUpperCase()}! ${qb.name} pass ${rt.side} to ${rec.name} (+${airYds} air, +${yacYds} YAC) for ${articleFor(yards)} ${yards}-yard score.`
          : `${qb.name} pass ${rt.side} to ${rec.name} (${rt.name}: +${airYds} air, +${yacYds} YAC) for ${yards} yards${yards >= game.yardsToGo ? ' — 1ST DOWN.' : '.'}`,
        primaryPlayerId: rec.id, secondaryPlayerId: qb.id,
        isScore: isTd, isBigPlay: yards >= 18 || isTd,
      };

      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normCatch = side === 'away' ? catchYard : 100 - catchYard;
      const normEnd = side === 'away' ? toYard : 100 - toYard;
      const epBefore = FC.calcExpectedPoints(game.down, game.yardsToGo, 100 - normLos);
      const nextDown = yards >= game.yardsToGo ? 1 : Math.min(4, game.down + 1);
      const nextDist = yards >= game.yardsToGo ? Math.min(10, Math.max(1, 100 - normEnd)) : Math.max(1, game.yardsToGo - yards);
      const epAfter = isTd ? 7.0 : FC.calcExpectedPoints(nextDown, nextDist, Math.max(1, 100 - normEnd));
      const epa = Math.round((epAfter - epBefore) * 100) / 100;
      const success = FC.isFootballPlaySuccess(game.down, game.yardsToGo, yards, isTd, false);
      const visEv = {
        id: playId + '-rec', kind: 'target', outcome: isTd ? 'td' : 'catch',
        losYard: normLos, losY: qbY, catchYard: normCatch, catchY: targetY, endYard: normEnd, endY: yacY,
        airYds, yacYds, totalYds: yards, epa, wpa: Math.round(epa * 2.5 * 10) / 10, success,
        down: game.down, distance: game.yardsToGo, route: rt.name, lateral: rt.side, sourceType: 'demo',
        clock: clockStr, desc: play.description,
      };
      rec.visualEvents.unshift(visEv);
      qb.visualEvents.unshift(visEv);
      markPlayerPlay(qb, play);
      markPlayerPlay(rec, play);

      game.drivePlays.push({ type: 'pass', yds: yards, text: `${qb.name.split(' ')[1]} → ${rec.name.split(' ')[1]} +${yards}`, result: isTd ? 'score' : 'gain', from: fromYard, to: toYard });

      if (isTd) {
        game.possession = defSide;
        game.ballOn = defSide === 'away' ? 25 : 75;
        game.ballY = 50;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = defSide === 'away' ? 35 : 65;
        game.drivePlays = [];
        game.driveStart = game.ballOn;
      } else {
        game.ballY = FC.clampToHashes(yacY, game.sport);
        advanceDowns(game, side, toYard, yards, offTeam);
      }
    } else if (kind === 'rush' || kind === 'rush_big') {
      const runner = Math.random() < 0.78 ? rb : qb;
      const lane = pick([
        { name: 'Left End', y: 18, side: 'left end' },
        { name: 'Left Tackle', y: 34, side: 'left tackle' },
        { name: 'Up the Middle', y: 50, side: 'up the middle' },
        { name: 'Right Tackle', y: 66, side: 'right tackle' },
        { name: 'Right End', y: 82, side: 'right end' },
      ]);
      const rawYds = kind === 'rush_big' ? Math.max(distToGoal, randInt(19, 42)) : randInt(-2, 16);
      const yards = Math.min(rawYds, distToGoal);
      const toYard = clamp(fromYard + dir * yards, 0, 100);
      const isTd = toYard === 0 || toYard === 100;

      runner.stats.rushYds += yards;
      offTeam.stats.rushYds += yards;
      offTeam.stats.totalYds += yards;
      if (isTd) {
        runner.stats.rushTd += 1;
        runner.stats.td += 1;
        offTeam.score += 7;
        if (distToGoal <= 20) offTeam.stats.redZoneTd += 1;
      }

      play = {
        id: playId, sport: game.sport, kind: 'rush', result: isTd ? 'touchdown' : yards < 0 ? 'loss' : 'gain',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        yards, fromYard, toYard, qbY, targetY: lane.y, yacY: lane.y,
        headline: isTd ? `RUSHING TD • +${yards} YDS` : yards < 0 ? `TFL (${yards} YDS)` : `RUSH +${yards} YDS`,
        description: isTd
          ? `TOUCHDOWN! ${runner.name} rushes ${lane.side} for ${articleFor(yards)} ${yards}-yard score.`
          : yards < 0
            ? `${runner.name} stopped ${lane.side} for a loss of ${Math.abs(yards)} yards.`
            : `${runner.name} rushes ${lane.side} for ${yards} yards${yards >= game.yardsToGo ? ' — 1ST DOWN.' : '.'}`,
        primaryPlayerId: runner.id, secondaryPlayerId: null,
        isScore: isTd, isBigPlay: yards >= 14 || isTd,
      };

      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normEnd = side === 'away' ? toYard : 100 - toYard;
      const epBefore = FC.calcExpectedPoints(game.down, game.yardsToGo, 100 - normLos);
      const nextDown = yards >= game.yardsToGo ? 1 : Math.min(4, game.down + 1);
      const nextDist = yards >= game.yardsToGo ? Math.min(10, Math.max(1, 100 - normEnd)) : Math.max(1, game.yardsToGo - yards);
      const epAfter = isTd ? 7.0 : FC.calcExpectedPoints(nextDown, nextDist, Math.max(1, 100 - normEnd));
      const epa = Math.round((epAfter - epBefore) * 100) / 100;
      const success = FC.isFootballPlaySuccess(game.down, game.yardsToGo, yards, isTd, false);
      runner.visualEvents.unshift({
        id: playId + '-rush', kind: 'rush', outcome: isTd ? 'td' : 'rush',
        losYard: normLos, losY: qbY, catchYard: normLos, catchY: qbY, endYard: normEnd, endY: lane.y,
        airYds: 0, yacYds: yards, totalYds: yards, epa, wpa: Math.round(epa * 2.5 * 10) / 10, success,
        down: game.down, distance: game.yardsToGo, route: lane.name, lateral: lane.side, sourceType: 'demo',
        clock: clockStr, desc: play.description,
      });
      markPlayerPlay(runner, play);
      game.drivePlays.push({ type: 'rush', yds: yards, text: `${runner.name.split(' ')[1]} rush ${yards >= 0 ? '+' : ''}${yards}`, result: isTd ? 'score' : yards < 0 ? 'loss' : 'gain', from: fromYard, to: toYard });

      if (isTd) {
        game.possession = defSide;
        game.ballOn = defSide === 'away' ? 25 : 75;
        game.ballY = 50;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = defSide === 'away' ? 35 : 65;
        game.drivePlays = [];
        game.driveStart = game.ballOn;
      } else {
        game.ballY = FC.clampToHashes(lane.y, game.sport);
        advanceDowns(game, side, toYard, yards, offTeam);
      }
    } else if (kind === 'pass_incomplete') {
      const airYds = randInt(7, 26);
      const aimYard = clamp(fromYard + dir * airYds, 2, 98);
      const isDrop = Math.random() < 0.38;
      rec.stats.tgt += 1;
      rec.stats.airYds += airYds;
      if (isDrop) rec.stats.drops = (rec.stats.drops || 0) + 1;
      qb.stats.airYds += airYds;

      play = {
        id: playId, sport: game.sport, kind: 'pass', result: 'incomplete',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        yards: 0, airYds, yacYds: 0, route: rt.name, fromYard, catchYard: aimYard, toYard: aimYard,
        qbY, targetY, yacY: targetY,
        headline: isDrop ? 'DROPPED PASS' : 'INCOMPLETE PASS',
        description: isDrop
          ? `${qb.name} pass ${rt.side} to ${rec.name} (+${airYds} air) — DROPPED.`
          : `${qb.name} pass ${rt.side} to ${rec.name} (+${airYds} air) incomplete.`,
        primaryPlayerId: rec.id, secondaryPlayerId: qb.id, isScore: false, isBigPlay: false,
      };
      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normTarget = side === 'away' ? aimYard : 100 - aimYard;
      const epBefore = FC.calcExpectedPoints(game.down, game.yardsToGo, 100 - normLos);
      const epAfter = FC.calcExpectedPoints(Math.min(4, game.down + 1), game.yardsToGo, 100 - normLos);
      const epa = Math.round((epAfter - epBefore) * 100) / 100;
      const incEv = {
        id: playId + '-inc', kind: 'target', outcome: isDrop ? 'drop' : 'incomplete',
        losYard: normLos, losY: qbY, catchYard: normTarget, catchY: targetY, endYard: normTarget, endY: targetY,
        airYds, yacYds: 0, totalYds: 0, epa, wpa: Math.round(epa * 2.5 * 10) / 10, success: false,
        down: game.down, distance: game.yardsToGo, route: rt.name, lateral: rt.side, sourceType: 'demo',
        clock: clockStr, desc: play.description,
      };
      rec.visualEvents.unshift(incEv);
      qb.visualEvents.unshift(incEv);
      markPlayerPlay(rec, play);
      markPlayerPlay(qb, play);
      game.drivePlays.push({ type: 'inc', yds: 0, text: `${isDrop ? 'Drop' : 'Inc'} → ${rec.name.split(' ')[1]}`, result: isDrop ? 'loss' : 'neutral', from: fromYard, to: fromYard });
      game.down += 1;
    } else if (kind === 'sack') {
      const loss = randInt(5, 10);
      const toYard = clamp(fromYard - dir * loss, 1, 99);
      offTeam.stats.totalYds = Math.max(0, offTeam.stats.totalYds - loss);
      defTeam.stats.sacks += 1;
      play = {
        id: playId, sport: game.sport, kind: 'sack', result: 'sack',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        yards: -loss, fromYard, toYard, qbY, targetY: qbY, yacY: qbY,
        headline: `SACK • -${loss} YDS`,
        description: `${qb.name} sacked for a loss of ${loss} yards.`,
        primaryPlayerId: qb.id, secondaryPlayerId: null, isScore: false, isBigPlay: true,
      };
      game.drivePlays.push({ type: 'sack', yds: -loss, text: `Sack -${loss}`, result: 'loss', from: fromYard, to: toYard });
      game.ballOn = toYard;
      game.yardsToGo += loss;
      game.down += 1;
    } else {
      const throwYds = randInt(12, 28);
      const pickYard = clamp(fromYard + dir * throwYds, 5, 95);
      const retYard = clamp(pickYard - dir * randInt(6, 18), 5, 95);
      qb.stats.int += 1;
      offTeam.stats.turnovers += 1;
      play = {
        id: playId, sport: game.sport, kind: 'interception', result: 'interception',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        yards: 0, fromYard, toYard: pickYard, retYard, qbY, targetY, yacY,
        headline: `INTERCEPTED BY ${defTeam.abbr}`,
        description: `TURNOVER: ${qb.name} pass ${rt.side} intercepted by ${defTeam.name}.`,
        primaryPlayerId: qb.id, secondaryPlayerId: rec.id, isScore: false, isBigPlay: true,
      };
      markPlayerPlay(qb, play);
      game.possession = defSide;
      game.ballOn = retYard;
      game.ballY = FC.clampToHashes(yacY, game.sport);
      game.down = 1;
      game.yardsToGo = 10;
      game.firstDownLine = clamp(retYard + (defSide === 'away' ? 10 : -10), 0, 100);
      game.drivePlays = [];
      game.driveStart = retYard;
    }

    return play;
  }

  function advanceDowns(game, side, toYard, yards, offTeam) {
    game.ballOn = toYard;
    if (yards >= game.yardsToGo) {
      if (game.down === 3) offTeam.stats.thirdDownPct = clamp(offTeam.stats.thirdDownPct + randInt(2, 4), 20, 88);
      offTeam.stats.firstDowns += 1;
      game.down = 1;
      const distToGoal = side === 'away' ? 100 - toYard : toYard;
      game.yardsToGo = Math.min(10, distToGoal);
      game.firstDownLine = clamp(toYard + (side === 'away' ? 10 : -10), 0, 100);
    } else {
      if (game.down === 3) offTeam.stats.thirdDownPct = clamp(offTeam.stats.thirdDownPct - randInt(2, 4), 18, 85);
      game.yardsToGo -= yards;
      game.down += 1;
    }
  }

  // ==================== BASKETBALL SIMULATION (NBA & NCAAM) ====================
  function simulateBasketballPlay(game, forceBigPlay) {
    const side = game.possession;
    const defSide = side === 'away' ? 'home' : 'away';
    const offTeam = game[side];
    const defTeam = game[defSide];
    const offPlayers = game.players.filter((p) => p.teamAbbr === offTeam.abbr);
    const defPlayers = game.players.filter((p) => p.teamAbbr === defTeam.abbr);

    const shooter = pick(offPlayers);
    const assister = pick(offPlayers.filter((p) => p.id !== shooter.id)) || shooter;
    const defender = pick(defPlayers);

    game.clockSec -= randInt(9, 19);
    const maxPeriods = game.sport === 'NCAAM' ? 2 : 4;
    const periodLen = game.sport === 'NCAAM' ? 1200 : 720;
    if (game.clockSec <= 0) {
      game.period = game.period >= maxPeriods ? 1 : game.period + 1;
      game.clockSec = periodLen;
    }
    game.shotClock = randInt(5, 21);

    const isAway = side === 'away';
    const rimX = isAway ? 91 : 9;
    const rimY = 50;
    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;

    const r = Math.random();
    let kind;
    if (forceBigPlay) kind = Math.random() < 0.65 ? '3pt_made' : 'dunk';
    else if (r < 0.28) kind = '3pt_made';
    else if (r < 0.56) kind = '2pt_made';
    else if (r < 0.66) kind = 'dunk';
    else if (r < 0.87) kind = 'miss';
    else kind = 'turnover';

    let play;
    if (kind === '3pt_made' || kind === '2pt_made' || kind === 'dunk') {
      const pts = kind === '3pt_made' ? 3 : 2;
      const z = kind === '3pt_made'
        ? pick(FC.BASKETBALL_ZONES.three)
        : kind === 'dunk'
          ? FC.BASKETBALL_ZONES.two[0]
          : pick(FC.BASKETBALL_ZONES.two);
      const pt = FC.normalizeCourtShotFeet(z.xFt + rand(-1.2, 1.2), z.yFt + rand(-0.9, 0.9), pts);

      // Map half-court feet to full-court visualizer (0..100)
      const fullX = isAway ? Math.round(94 - (pt.yFt / 47) * 44) : Math.round(6 + (pt.yFt / 47) * 44);
      const fullY = Math.round((pt.xFt / 50) * 100);
      const hasAssist = Math.random() < 0.68;

      shooter.stats.pts += pts;
      shooter.stats.fgm += 1;
      shooter.stats.fga += 1;
      if (pts === 3) shooter.stats.tpm += 1;
      offTeam.score += pts;
      offTeam.stats.fgm += 1;
      offTeam.stats.fga += 1;
      offTeam.stats.fgPct = Math.round((offTeam.stats.fgm / offTeam.stats.fga) * 1000) / 10;
      if (pts === 3) offTeam.stats.tpMade += 1;
      if (kind === 'dunk') offTeam.stats.fastBreakPts += 2;
      if (hasAssist) {
        assister.stats.ast += 1;
        offTeam.stats.assists += 1;
      }

      game.shots.push({ x: fullX, y: fullY, made: true, teamSide: side, pts });
      if (game.shots.length > 18) game.shots.shift();

      shooter.visualEvents.unshift({
        id: playId + '-shot', kind: 'shot', made: true, pts, zone: z.name,
        xFt: pt.xFt, yFt: pt.yFt, sourceType: 'demo', clock: clockStr,
        desc: `MADE ${pts}PT from ${z.name}`,
      });

      play = {
        id: playId, sport: game.sport, kind: kind === '3pt_made' ? '3pt' : kind === 'dunk' ? 'dunk' : 'drive',
        result: 'made', teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        fromX: fullX, fromY: fullY,
        assistX: hasAssist ? (isAway ? randInt(52, 66) : randInt(34, 48)) : null,
        assistY: hasAssist ? randInt(25, 75) : null,
        rimX, rimY, pts,
        headline: kind === '3pt_made' ? `3PT MADE • +3 PTS` : kind === 'dunk' ? `DUNK • +2 PTS` : `2PT MADE • +2 PTS`,
        description: `${shooter.name} scores a ${z.name.toLowerCase()} ${pts === 3 ? '3-pointer' : 'bucket'}${hasAssist ? ` (assist ${assister.name})` : ''}.`,
        primaryPlayerId: shooter.id, secondaryPlayerId: hasAssist ? assister.id : null,
        isScore: true, isBigPlay: pts === 3 || kind === 'dunk',
      };
      markPlayerPlay(shooter, play);
      if (hasAssist) markPlayerPlay(assister, play);
      game.possession = defSide;
    } else if (kind === 'miss') {
      const isThree = Math.random() < 0.45;
      const pts = isThree ? 3 : 2;
      const z = pick(isThree ? FC.BASKETBALL_ZONES.three : FC.BASKETBALL_ZONES.two);
      const pt = FC.normalizeCourtShotFeet(z.xFt + rand(-1.2, 1.2), z.yFt + rand(-0.9, 0.9), pts);
      const fullX = isAway ? Math.round(94 - (pt.yFt / 47) * 44) : Math.round(6 + (pt.yFt / 47) * 44);
      const fullY = Math.round((pt.xFt / 50) * 100);
      const isBlock = Math.random() < 0.24;

      shooter.stats.fga += 1;
      offTeam.stats.fga += 1;
      offTeam.stats.fgPct = Math.round((offTeam.stats.fgm / offTeam.stats.fga) * 1000) / 10;
      defender.stats.reb += 1;
      defTeam.stats.rebounds += 1;
      if (isBlock) {
        defender.stats.blk += 1;
        defTeam.stats.blocks += 1;
      }

      game.shots.push({ x: fullX, y: fullY, made: false, teamSide: side, pts });
      if (game.shots.length > 18) game.shots.shift();

      shooter.visualEvents.unshift({
        id: playId + '-miss', kind: 'shot', made: false, pts, zone: z.name,
        xFt: pt.xFt, yFt: pt.yFt, sourceType: 'demo', clock: clockStr,
        desc: `MISSED ${pts}PT from ${z.name}`,
      });

      play = {
        id: playId, sport: game.sport, kind: isBlock ? 'block' : 'miss', result: 'miss',
        teamSide: side, teamAbbr: offTeam.abbr, clock: clockStr,
        fromX: fullX, fromY: fullY, assistX: null, assistY: null, rimX, rimY, pts: 0,
        headline: isBlock ? `BLOCKED BY ${defender.name.split(' ')[1].toUpperCase()}` : `MISS • REB ${defTeam.abbr}`,
        description: isBlock
          ? `${defender.name} blocks ${shooter.name}'s ${z.name.toLowerCase()} attempt.`
          : `${shooter.name} misses ${z.name.toLowerCase()} ${pts}PT; ${defender.name} rebounds.`,
        primaryPlayerId: defender.id, secondaryPlayerId: shooter.id, isScore: false, isBigPlay: isBlock,
      };
      markPlayerPlay(shooter, play);
      markPlayerPlay(defender, play);
      game.possession = defSide;
    } else {
      shooter.stats.tov += 1;
      offTeam.stats.turnovers += 1;
      defender.stats.stl += 1;
      play = {
        id: playId, sport: game.sport, kind: 'steal', result: 'turnover',
        teamSide: defSide, teamAbbr: defTeam.abbr, clock: clockStr,
        fromX: isAway ? randInt(56, 75) : randInt(25, 44), fromY: randInt(24, 76),
        assistX: null, assistY: null, rimX: isAway ? 9 : 91, rimY: 50, pts: 0,
        headline: `STEAL • ${defender.name.split(' ')[1].toUpperCase()}`,
        description: `${defender.name} steals the ball from ${shooter.name}.`,
        primaryPlayerId: defender.id, secondaryPlayerId: shooter.id, isScore: false, isBigPlay: true,
      };
      markPlayerPlay(defender, play);
      markPlayerPlay(shooter, play);
      game.possession = defSide;
    }

    return play;
  }

  // ==================== MLB SIMULATION ====================
  function simulateMlbPlay(game, forceBigPlay) {
    const side = game.half === 'TOP' ? 'away' : 'home';
    const defSide = side === 'away' ? 'home' : 'away';
    const batTeam = game[side];
    const pitchTeam = game[defSide];
    const batters = game.players.filter((p) => p.teamAbbr === batTeam.abbr && p.pos !== 'P');
    const pitcher = game.players.find((p) => p.teamAbbr === pitchTeam.abbr && p.pos === 'P') || game.players[0];
    const batter = pick(batters);
    const pt = pick([
      { type: '4-Seam Fastball', min: 95, max: 101 },
      { type: 'Slider', min: 85, max: 90 },
      { type: 'Curveball', min: 79, max: 84 },
      { type: 'Changeup', min: 86, max: 91 },
    ]);
    const speed = randInt(pt.min, pt.max);
    const r = Math.random();
    const kind = forceBigPlay ? (Math.random() < 0.72 ? 'hr' : 'double') : r < 0.14 ? 'hr' : r < 0.28 ? 'double' : r < 0.48 ? 'single' : r < 0.59 ? 'walk' : r < 0.79 ? 'strikeout' : 'out';
    const playId = 'play-' + ++playSeq;
    const clockStr = `${game.half} ${game.period} • ${game.outs} OUT`;
    let runsScored = 0;
    let play;

    if (kind === 'hr') {
      runsScored = game.bases.filter(Boolean).length + 1;
      game.bases = [false, false, false];
      const ev = randInt(106, 117);
      const dist = randInt(402, 456);
      const landX = pick([randInt(10, 26), randInt(42, 58), randInt(74, 90)]);
      const landY = randInt(6, 14);
      batter.stats.hits += 1; batter.stats.ab += 1; batter.stats.hr += 1; batter.stats.rbi += runsScored; batter.stats.runs += 1;
      batter.stats.exitVelo = Math.max(batter.stats.exitVelo || 0, ev);
      pitcher.stats.er = (pitcher.stats.er || 0) + runsScored;
      batTeam.score += runsScored; batTeam.stats.hits += 1; batTeam.stats.homeRuns += 1; batTeam.stats.hardHit += 1;
      game.lastPitch = { x: randInt(40, 60), y: randInt(42, 58), speed, type: pt.type, call: 'IN PLAY' };
      game.balls = 0; game.strikes = 0;
      play = {
        id: playId, sport: 'MLB', kind: 'hr', result: 'hr', teamSide: side, teamAbbr: batTeam.abbr,
        clock: clockStr, landX, landY, exitVelo: ev, distance: dist,
        headline: `HOME RUN • ${dist} FT`,
        description: `${batter.name} hits ${articleFor(speed)} ${speed} mph ${pt.type} ${dist} ft (${ev} mph EV) for a ${runsScored}-run HR.`,
        primaryPlayerId: batter.id, secondaryPlayerId: pitcher.id, isScore: true, isBigPlay: true,
      };
      batter.visualEvents.unshift({ id: playId + '-hr', kind: 'batted', outcome: 'hr', landX, landY, ev, dist, desc: play.description });
      markPlayerPlay(batter, play);
      markPlayerPlay(pitcher, play);
    } else if (kind === 'double' || kind === 'single') {
      const ev = randInt(94, 111);
      const dist = kind === 'double' ? randInt(315, 385) : randInt(165, 255);
      const landX = kind === 'double' ? pick([randInt(16, 30), randInt(70, 84)]) : randInt(24, 76);
      const landY = kind === 'double' ? randInt(18, 30) : randInt(32, 54);
      if (kind === 'double') {
        if (game.bases[2]) runsScored++;
        if (game.bases[1]) runsScored++;
        game.bases = [false, true, game.bases[0]];
      } else {
        if (game.bases[2]) runsScored++;
        game.bases = [true, game.bases[0], game.bases[1]];
      }
      batter.stats.hits += 1; batter.stats.ab += 1; batter.stats.rbi += runsScored;
      batter.stats.exitVelo = Math.max(batter.stats.exitVelo || 0, ev);
      if (runsScored) { batTeam.score += runsScored; pitcher.stats.er = (pitcher.stats.er || 0) + runsScored; }
      batTeam.stats.hits += 1;
      game.lastPitch = { x: randInt(34, 66), y: randInt(34, 66), speed, type: pt.type, call: 'HIT' };
      game.balls = 0; game.strikes = 0;
      play = {
        id: playId, sport: 'MLB', kind, result: 'hit', teamSide: side, teamAbbr: batTeam.abbr,
        clock: clockStr, landX, landY, exitVelo: ev, distance: dist,
        headline: `${kind.toUpperCase()} • ${ev} MPH`,
        description: `${batter.name} laces ${articleFor(ev)} ${ev} mph ${kind}${runsScored ? ` (${runsScored} RBI)` : ''}.`,
        primaryPlayerId: batter.id, secondaryPlayerId: pitcher.id, isScore: runsScored > 0, isBigPlay: kind === 'double' || runsScored > 0,
      };
      batter.visualEvents.unshift({ id: playId + '-hit', kind: 'batted', outcome: 'hit', landX, landY, ev, dist, desc: play.description });
      markPlayerPlay(batter, play);
    } else if (kind === 'walk') {
      if (game.bases[0] && game.bases[1] && game.bases[2]) { runsScored = 1; batTeam.score += 1; }
      else { const b3 = game.bases[2] || (game.bases[0] && game.bases[1]); const b2 = game.bases[1] || game.bases[0]; game.bases = [true, b2, b3]; }
      batter.stats.bb += 1; batter.stats.rbi += runsScored; batTeam.stats.walks += 1;
      game.lastPitch = { x: pick([18, 82]), y: randInt(30, 70), speed, type: pt.type, call: 'BALL 4' };
      game.balls = 0; game.strikes = 0;
      play = {
        id: playId, sport: 'MLB', kind: 'walk', result: 'walk', teamSide: side, teamAbbr: batTeam.abbr,
        clock: clockStr, landX: 50, landY: 75, exitVelo: 0, distance: 0,
        headline: 'BASE ON BALLS',
        description: `${batter.name} draws a walk off ${pitcher.name}.`,
        primaryPlayerId: batter.id, secondaryPlayerId: pitcher.id, isScore: runsScored > 0, isBigPlay: false,
      };
      markPlayerPlay(batter, play);
    } else {
      const isK = kind === 'strikeout';
      batter.stats.ab += 1;
      if (isK) { batter.stats.so += 1; pitcher.stats.so += 1; pitchTeam.stats.strikeouts += 1; }
      game.outs += 1; game.balls = 0; game.strikes = 0;
      game.lastPitch = { x: randInt(36, 64), y: randInt(36, 64), speed, type: pt.type, call: isK ? 'STRIKE 3' : 'OUT' };
      const landX = randInt(22, 78);
      const landY = randInt(24, 62);
      play = {
        id: playId, sport: 'MLB', kind: isK ? 'strikeout' : 'out', result: 'out', teamSide: defSide, teamAbbr: pitchTeam.abbr,
        clock: clockStr, landX, landY, exitVelo: 0, distance: 0,
        headline: isK ? `STRIKEOUT (${speed} MPH)` : 'OUT IN PLAY',
        description: isK ? `${pitcher.name} strikes out ${batter.name} (${speed} mph ${pt.type}).` : `${batter.name} outs in play.`,
        primaryPlayerId: pitcher.id, secondaryPlayerId: batter.id, isScore: false, isBigPlay: isK,
      };
      markPlayerPlay(pitcher, play);
      markPlayerPlay(batter, play);
      if (game.outs >= 3) {
        batTeam.stats.lob += game.bases.filter(Boolean).length;
        game.outs = 0; game.bases = [false, false, false];
        if (game.half === 'TOP') { game.half = 'BOT'; game.possession = 'home'; }
        else { game.half = 'TOP'; game.period = game.period >= 9 ? 1 : game.period + 1; game.possession = 'away'; }
      }
    }
    return play;
  }

  // ==================== NHL SIMULATION ====================
  function simulateNhlPlay(game, forceBigPlay) {
    const side = game.possession;
    const defSide = side === 'away' ? 'home' : 'away';
    const offTeam = game[side];
    const defTeam = game[defSide];
    const skaters = game.players.filter((p) => p.teamAbbr === offTeam.abbr && p.pos !== 'G');
    const defSkaters = game.players.filter((p) => p.teamAbbr === defTeam.abbr && p.pos !== 'G');
    const goalie = game.players.find((p) => p.teamAbbr === defTeam.abbr && p.pos === 'G') || defSkaters[0];
    const shooter = pick(skaters);
    const assister = pick(skaters.filter((p) => p.id !== shooter.id)) || shooter;
    const hitter = pick(defSkaters);

    game.clockSec -= randInt(16, 35);
    if (game.clockSec <= 0) { game.period = game.period >= 3 ? 1 : game.period + 1; game.clockSec = 1200; }

    const isAway = side === 'away';
    const goalX = isAway ? 91 : 9;
    const fromX = isAway ? randInt(66, 84) : randInt(16, 34);
    const fromY = randInt(24, 76);
    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;
    const r = Math.random();
    const kind = forceBigPlay ? 'goal' : r < 0.2 ? 'goal' : r < 0.72 ? 'save' : 'hit';
    let play;

    if (kind === 'goal') {
      shooter.stats.goals += 1; shooter.stats.sog += 1; assister.stats.assists += 1;
      offTeam.score += 1; offTeam.stats.sog += 1;
      play = {
        id: playId, sport: 'NHL', kind: 'goal', result: 'goal', teamSide: side, teamAbbr: offTeam.abbr,
        clock: clockStr, fromX, fromY, passX: isAway ? 66 : 34, passY: fromY > 50 ? 32 : 68, goalX, goalY: 50,
        headline: `GOAL • ${offTeam.abbr}`,
        description: `${shooter.name} scores past ${goalie.name} (assist ${assister.name}).`,
        primaryPlayerId: shooter.id, secondaryPlayerId: assister.id, isScore: true, isBigPlay: true,
      };
      shooter.visualEvents.unshift({ id: playId + '-g', kind: 'shot', outcome: 'goal', x: isAway ? fromX : 100 - fromX, y: fromY, desc: play.description });
      markPlayerPlay(shooter, play);
      markPlayerPlay(assister, play);
      game.possession = defSide;
    } else if (kind === 'save') {
      shooter.stats.sog += 1; offTeam.stats.sog += 1; goalie.stats.saves += 1; defTeam.stats.saves += 1;
      play = {
        id: playId, sport: 'NHL', kind: 'save', result: 'save', teamSide: side, teamAbbr: offTeam.abbr,
        clock: clockStr, fromX, fromY, passX: null, passY: null, goalX, goalY: 50,
        headline: `SAVE • ${goalie.name.split(' ')[1].toUpperCase()}`,
        description: `${shooter.name} shot on goal saved by ${goalie.name}.`,
        primaryPlayerId: goalie.id, secondaryPlayerId: shooter.id, isScore: false, isBigPlay: false,
      };
      shooter.visualEvents.unshift({ id: playId + '-s', kind: 'shot', outcome: 'save', x: isAway ? fromX : 100 - fromX, y: fromY, desc: play.description });
      markPlayerPlay(goalie, play);
      markPlayerPlay(shooter, play);
      if (Math.random() < 0.65) game.possession = defSide;
    } else {
      hitter.stats.hits += 1; defTeam.stats.hits += 1;
      play = {
        id: playId, sport: 'NHL', kind: 'hit', result: 'hit', teamSide: defSide, teamAbbr: defTeam.abbr,
        clock: clockStr, fromX: randInt(32, 68), fromY: pick([20, 80]), passX: null, passY: null, goalX, goalY: 50,
        headline: `HIT • ${hitter.name.split(' ')[1].toUpperCase()}`,
        description: `${hitter.name} delivers a body check on ${shooter.name}.`,
        primaryPlayerId: hitter.id, secondaryPlayerId: shooter.id, isScore: false, isBigPlay: false,
      };
      markPlayerPlay(hitter, play);
      game.possession = defSide;
    }
    return play;
  }

  FC.simulatePlay = function (game, forceBigPlay) {
    let play;
    const base = FC.getBaseSport(game.sport);
    if (base === 'football') play = simulateFootballPlay(game, forceBigPlay);
    else if (base === 'basketball') play = simulateBasketballPlay(game, forceBigPlay);
    else if (base === 'baseball') play = simulateMlbPlay(game, forceBigPlay);
    else play = simulateNhlPlay(game, forceBigPlay);

    game.lastPlay = play;
    game.playLog.unshift(play);
    if (game.playLog.length > 40) game.playLog.pop();
    updateWinProb(game);
    return play;
  };
})(window.FantasyCast);
