/* ==========================================================================
   PULSECAST — Live Multi-Sport Play-by-Play Simulation Engine
   Generates realistic, rules-accurate plays with geometric animation coords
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
      return game.status === 'FINAL' ? 'FINAL BOXSCORE • CLICK ANY PLAY TO ANIMATE' : 'UPCOMING MATCHUP • ESPN SCHEDULE';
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

  function applyFantasyDelta(player, scoringFormat, play) {
    const before = player.stats.fpts;
    const after = FC.calcFantasyPoints(player, scoringFormat);
    const delta = Math.round((after - before) * 10) / 10;
    player.stats.fpts = after;
    player.lastDelta = delta;
    player.lastPlayAt = Date.now();
    player.fptsHistory.push(after);
    if (player.fptsHistory.length > 24) player.fptsHistory.shift();
    player.plays.unshift(play);
    if (player.plays.length > 30) player.plays.pop();
    return delta;
  }

  function updateWinProb(game) {
    const diff = game.home.score - game.away.score;
    const baseSport = FC.getBaseSport(game.sport);
    const scale = baseSport === 'basketball' ? 2.4 : baseSport === 'football' ? 3.2 : baseSport === 'baseball' ? 9.5 : 12;
    const base = clamp(Math.round(50 + diff * scale + randInt(-3, 3)), 6, 94);
    game.winProbHome = base;
    game.winProbHistory.push(base);
    if (game.winProbHistory.length > 24) game.winProbHistory.shift();
  }

  // ==================== NFL SIMULATION ====================
  function simulateNflPlay(game, scoringFormat, forceBigPlay) {
    const side = game.possession;
    const defSide = side === 'away' ? 'home' : 'away';
    const offTeam = game[side];
    const defTeam = game[defSide];
    const dir = side === 'away' ? 1 : -1; // away goes 0->100, home goes 100->0

    const teamPlayers = game.players.filter((p) => p.teamAbbr === offTeam.abbr);
    const qb = teamPlayers.find((p) => p.pos === 'QB') || teamPlayers[0];
    const rb = teamPlayers.find((p) => p.pos === 'RB') || teamPlayers[1];
    const receivers = teamPlayers.filter((p) => p.pos === 'WR' || p.pos === 'TE');
    const rec = pick(receivers.length ? receivers : [rb]);

    // Advance clock
    game.clockSec -= randInt(18, 36);
    if (game.clockSec <= 0) {
      game.period = game.period >= 4 ? 1 : game.period + 1;
      game.clockSec = 900;
    }

    const fromYard = game.ballOn;
    const distToGoal = side === 'away' ? 100 - fromYard : fromYard;
    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;

    // 4th down special teams unless forced big play
    if (!forceBigPlay && game.down >= 4) {
      if (distToGoal <= 38) {
        const fgDist = distToGoal + 17;
        const good = Math.random() < (fgDist < 48 ? 0.86 : 0.65);
        if (good) offTeam.score += 3;
        const play = {
          id: playId,
          sport: 'NFL',
          kind: 'fg',
          result: good ? 'fg_good' : 'fg_miss',
          teamSide: side,
          teamAbbr: offTeam.abbr,
          clock: clockStr,
          yards: 0,
          fromYard,
          toYard: side === 'away' ? 100 : 0,
          qbY: 50,
          targetY: 50,
          yacY: 50,
          headline: good ? `FIELD GOAL GOOD! (${fgDist} YDS)` : `FIELD GOAL WIDE (${fgDist} YDS)`,
          description: good
            ? `${offTeam.abbr} drills a ${fgDist}-yard field goal right through the uprights! (+3)`
            : `${offTeam.abbr} ${fgDist}-yard field goal attempt sails wide right!`,
          primaryPlayerId: null,
          secondaryPlayerId: null,
          fptsAwarded: [],
          isScore: good,
          isBigPlay: good,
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
          id: playId,
          sport: 'NFL',
          kind: 'punt',
          result: 'punt',
          teamSide: side,
          teamAbbr: offTeam.abbr,
          clock: clockStr,
          yards: puntYds,
          fromYard,
          toYard: land,
          qbY: 50,
          targetY: randInt(25, 75),
          yacY: 50,
          headline: `PUNT • ${puntYds} YDS`,
          description: `${offTeam.abbr} punts ${puntYds} yards; ${defTeam.abbr} takes over at the ${land < 50 ? game.away.abbr + ' ' + land : game.home.abbr + ' ' + (100 - land)}.`,
          primaryPlayerId: null,
          secondaryPlayerId: null,
          fptsAwarded: [],
          isScore: false,
          isBigPlay: false,
        };
        game.possession = defSide;
        game.ballOn = land;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = clamp(land + (defSide === 'away' ? 10 : -10), 0, 100);
        game.drivePlays = [];
        game.driveStart = land;
        return play;
      }
    }

    // Roll play type
    const r = Math.random();
    let kind;
    if (forceBigPlay) {
      kind = Math.random() < 0.72 ? 'pass_big' : 'rush_big';
    } else if (r < 0.42) {
      kind = 'pass_complete';
    } else if (r < 0.65) {
      kind = 'rush';
    } else if (r < 0.83) {
      kind = 'pass_incomplete';
    } else if (r < 0.93) {
      kind = 'sack';
    } else {
      kind = 'interception';
    }

    const qbY = randInt(44, 56);
    const targetY = randInt(16, 84);
    const yacY = clamp(targetY + randInt(-12, 12), 12, 88);
    let play;

    if (kind === 'pass_complete' || kind === 'pass_big') {
      const rawYds = kind === 'pass_big' ? Math.max(distToGoal, randInt(24, 48)) : randInt(4, 24);
      const yards = Math.min(rawYds, distToGoal);
      const airYds = Math.max(1, Math.round(yards * rand(0.45, 0.85)));
      const yacYds = Math.max(0, yards - airYds);
      const catchYard = clamp(fromYard + dir * airYds, 1, 99);
      const toYard = clamp(fromYard + dir * yards, 0, 100);
      const isTd = toYard === 0 || toYard === 100;
      const route = pick(['Slant', 'Post', 'Out', 'Dig', 'Corner', 'Flat', 'Cross', 'Go']);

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

      const isBig = yards >= 18 || isTd;
      play = {
        id: playId,
        sport: game.sport,
        kind: 'pass',
        result: isTd ? 'touchdown' : 'complete',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        yards,
        airYds,
        yacYds,
        route,
        fromYard,
        catchYard,
        toYard,
        qbY,
        targetY,
        yacY,
        headline: isTd ? `TOUCHDOWN! +${yards} YDS` : `+${yards} YDS • COMPLETE`,
        description: isTd
          ? `TOUCHDOWN ${offTeam.name.toUpperCase()}! ${qb.name} hits ${rec.name} (${route}, +${airYds} air, +${yacYds} YAC) for ${articleFor(yards)} ${yards}-yard score!`
          : `${qb.name} connects with ${rec.name} on a ${route} (+${airYds} air, +${yacYds} YAC) for ${yards} yards${yards >= game.yardsToGo ? ' — FIRST DOWN!' : '.'}`,
        primaryPlayerId: rec.id,
        secondaryPlayerId: qb.id,
        fptsAwarded: [],
        isScore: isTd,
        isBigPlay: isBig,
      };

      // Record per-player spatial event (normalized left->right 0..100 for consistent player film map)
      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normCatch = side === 'away' ? catchYard : 100 - catchYard;
      const normEnd = side === 'away' ? toYard : 100 - toYard;
      const visEv = {
        id: playId + '-rec',
        kind: 'target',
        outcome: isTd ? 'td' : 'catch',
        losYard: normLos,
        catchYard: normCatch,
        catchY: targetY,
        endYard: normEnd,
        endY: yacY,
        airYds,
        yacYds,
        totalYds: yards,
        route,
        clock: clockStr,
        desc: play.description,
      };
      rec.visualEvents = rec.visualEvents || [];
      rec.visualEvents.unshift(visEv);
      qb.visualEvents = qb.visualEvents || [];
      qb.visualEvents.unshift(visEv);

      const dQb = applyFantasyDelta(qb, scoringFormat, play);
      const dRec = applyFantasyDelta(rec, scoringFormat, play);
      play.fptsAwarded = [
        { playerId: rec.id, name: rec.name, delta: dRec },
        { playerId: qb.id, name: qb.name, delta: dQb },
      ];

      game.drivePlays.push({ type: 'pass', yds: yards, text: `${qb.name.split(' ')[1]} → ${rec.name.split(' ')[1]} +${yards}`, result: isTd ? 'score' : 'gain', from: fromYard, to: toYard });

      if (isTd) {
        game.possession = defSide;
        game.ballOn = defSide === 'away' ? 25 : 75;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = defSide === 'away' ? 35 : 65;
        game.drivePlays = [];
        game.driveStart = game.ballOn;
      } else {
        advanceDowns(game, side, toYard, yards, offTeam);
      }
    } else if (kind === 'rush' || kind === 'rush_big') {
      const runner = Math.random() < 0.78 ? rb : qb;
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

      const isBig = yards >= 14 || isTd;
      play = {
        id: playId,
        sport: game.sport,
        kind: 'rush',
        result: isTd ? 'touchdown' : yards < 0 ? 'loss' : 'gain',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        yards,
        fromYard,
        toYard,
        qbY,
        targetY,
        yacY,
        headline: isTd ? `RUSHING TD! +${yards} YDS` : yards < 0 ? `TACKLE FOR LOSS (${yards} YDS)` : `RUSH +${yards} YDS`,
        description: isTd
          ? `TOUCHDOWN! ${runner.name} explodes through the hole and races ${yards} yards to the end zone!`
          : yards < 0
            ? `${runner.name} stuffed in the backfield for a loss of ${Math.abs(yards)} yards.`
            : `${runner.name} bursts off tackle for ${yards} yards${yards >= game.yardsToGo ? ' — FIRST DOWN!' : '.'}`,
        primaryPlayerId: runner.id,
        secondaryPlayerId: null,
        fptsAwarded: [],
        isScore: isTd,
        isBigPlay: isBig,
      };

      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normEnd = side === 'away' ? toYard : 100 - toYard;
      runner.visualEvents = runner.visualEvents || [];
      runner.visualEvents.unshift({
        id: playId + '-rush',
        kind: 'rush',
        outcome: isTd ? 'td' : 'rush',
        losYard: normLos,
        catchYard: normLos,
        catchY: qbY,
        endYard: normEnd,
        endY: yacY,
        airYds: 0,
        yacYds: yards,
        totalYds: yards,
        route: 'Rush',
        clock: clockStr,
        desc: play.description,
      });

      const dRun = applyFantasyDelta(runner, scoringFormat, play);
      play.fptsAwarded = [{ playerId: runner.id, name: runner.name, delta: dRun }];
      game.drivePlays.push({ type: 'rush', yds: yards, text: `${runner.name.split(' ')[1]} rush ${yards >= 0 ? '+' : ''}${yards}`, result: isTd ? 'score' : yards < 0 ? 'loss' : 'gain', from: fromYard, to: toYard });

      if (isTd) {
        game.possession = defSide;
        game.ballOn = defSide === 'away' ? 25 : 75;
        game.down = 1;
        game.yardsToGo = 10;
        game.firstDownLine = defSide === 'away' ? 35 : 65;
        game.drivePlays = [];
        game.driveStart = game.ballOn;
      } else {
        advanceDowns(game, side, toYard, yards, offTeam);
      }
    } else if (kind === 'pass_incomplete') {
      const airYds = randInt(7, 26);
      const aimYard = clamp(fromYard + dir * airYds, 2, 98);
      const isDrop = Math.random() < 0.38;
      const route = pick(['Slant', 'Post', 'Out', 'Dig', 'Corner', 'Go']);
      rec.stats.tgt += 1;
      rec.stats.airYds += airYds;
      if (isDrop) rec.stats.drops = (rec.stats.drops || 0) + 1;
      qb.stats.airYds += airYds;

      play = {
        id: playId,
        sport: game.sport,
        kind: 'pass',
        result: 'incomplete',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        yards: 0,
        airYds,
        yacYds: 0,
        route,
        fromYard,
        catchYard: aimYard,
        toYard: aimYard,
        qbY,
        targetY,
        yacY: targetY,
        headline: isDrop ? 'DROPPED PASS' : 'INCOMPLETE PASS',
        description: isDrop
          ? `${qb.name} hits ${rec.name} in the hands on a ${route} (+${airYds} air) — DROPPED!`
          : `${qb.name} looks for ${rec.name} on a ${route} (+${airYds} air), broken up in tight coverage.`,
        primaryPlayerId: rec.id,
        secondaryPlayerId: qb.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: false,
      };
      const normLos = side === 'away' ? fromYard : 100 - fromYard;
      const normTarget = side === 'away' ? aimYard : 100 - aimYard;
      const incEv = {
        id: playId + '-inc',
        kind: 'target',
        outcome: isDrop ? 'drop' : 'incomplete',
        losYard: normLos,
        catchYard: normTarget,
        catchY: targetY,
        endYard: normTarget,
        endY: targetY,
        airYds,
        yacYds: 0,
        totalYds: 0,
        route,
        clock: clockStr,
        desc: play.description,
      };
      rec.visualEvents = rec.visualEvents || [];
      rec.visualEvents.unshift(incEv);
      qb.visualEvents = qb.visualEvents || [];
      qb.visualEvents.unshift(incEv);

      game.drivePlays.push({ type: 'inc', yds: 0, text: `${isDrop ? 'Drop' : 'Inc'} → ${rec.name.split(' ')[1]}`, result: isDrop ? 'loss' : 'neutral', from: fromYard, to: fromYard });
      game.down += 1;
    } else if (kind === 'sack') {
      const loss = randInt(5, 10);
      const toYard = clamp(fromYard - dir * loss, 1, 99);
      offTeam.stats.totalYds = Math.max(0, offTeam.stats.totalYds - loss);
      defTeam.stats.sacks += 1;

      play = {
        id: playId,
        sport: 'NFL',
        kind: 'sack',
        result: 'sack',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        yards: -loss,
        fromYard,
        toYard,
        qbY,
        targetY: qbY,
        yacY: qbY,
        headline: `SACK! -${loss} YDS`,
        description: `${defTeam.name} pass rush collapses the pocket! ${qb.name} sacked for a loss of ${loss} yards!`,
        primaryPlayerId: qb.id,
        secondaryPlayerId: null,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: true,
      };
      game.drivePlays.push({ type: 'sack', yds: -loss, text: `Sack -${loss}`, result: 'loss', from: fromYard, to: toYard });
      game.ballOn = toYard;
      game.yardsToGo += loss;
      game.down += 1;
    } else {
      // Interception!
      const throwYds = randInt(12, 28);
      const pickYard = clamp(fromYard + dir * throwYds, 5, 95);
      const retYard = clamp(pickYard - dir * randInt(6, 18), 5, 95);
      qb.stats.int += 1;
      offTeam.stats.turnovers += 1;

      play = {
        id: playId,
        sport: 'NFL',
        kind: 'interception',
        result: 'interception',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        yards: 0,
        fromYard,
        toYard: pickYard,
        retYard,
        qbY,
        targetY,
        yacY: clamp(targetY + randInt(-15, 15), 15, 85),
        headline: `INTERCEPTED BY ${defTeam.abbr}!`,
        description: `TURNOVER! ${qb.name}'s pass intended for ${rec.name} is jumped and INTERCEPTED by ${defTeam.name}!`,
        primaryPlayerId: qb.id,
        secondaryPlayerId: rec.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: true,
      };
      const dQb = applyFantasyDelta(qb, scoringFormat, play);
      play.fptsAwarded = [{ playerId: qb.id, name: qb.name, delta: dQb }];

      game.possession = defSide;
      game.ballOn = retYard;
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
      if (game.down === 3) {
        offTeam.stats.thirdDownPct = clamp(offTeam.stats.thirdDownPct + randInt(2, 4), 20, 88);
      }
      offTeam.stats.firstDowns += 1;
      game.down = 1;
      const distToGoal = side === 'away' ? 100 - toYard : toYard;
      game.yardsToGo = Math.min(10, distToGoal);
      game.firstDownLine = clamp(toYard + (side === 'away' ? 10 : -10), 0, 100);
    } else {
      if (game.down === 3) {
        offTeam.stats.thirdDownPct = clamp(offTeam.stats.thirdDownPct - randInt(2, 4), 18, 85);
      }
      game.yardsToGo -= yards;
      game.down += 1;
    }
  }

  // ==================== NBA SIMULATION ====================
  function simulateNbaPlay(game, scoringFormat, forceBigPlay) {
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

    const rimX = side === 'away' ? 91 : 9;
    const rimY = 50;
    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;

    const r = Math.random();
    let kind;
    if (forceBigPlay) {
      kind = Math.random() < 0.65 ? '3pt_made' : 'dunk';
    } else if (r < 0.28) {
      kind = '3pt_made';
    } else if (r < 0.56) {
      kind = '2pt_made';
    } else if (r < 0.66) {
      kind = 'dunk';
    } else if (r < 0.87) {
      kind = 'miss';
    } else {
      kind = 'turnover';
    }

    let play;
    const isAway = side === 'away';

    if (kind === '3pt_made' || kind === '2pt_made' || kind === 'dunk') {
      const pts = kind === '3pt_made' ? 3 : 2;
      const fromX = kind === '3pt_made'
        ? (isAway ? randInt(60, 74) : randInt(26, 40))
        : kind === 'dunk'
          ? (isAway ? randInt(78, 86) : randInt(14, 22))
          : (isAway ? randInt(72, 84) : randInt(16, 28));
      const fromY = kind === '3pt_made' ? pick([randInt(14, 26), randInt(74, 86)]) : randInt(28, 72);
      const hasAssist = Math.random() < 0.68;
      const assistX = hasAssist ? (isAway ? randInt(52, 68) : randInt(32, 48)) : null;
      const assistY = hasAssist ? randInt(25, 75) : null;

      shooter.stats.pts += pts;
      shooter.stats.fgm += 1;
      shooter.stats.fga += 1;
      shooter.stats.fgPct = Math.round((shooter.stats.fgm / shooter.stats.fga) * 100);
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

      game.shots.push({ x: fromX, y: fromY, made: true, teamSide: side, pts });
      if (game.shots.length > 18) game.shots.shift();

      // Record per-player half-court shot chart event
      shooter.visualEvents = shooter.visualEvents || [];
      shooter.visualEvents.unshift({
        id: playId + '-shot',
        kind: 'shot',
        made: true,
        pts,
        zone: pts === 3 ? (fromY < 30 || fromY > 70 ? 'Wing 3' : 'Top 3') : (kind === 'dunk' ? 'Paint / Rim' : 'Midrange'),
        x: clamp(fromY, 8, 92),
        y: clamp(pts === 3 ? randInt(44, 62) : kind === 'dunk' ? randInt(11, 20) : randInt(24, 40), 9, 70),
        clock: clockStr,
        desc: `MADE ${pts}PT (${kind === '3pt_made' ? '3-Pointer' : kind === 'dunk' ? 'Dunk' : 'Jumper'})`,
      });

      play = {
        id: playId,
        sport: game.sport,
        kind: kind === '3pt_made' ? '3pt' : kind === 'dunk' ? 'dunk' : 'drive',
        result: 'made',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        fromX,
        fromY,
        assistX,
        assistY,
        rimX,
        rimY,
        pts,
        headline: kind === '3pt_made' ? `SPLASH! +3 PTS` : kind === 'dunk' ? `SLAM DUNK! +2 PTS` : `BUCKET! +2 PTS`,
        description: kind === '3pt_made'
          ? `${shooter.name} buries a deep 3-pointer${hasAssist ? ` off the feed from ${assister.name}` : ' off the dribble'}!`
          : kind === 'dunk'
            ? `${shooter.name} explodes down the lane and throws down a thunderous dunk!`
            : `${shooter.name} scores a smooth jumper in the paint${hasAssist ? ` (assist ${assister.name})` : ''}.`,
        primaryPlayerId: shooter.id,
        secondaryPlayerId: hasAssist ? assister.id : null,
        fptsAwarded: [],
        isScore: true,
        isBigPlay: pts === 3 || kind === 'dunk',
      };

      const dS = applyFantasyDelta(shooter, scoringFormat, play);
      play.fptsAwarded.push({ playerId: shooter.id, name: shooter.name, delta: dS });
      if (hasAssist) {
        const dA = applyFantasyDelta(assister, scoringFormat, play);
        play.fptsAwarded.push({ playerId: assister.id, name: assister.name, delta: dA });
      }
      game.possession = defSide;
    } else if (kind === 'miss') {
      const isThree = Math.random() < 0.45;
      const fromX = isThree ? (isAway ? randInt(60, 74) : randInt(26, 40)) : (isAway ? randInt(72, 85) : randInt(15, 28));
      const fromY = randInt(18, 82);
      const isBlock = Math.random() < 0.24;

      shooter.stats.fga += 1;
      shooter.stats.fgPct = Math.round((shooter.stats.fgm / shooter.stats.fga) * 100);
      offTeam.stats.fga += 1;
      offTeam.stats.fgPct = Math.round((offTeam.stats.fgm / offTeam.stats.fga) * 1000) / 10;

      defender.stats.reb += 1;
      defTeam.stats.rebounds += 1;
      if (isBlock) {
        defender.stats.blk += 1;
        defTeam.stats.blocks += 1;
      }

      game.shots.push({ x: fromX, y: fromY, made: false, teamSide: side, pts: isThree ? 3 : 2 });
      if (game.shots.length > 18) game.shots.shift();

      shooter.visualEvents = shooter.visualEvents || [];
      shooter.visualEvents.unshift({
        id: playId + '-miss',
        kind: 'shot',
        made: false,
        pts: isThree ? 3 : 2,
        zone: isThree ? '3PT Perimeter' : 'Mid / Paint',
        x: clamp(fromY, 8, 92),
        y: clamp(isThree ? randInt(44, 62) : randInt(16, 38), 9, 70),
        clock: clockStr,
        desc: `MISSED ${isThree ? '3PT' : '2PT'} attempt`,
      });

      play = {
        id: playId,
        sport: game.sport,
        kind: isBlock ? 'block' : 'miss',
        result: 'miss',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        fromX,
        fromY,
        assistX: null,
        assistY: null,
        rimX,
        rimY,
        pts: 0,
        headline: isBlock ? `BLOCKED BY ${defender.name.split(' ')[1].toUpperCase()}!` : `MISS • REB ${defTeam.abbr}`,
        description: isBlock
          ? `${defender.name} swats ${shooter.name}'s attempt at the rim and secures the rebound!`
          : `${shooter.name} misses the ${isThree ? '3-pointer' : 'jumper'}; ${defender.name} grabs the defensive board.`,
        primaryPlayerId: defender.id,
        secondaryPlayerId: shooter.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: isBlock,
      };
      const dDef = applyFantasyDelta(defender, scoringFormat, play);
      play.fptsAwarded.push({ playerId: defender.id, name: defender.name, delta: dDef });
      game.possession = defSide;
    } else {
      // Steal & Turnover
      shooter.stats.tov += 1;
      offTeam.stats.turnovers += 1;
      defender.stats.stl += 1;

      const fromX = isAway ? randInt(56, 75) : randInt(25, 44);
      const fromY = randInt(24, 76);

      play = {
        id: playId,
        sport: 'NBA',
        kind: 'steal',
        result: 'turnover',
        teamSide: defSide,
        teamAbbr: defTeam.abbr,
        clock: clockStr,
        fromX,
        fromY,
        assistX: null,
        assistY: null,
        rimX: isAway ? 9 : 91,
        rimY: 50,
        pts: 0,
        headline: `STEAL BY ${defender.name.split(' ')[1].toUpperCase()}!`,
        description: `${defender.name} jumps the passing lane and steals the ball from ${shooter.name}!`,
        primaryPlayerId: defender.id,
        secondaryPlayerId: shooter.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: true,
      };
      const dDef = applyFantasyDelta(defender, scoringFormat, play);
      const dOff = applyFantasyDelta(shooter, scoringFormat, play);
      play.fptsAwarded = [
        { playerId: defender.id, name: defender.name, delta: dDef },
        { playerId: shooter.id, name: shooter.name, delta: dOff },
      ];
      game.possession = defSide;
    }

    return play;
  }

  // ==================== MLB SIMULATION ====================
  function simulateMlbPlay(game, scoringFormat, forceBigPlay) {
    const side = game.half === 'TOP' ? 'away' : 'home';
    const defSide = side === 'away' ? 'home' : 'away';
    const batTeam = game[side];
    const pitchTeam = game[defSide];

    const batters = game.players.filter((p) => p.teamAbbr === batTeam.abbr && p.pos !== 'P');
    const pitcher = game.players.find((p) => p.teamAbbr === pitchTeam.abbr && p.pos === 'P') || game.players[0];
    const batter = pick(batters);

    const pitchTypes = [
      { type: '4-Seam Fastball', min: 95, max: 101 },
      { type: 'Slider', min: 85, max: 90 },
      { type: 'Curveball', min: 79, max: 84 },
      { type: 'Changeup', min: 86, max: 91 },
    ];
    const pt = pick(pitchTypes);
    const speed = randInt(pt.min, pt.max);

    const r = Math.random();
    let kind;
    if (forceBigPlay) {
      kind = Math.random() < 0.72 ? 'hr' : 'double';
    } else if (r < 0.14) {
      kind = 'hr';
    } else if (r < 0.28) {
      kind = 'double';
    } else if (r < 0.48) {
      kind = 'single';
    } else if (r < 0.59) {
      kind = 'walk';
    } else if (r < 0.79) {
      kind = 'strikeout';
    } else {
      kind = 'out';
    }

    const playId = 'play-' + ++playSeq;
    const clockStr = `${game.half} ${game.period} • ${game.outs} OUT`;
    let runsScored = 0;
    let play;

    if (kind === 'hr') {
      const runners = game.bases.filter(Boolean).length;
      runsScored = runners + 1;
      game.bases = [false, false, false];
      const ev = randInt(106, 117);
      const dist = randInt(402, 456);
      const landX = pick([randInt(10, 26), randInt(42, 58), randInt(74, 90)]);
      const landY = randInt(5, 13);

      batter.stats.hits += 1;
      batter.stats.ab += 1;
      batter.stats.hr += 1;
      batter.stats.rbi += runsScored;
      batter.stats.runs += 1;
      batter.stats.exitVelo = Math.max(batter.stats.exitVelo || 0, ev);
      pitcher.stats.er = (pitcher.stats.er || 0) + runsScored;

      batTeam.score += runsScored;
      batTeam.stats.hits += 1;
      batTeam.stats.homeRuns += 1;
      batTeam.stats.hardHit += 1;

      game.lastPitch = { x: randInt(40, 60), y: randInt(42, 58), speed, type: pt.type, call: 'IN PLAY' };
      game.balls = 0;
      game.strikes = 0;

      play = {
        id: playId,
        sport: 'MLB',
        kind: 'hr',
        result: 'hr',
        teamSide: side,
        teamAbbr: batTeam.abbr,
        clock: clockStr,
        landX,
        landY,
        exitVelo: ev,
        distance: dist,
        headline: `HOME RUN! ${dist} FT • ${runsScored} RBI`,
        description: `CRUSHED! ${batter.name} hammers ${articleFor(speed)} ${speed} mph ${pt.type} ${dist} feet (${ev} mph EV) for a ${runsScored === 1 ? 'solo' : runsScored + '-run'} HOME RUN!`,
        primaryPlayerId: batter.id,
        secondaryPlayerId: pitcher.id,
        fptsAwarded: [],
        isScore: true,
        isBigPlay: true,
      };
      const dB = applyFantasyDelta(batter, scoringFormat, play);
      const dP = applyFantasyDelta(pitcher, scoringFormat, play);
      play.fptsAwarded = [
        { playerId: batter.id, name: batter.name, delta: dB },
        { playerId: pitcher.id, name: pitcher.name, delta: dP },
      ];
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

      batter.stats.hits += 1;
      batter.stats.ab += 1;
      batter.stats.rbi += runsScored;
      batter.stats.exitVelo = Math.max(batter.stats.exitVelo || 0, ev);
      if (runsScored) {
        batTeam.score += runsScored;
        pitcher.stats.er = (pitcher.stats.er || 0) + runsScored;
      }
      batTeam.stats.hits += 1;
      if (ev >= 98) batTeam.stats.hardHit += 1;

      game.lastPitch = { x: randInt(34, 66), y: randInt(34, 66), speed, type: pt.type, call: 'HIT' };
      game.balls = 0;
      game.strikes = 0;

      play = {
        id: playId,
        sport: 'MLB',
        kind,
        result: 'hit',
        teamSide: side,
        teamAbbr: batTeam.abbr,
        clock: clockStr,
        landX,
        landY,
        exitVelo: ev,
        distance: dist,
        headline: `${runsScored ? runsScored + '-RBI ' : ''}${kind.toUpperCase()} • ${ev} MPH`,
        description: `${batter.name} laces ${articleFor(ev)} ${ev} mph ${kind} into the outfield${runsScored ? `, driving in ${runsScored}!` : '.'}`,
        primaryPlayerId: batter.id,
        secondaryPlayerId: pitcher.id,
        fptsAwarded: [],
        isScore: runsScored > 0,
        isBigPlay: kind === 'double' || runsScored > 0,
      };
      const dB = applyFantasyDelta(batter, scoringFormat, play);
      play.fptsAwarded = [{ playerId: batter.id, name: batter.name, delta: dB }];
    } else if (kind === 'walk') {
      if (game.bases[0] && game.bases[1] && game.bases[2]) {
        runsScored = 1;
        batTeam.score += 1;
      } else {
        const b3 = game.bases[2] || (game.bases[0] && game.bases[1]);
        const b2 = game.bases[1] || game.bases[0];
        game.bases = [true, b2, b3];
      }
      batter.stats.bb += 1;
      batter.stats.rbi += runsScored;
      batTeam.stats.walks += 1;
      game.lastPitch = { x: pick([18, 82]), y: randInt(30, 70), speed, type: pt.type, call: 'BALL 4' };
      game.balls = 0;
      game.strikes = 0;

      play = {
        id: playId,
        sport: 'MLB',
        kind: 'walk',
        result: 'walk',
        teamSide: side,
        teamAbbr: batTeam.abbr,
        clock: clockStr,
        landX: 50,
        landY: 75,
        exitVelo: 0,
        distance: 0,
        headline: runsScored ? 'BASES-LOADED WALK! +1 RUN' : 'BASE ON BALLS',
        description: `${batter.name} works a patient walk off ${pitcher.name}${runsScored ? ' to force in a run!' : '.'}`,
        primaryPlayerId: batter.id,
        secondaryPlayerId: pitcher.id,
        fptsAwarded: [],
        isScore: runsScored > 0,
        isBigPlay: false,
      };
      const dB = applyFantasyDelta(batter, scoringFormat, play);
      play.fptsAwarded = [{ playerId: batter.id, name: batter.name, delta: dB }];
    } else {
      // Strikeout or Out in play
      const isK = kind === 'strikeout';
      batter.stats.ab += 1;
      if (isK) {
        batter.stats.so += 1;
        pitcher.stats.so += 1;
        pitchTeam.stats.strikeouts += 1;
      }
      game.outs += 1;
      game.balls = 0;
      game.strikes = 0;
      game.lastPitch = { x: randInt(36, 64), y: randInt(36, 64), speed, type: pt.type, call: isK ? 'STRIKE 3' : 'OUT' };

      const landX = randInt(22, 78);
      const landY = randInt(24, 62);

      play = {
        id: playId,
        sport: 'MLB',
        kind: isK ? 'strikeout' : 'out',
        result: 'out',
        teamSide: defSide,
        teamAbbr: pitchTeam.abbr,
        clock: clockStr,
        landX,
        landY,
        exitVelo: isK ? 0 : randInt(78, 96),
        distance: isK ? 0 : randInt(140, 290),
        headline: isK ? `STRIKEOUT! (${speed} MPH)` : 'FLYOUT • OUT RECORDED',
        description: isK
          ? `${pitcher.name} paints the corner with a filthy ${speed} mph ${pt.type} to strike out ${batter.name}!`
          : `${batter.name} flies out into the outfield; ${game.outs} out${game.outs === 1 ? '' : 's'} in the inning.`,
        primaryPlayerId: pitcher.id,
        secondaryPlayerId: batter.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: isK,
      };
      if (isK) {
        const dP = applyFantasyDelta(pitcher, scoringFormat, play);
        const dB = applyFantasyDelta(batter, scoringFormat, play);
        play.fptsAwarded = [
          { playerId: pitcher.id, name: pitcher.name, delta: dP },
          { playerId: batter.id, name: batter.name, delta: dB },
        ];
      }

      if (game.outs >= 3) {
        batTeam.stats.lob += game.bases.filter(Boolean).length;
        game.outs = 0;
        game.bases = [false, false, false];
        if (game.half === 'TOP') {
          game.half = 'BOT';
          game.possession = 'home';
        } else {
          game.half = 'TOP';
          game.period = game.period >= 9 ? 1 : game.period + 1;
          game.possession = 'away';
        }
      }
    }

    return play;
  }

  // ==================== NHL SIMULATION ====================
  function simulateNhlPlay(game, scoringFormat, forceBigPlay) {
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
    if (game.clockSec <= 0) {
      game.period = game.period >= 3 ? 1 : game.period + 1;
      game.clockSec = 1200;
    }

    const isAway = side === 'away';
    const goalX = isAway ? 91 : 9;
    const goalY = 50;
    const fromX = isAway ? randInt(66, 84) : randInt(16, 34);
    const fromY = randInt(24, 76);
    const passX = isAway ? randInt(58, 76) : randInt(24, 42);
    const passY = fromY > 50 ? randInt(22, 42) : randInt(58, 78);

    const clockStr = FC.formatClock(game);
    const playId = 'play-' + ++playSeq;
    const r = Math.random();
    let kind;
    if (forceBigPlay) {
      kind = 'goal';
    } else if (r < 0.2) {
      kind = 'goal';
    } else if (r < 0.72) {
      kind = 'save';
    } else {
      kind = 'hit';
    }

    let play;
    if (kind === 'goal') {
      shooter.stats.goals += 1;
      shooter.stats.pts += 1;
      shooter.stats.sog += 1;
      assister.stats.assists += 1;
      assister.stats.pts += 1;
      offTeam.score += 1;
      offTeam.stats.sog += 1;
      if (game.powerPlay === side) {
        offTeam.stats.ppGoals += 1;
        game.powerPlay = null;
      }

      play = {
        id: playId,
        sport: 'NHL',
        kind: 'goal',
        result: 'goal',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        fromX,
        fromY,
        passX,
        passY,
        goalX,
        goalY,
        headline: `GOAL! ${offTeam.name.toUpperCase()} SCORE!`,
        description: `SCORES! ${shooter.name} rips a laser past ${goalie.name} off a slick feed from ${assister.name}!`,
        primaryPlayerId: shooter.id,
        secondaryPlayerId: assister.id,
        fptsAwarded: [],
        isScore: true,
        isBigPlay: true,
      };
      const dS = applyFantasyDelta(shooter, scoringFormat, play);
      const dA = applyFantasyDelta(assister, scoringFormat, play);
      play.fptsAwarded = [
        { playerId: shooter.id, name: shooter.name, delta: dS },
        { playerId: assister.id, name: assister.name, delta: dA },
      ];
      game.possession = defSide;
    } else if (kind === 'save') {
      shooter.stats.sog += 1;
      offTeam.stats.sog += 1;
      goalie.stats.saves += 1;
      defTeam.stats.saves += 1;

      play = {
        id: playId,
        sport: 'NHL',
        kind: 'save',
        result: 'save',
        teamSide: side,
        teamAbbr: offTeam.abbr,
        clock: clockStr,
        fromX,
        fromY,
        passX: null,
        passY: null,
        goalX,
        goalY,
        headline: `GLOVE SAVE BY ${goalie.name.split(' ')[1].toUpperCase()}!`,
        description: `${shooter.name} fires a heavy wrister from the slot — robbed by ${goalie.name}!`,
        primaryPlayerId: goalie.id,
        secondaryPlayerId: shooter.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: false,
      };
      const dG = applyFantasyDelta(goalie, scoringFormat, play);
      const dS = applyFantasyDelta(shooter, scoringFormat, play);
      play.fptsAwarded = [
        { playerId: goalie.id, name: goalie.name, delta: dG },
        { playerId: shooter.id, name: shooter.name, delta: dS },
      ];
      if (Math.random() < 0.65) game.possession = defSide;
    } else {
      hitter.stats.hits += 1;
      defTeam.stats.hits += 1;
      if (Math.random() < 0.25) game.powerPlay = Math.random() < 0.5 ? side : defSide;

      play = {
        id: playId,
        sport: 'NHL',
        kind: 'hit',
        result: 'hit',
        teamSide: defSide,
        teamAbbr: defTeam.abbr,
        clock: clockStr,
        fromX: randInt(32, 68),
        fromY: pick([randInt(16, 26), randInt(74, 84)]),
        passX: null,
        passY: null,
        goalX,
        goalY,
        headline: `BIG HIT BY ${hitter.name.split(' ')[1].toUpperCase()}`,
        description: `${hitter.name} delivers a thunderous body check along the boards to separate ${shooter.name} from the puck.`,
        primaryPlayerId: hitter.id,
        secondaryPlayerId: shooter.id,
        fptsAwarded: [],
        isScore: false,
        isBigPlay: false,
      };
      const dH = applyFantasyDelta(hitter, scoringFormat, play);
      play.fptsAwarded = [{ playerId: hitter.id, name: hitter.name, delta: dH }];
      game.possession = defSide;
    }

    return play;
  }

  // Main entry: simulate one play on a game
  FC.simulatePlay = function (game, scoringFormat, forceBigPlay) {
    let play;
    const base = FC.getBaseSport(game.sport);
    if (base === 'football') play = simulateNflPlay(game, scoringFormat, forceBigPlay);
    else if (base === 'basketball') play = simulateNbaPlay(game, scoringFormat, forceBigPlay);
    else if (base === 'baseball') play = simulateMlbPlay(game, scoringFormat, forceBigPlay);
    else play = simulateNhlPlay(game, scoringFormat, forceBigPlay);

    game.lastPlay = play;
    game.playLog.unshift(play);
    if (game.playLog.length > 40) game.playLog.pop();
    updateWinProb(game);

    return play;
  };
})(window.FantasyCast);
