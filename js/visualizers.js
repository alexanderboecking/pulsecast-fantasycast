/* ==========================================================================
   PULSECAST — Customizable Broadcast & Tactical SVG Visualizers
   Supports: Tactical Analytic | Chalkboard X & O | Broadcast Live
   Includes: Per-Player WR Target/Catch/YAC/Drop Maps & X's & O's Shot Charts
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

  function isLightTheme(theme) {
    return theme === 'editorial';
  }

  function getPalette(arenaStyle, theme) {
    const light = isLightTheme(theme);
    if (arenaStyle === 'chalkboard') {
      return light
        ? {
            bg: '#ffffff', turfA: '#ffffff', turfB: '#f8fafc', line: '#94a3b8', lineSub: '#e2e8f0',
            text: '#475569', accent: '#0284c7', gain: '#16a34a', loss: '#dc2626', warn: '#d97706',
            endzoneAlpha: 0.12, ezText: '#1e293b', courtBg: '#ffffff', courtLine: '#64748b',
            iceBg: '#f8fafc', grassA: '#f1f5f9', grassB: '#ffffff', dirt: '#e2e8f0',
          }
        : {
            bg: '#111827', turfA: '#131c2b', turfB: '#162030', line: 'rgba(226,232,240,0.42)', lineSub: 'rgba(226,232,240,0.14)',
            text: 'rgba(226,232,240,0.58)', accent: '#38bdf8', gain: '#34d399', loss: '#f87171', warn: '#fbbf24',
            endzoneAlpha: 0.22, ezText: 'rgba(241,245,249,0.75)', courtBg: '#131c2b', courtLine: 'rgba(226,232,240,0.42)',
            iceBg: '#152030', grassA: '#162231', grassB: '#192738', dirt: '#223144',
          };
    }
    if (arenaStyle === 'analytic') {
      return light
        ? {
            bg: '#f1f5f9', turfA: '#eaf2ee', turfB: '#e3ede8', line: 'rgba(15,23,42,0.24)', lineSub: 'rgba(15,23,42,0.1)',
            text: 'rgba(15,23,42,0.48)', accent: '#0284c7', gain: '#15803d', loss: '#dc2626', warn: '#d97706',
            endzoneAlpha: 0.22, ezText: '#0f172a', courtBg: '#f6f1e7', courtLine: 'rgba(15,23,42,0.34)',
            iceBg: '#eff6ff', grassA: '#e5f0e8', grassB: '#dce9e0', dirt: '#e8ddd2',
          }
        : {
            bg: '#121a22', turfA: '#162620', turfB: '#192b24', line: 'rgba(255,255,255,0.26)', lineSub: 'rgba(255,255,255,0.1)',
            text: 'rgba(255,255,255,0.36)', accent: '#38bdf8', gain: '#22c55e', loss: '#ef4444', warn: '#f59e0b',
            endzoneAlpha: 0.48, ezText: 'rgba(255,255,255,0.82)', courtBg: '#221e1a', courtLine: 'rgba(255,255,255,0.35)',
            iceBg: '#1b2a3a', grassA: '#173022', grassB: '#1a3626', dirt: '#49392c',
          };
    }
    // 'broadcast' (classic vibrant ESPN FantasyCast)
    return {
      bg: '#0a1f14', turfA: '#113522', turfB: '#153f28', line: 'rgba(255,255,255,0.34)', lineSub: 'rgba(255,255,255,0.14)',
      text: 'rgba(255,255,255,0.36)', accent: '#38bdf8', gain: '#22c55e', loss: '#ef4444', warn: '#facc15',
      endzoneAlpha: 0.82, ezText: 'rgba(255,255,255,0.9)', courtBg: '#231c17', courtLine: 'rgba(255,255,255,0.44)',
      iceBg: '#16283d', grassA: '#154728', grassB: '#19522e', dirt: '#6b4b32',
    };
  }

  // ==================== 1. FOOTBALL FIELD (NFL + NCAAF) ====================
  function renderFootballField(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const padX = 80;
    const fieldW = 800;
    const ydX = (y) => padX + Math.max(0, Math.min(100, y)) * (fieldW / 100);
    const pctY = (p) => 28 + (Math.max(5, Math.min(95, p)) / 100) * (H - 56);

    const arenaStyle = opts.arenaStyle || 'analytic';
    const animMode = opts.animIntensity || 'subtle'; // 'full' | 'subtle' | 'static'
    const pal = getPalette(arenaStyle, opts.theme);
    const isBroadcast = arenaStyle === 'broadcast';
    const isCollege = game.sport === 'NCAAF';
    const pathClass = animMode === 'static' ? '' : 'play-path-draw';
    const showMotionBall = animMode === 'full';
    const showPulses = animMode === 'full' && isBroadcast;

    const awayColor = game.away.color;
    const homeColor = game.home.color;
    const offTeam = game[game.possession];
    const playTeam = play ? game[play.teamSide] : offTeam;
    const inRedZone = FC.isNflRedZone(game);

    // Turf bands
    let turfBands = '';
    for (let y = 0; y < 100; y += 5) {
      const fill = (y / 5) % 2 === 0 ? pal.turfA : pal.turfB;
      turfBands += `<rect x="${ydX(y)}" y="0" width="${fieldW / 20}" height="${H}" fill="${fill}" />`;
    }

    // Yard lines & college vs NFL hash spacing
    const hashTop = isCollege ? 106 : 126;
    const hashBot = isCollege ? 248 : 228;
    let markings = '';
    for (let y = 0; y <= 100; y += 5) {
      const x = ydX(y);
      const isMajor = y % 10 === 0;
      markings += `<line x1="${x}" y1="14" x2="${x}" y2="${H - 14}" stroke="${isMajor ? pal.line : pal.lineSub}" stroke-width="${isMajor ? 1.4 : 1}" />`;
    }
    for (let y = 1; y < 100; y++) {
      if (y % 5 === 0) continue;
      const x = ydX(y);
      markings += `<line x1="${x}" y1="${hashTop}" x2="${x}" y2="${hashTop + 5}" stroke="${pal.line}" stroke-width="1" opacity="0.65" />`;
      markings += `<line x1="${x}" y1="${hashBot}" x2="${x}" y2="${hashBot + 5}" stroke="${pal.line}" stroke-width="1" opacity="0.65" />`;
    }
    const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
    nums.forEach((n, idx) => {
      const x = ydX((idx + 1) * 10);
      markings += `
        <text x="${x}" y="44" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="21" font-weight="700" letter-spacing="2">${n}</text>
        <text x="${x}" y="${H - 26}" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="21" font-weight="700" letter-spacing="2">${n}</text>
      `;
    });

    // Red Zone tint
    let redZoneOverlay = '';
    if (inRedZone) {
      const rzX = game.possession === 'away' ? ydX(80) : ydX(0);
      redZoneOverlay = `
        <rect x="${rzX}" y="14" width="${fieldW * 0.2}" height="${H - 28}" fill="rgba(220,38,38,${isBroadcast ? 0.14 : 0.08})" />
        <text x="${rzX + fieldW * 0.1}" y="72" text-anchor="middle" fill="${pal.loss}" opacity="0.55" font-family="Barlow Condensed, sans-serif" font-size="15" font-weight="800" letter-spacing="3">RED ZONE</text>
      `;
    }

    const losX = ydX(game.ballOn);
    const fdX = ydX(game.firstDownLine);
    const showFd = game.firstDownLine > 0 && game.firstDownLine < 100;

    // Live Play Layer (shows exact Air Pass + Catch Spot + YAC Run + Tackle Spot!)
    let playAnimLayer = '';
    if (play) {
      const x1 = ydX(play.fromYard);
      const xCatch = ydX(play.catchYard != null ? play.catchYard : play.toYard);
      const x2 = ydX(play.toYard);
      const y1 = pctY(play.qbY || 50);
      const y2 = pctY(play.targetY || 50);
      const y3 = pctY(play.yacY || play.targetY || 50);
      const pathId = `nfl-path-${uid}`;
      const isLoss = play.yards < 0 || play.result === 'sack' || play.result === 'interception';
      const strokeColor = play.result === 'touchdown'
        ? pal.warn
        : isLoss
          ? pal.loss
          : play.result === 'incomplete'
            ? '#94a3b8'
            : pal.accent;

      // Subtle gain/loss yardage zone
      if ((play.kind === 'pass' || play.kind === 'rush' || play.kind === 'sack') && play.result !== 'incomplete' && Math.abs(x2 - x1) > 2) {
        const rectX = Math.min(x1, x2);
        const rectW = Math.abs(x2 - x1);
        const zoneAlpha = isBroadcast ? 0.28 : 0.14;
        const zoneColor = play.result === 'touchdown'
          ? hexToRgba(pal.warn, zoneAlpha)
          : isLoss
            ? hexToRgba(pal.loss, zoneAlpha)
            : hexToRgba(playTeam.color, zoneAlpha);
        playAnimLayer += `<rect class="${animMode === 'static' ? '' : 'play-zone-expand'}" x="${rectX}" y="14" width="${rectW}" height="${H - 28}" fill="${zoneColor}" />`;
      }

      if (play.result === 'touchdown' && isBroadcast) {
        const ezX = play.toYard >= 99 ? W - padX : 0;
        playAnimLayer += `<rect class="${animMode === 'full' ? 'td-flash-rect' : ''}" x="${ezX}" y="0" width="${padX}" height="${H}" fill="#facc15" opacity="0.45" />`;
      }

      if (play.kind === 'pass' || play.kind === 'interception') {
        const midX = (x1 + xCatch) / 2;
        const arcLift = isBroadcast ? Math.min(100, 32 + Math.abs(xCatch - x1) * 0.24) : Math.min(48, 16 + Math.abs(xCatch - x1) * 0.12);
        const ctrlY = Math.max(24, Math.min(y1, y2) - arcLift);
        const dAir = `M ${x1} ${y1} Q ${midX} ${ctrlY} ${xCatch} ${y2}`;
        const hasYac = play.result !== 'incomplete' && play.result !== 'interception' && Math.abs(x2 - xCatch) > 4;

        playAnimLayer += `
          <!-- QB Origin -->
          <circle cx="${x1}" cy="${y1}" r="5.5" fill="${playTeam.color}" stroke="#fff" stroke-width="1.8" />
          ${isBroadcast ? `<path d="${dAir}" fill="none" stroke="${strokeColor}" stroke-width="8" opacity="0.2" class="${pathClass}" />` : ''}
          <path id="${pathId}" d="${dAir}" fill="none" stroke="${strokeColor}" stroke-width="${isBroadcast ? 3.2 : 2.2}" stroke-linecap="round" stroke-dasharray="${play.result === 'incomplete' || !isBroadcast ? '7 5' : 'none'}" class="${pathClass}" />
        `;

        if (showMotionBall) {
          playAnimLayer += `
            <g>
              <ellipse cx="0" cy="0" rx="8" ry="4.8" fill="#92400e" stroke="#fef3c7" stroke-width="1.4" />
              <animateMotion dur="0.78s" fill="freeze" rotate="auto" keySplines="0.2 0.8 0.2 1" calcMode="spline">
                <mpath href="#${pathId}" xlink:href="#${pathId}" />
              </animateMotion>
            </g>
          `;
        }

        if (play.result === 'incomplete') {
          playAnimLayer += `
            <g transform="translate(${xCatch}, ${y2})">
              <circle r="10" fill="${hexToRgba(pal.loss, 0.15)}" stroke="${pal.loss}" stroke-width="1.8" />
              <line x1="-4.5" y1="-4.5" x2="4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2.2" stroke-linecap="round" />
              <line x1="4.5" y1="-4.5" x2="-4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2.2" stroke-linecap="round" />
            </g>
          `;
        } else if (play.result === 'interception') {
          const retX = ydX(play.retYard || play.toYard);
          const retPath = `M ${xCatch} ${y2} Q ${(xCatch + retX) / 2} ${(y2 + y3) / 2 - 18} ${retX} ${y3}`;
          playAnimLayer += `
            <circle cx="${xCatch}" cy="${y2}" r="7" fill="${pal.loss}" stroke="#fff" stroke-width="1.8" />
            <path d="${retPath}" fill="none" stroke="${pal.loss}" stroke-width="2.6" stroke-dasharray="6 4" class="${pathClass}" />
          `;
        } else {
          // Catch Point Marker
          playAnimLayer += `<circle cx="${xCatch}" cy="${y2}" r="6" fill="${strokeColor}" stroke="#fff" stroke-width="2" />`;
          // YAC Run Vector (Catch Spot -> Tackle/TD Spot!)
          if (hasYac) {
            playAnimLayer += `
              <line x1="${xCatch}" y1="${y2}" x2="${x2}" y2="${y3}" stroke="${pal.gain}" stroke-width="3" stroke-linecap="round" class="${pathClass}" />
              <rect x="${x2 - 5}" y="${y3 - 5}" width="10" height="10" rx="2" fill="${play.result === 'touchdown' ? pal.warn : pal.gain}" stroke="#fff" stroke-width="1.6" />
            `;
          }
          if (showPulses) {
            playAnimLayer += `<circle class="pulse-ring" cx="${x2}" cy="${y3}" r="13" fill="none" stroke="${strokeColor}" stroke-width="2.2" />`;
          }
        }
      } else if (play.kind === 'rush') {
        const c1x = x1 + (x2 - x1) * 0.35;
        const c2x = x1 + (x2 - x1) * 0.72;
        const dRush = `M ${x1} ${y1} C ${c1x} ${y2}, ${c2x} ${y2}, ${x2} ${y3}`;
        playAnimLayer += `
          <circle cx="${x1}" cy="${y1}" r="5" fill="${playTeam.color}" stroke="#fff" stroke-width="1.8" />
          <path id="${pathId}" d="${dRush}" fill="none" stroke="${strokeColor}" stroke-width="${isBroadcast ? 3.5 : 2.5}" stroke-linecap="round" class="${pathClass}" />
          <rect x="${x2 - 5}" y="${y3 - 5}" width="10" height="10" rx="2" fill="${strokeColor}" stroke="#fff" stroke-width="1.6" />
        `;
      } else if (play.kind === 'sack') {
        playAnimLayer += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="${pal.loss}" stroke-width="3" stroke-dasharray="5 4" class="${pathClass}" />
          <g transform="translate(${x2}, ${y1})">
            <line x1="-6" y1="-6" x2="6" y2="6" stroke="${pal.loss}" stroke-width="2.8" />
            <line x1="6" y1="-6" x2="-6" y2="6" stroke="${pal.loss}" stroke-width="2.8" />
          </g>
        `;
      } else if (play.kind === 'fg' || play.kind === 'punt') {
        const kickColor = play.result === 'fg_good' ? pal.gain : play.result === 'fg_miss' ? pal.loss : '#94a3b8';
        const dKick = `M ${x1} ${y1} Q ${(x1 + x2) / 2} 22 ${x2} ${y2}`;
        playAnimLayer += `<path id="${pathId}" d="${dKick}" fill="none" stroke="${kickColor}" stroke-width="2.6" stroke-dasharray="7 4" class="${pathClass}" />`;
      }

      if (!opts.compact && play.yards !== 0) {
        const midX = Math.max(130, Math.min(W - 130, (x1 + x2) / 2));
        const pillBg = play.result === 'touchdown' ? pal.warn : isLoss ? pal.loss : pal.accent;
        const yacNote = play.airYds && play.yacYds ? ` (${play.airYds}A/${play.yacYds}Y)` : '';
        const pillTxt = `${play.yards > 0 ? '+' : ''}${play.yards} YDS${yacNote}`;
        const pillW = Math.max(88, pillTxt.length * 7.2 + 18);
        playAnimLayer += `
          <g transform="translate(${midX}, ${H - 42})">
            <rect x="${-pillW / 2}" y="-12" width="${pillW}" height="22" rx="4" fill="${pillBg}" />
            <text x="0" y="3" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">${esc(pillTxt)}</text>
          </g>
        `;
      }
    }

    // Drive trail
    let driveTrail = '';
    if (game.drivePlays && game.drivePlays.length) {
      const startX = ydX(game.driveStart);
      const currX = ydX(game.ballOn);
      driveTrail = `
        <line x1="${startX}" y1="${H - 7}" x2="${currX}" y2="${H - 7}" stroke="${offTeam.color}" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="${startX}" cy="${H - 7}" r="3" fill="${pal.text}" />
        <circle cx="${currX}" cy="${H - 7}" r="4" fill="${pal.warn}" />
      `;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} field">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        ${turfBands}

        <!-- Endzones -->
        <rect x="0" y="0" width="${padX}" height="${H}" fill="${hexToRgba(awayColor, pal.endzoneAlpha)}" />
        <text x="42" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 42 ${H / 2})" fill="${pal.ezText}" font-family="Barlow Condensed, sans-serif" font-size="30" font-weight="800" letter-spacing="7">${esc(game.away.name.toUpperCase())}</text>

        <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="${hexToRgba(homeColor, pal.endzoneAlpha)}" />
        <text x="${W - 42}" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${W - 42} ${H / 2})" fill="${pal.ezText}" font-family="Barlow Condensed, sans-serif" font-size="30" font-weight="800" letter-spacing="7">${esc(game.home.name.toUpperCase())}</text>

        ${redZoneOverlay}
        <rect x="${padX}" y="14" width="${fieldW}" height="${H - 28}" fill="none" stroke="${pal.line}" stroke-width="1.8" />
        ${markings}

        <!-- Midfield League Badge -->
        <circle cx="${W / 2}" cy="${H / 2}" r="24" fill="none" stroke="${pal.line}" stroke-width="1.4" />
        <text x="${W / 2}" y="${H / 2 + 5}" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="800" letter-spacing="2">${isCollege ? 'CFB' : 'NFL'}</text>

        <!-- LOS & 1st Down -->
        ${play && play.result === 'touchdown' ? '' : `
          ${showFd ? `
            <line x1="${fdX}" y1="14" x2="${fdX}" y2="${H - 14}" stroke="${pal.warn}" stroke-width="2.4" />
            <rect x="${fdX - 15}" y="2" width="30" height="12" rx="2" fill="${pal.warn}" />
            <text x="${fdX}" y="11" text-anchor="middle" fill="#0f172a" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">1ST</text>
          ` : ''}
          <line x1="${losX}" y1="14" x2="${losX}" y2="${H - 14}" stroke="${pal.accent}" stroke-width="2.4" />
          <rect x="${losX - 16}" y="2" width="32" height="12" rx="2" fill="${pal.accent}" />
          <text x="${losX}" y="11" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">LOS</text>
        `}

        ${playAnimLayer}
        ${driveTrail}
      </svg>
    `;
  }

  // ==================== 2. BASKETBALL COURT (NBA + NCAAM) ====================
  function renderBasketballCourt(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const cx = (p) => 40 + (p / 100) * (W - 80);
    const cy = (p) => 22 + (p / 100) * (H - 44);
    const arenaStyle = opts.arenaStyle || 'analytic';
    const animMode = opts.animIntensity || 'subtle';
    const pal = getPalette(arenaStyle, opts.theme);
    const isBroadcast = arenaStyle === 'broadcast';
    const pathClass = animMode === 'static' ? '' : 'play-path-draw';

    // Crisp X's and O's shot chart markers
    let shotDots = '';
    (game.shots || []).forEach((s) => {
      const sx = cx(s.x);
      const sy = cy(s.y);
      if (s.made) {
        shotDots += `<circle cx="${sx}" cy="${sy}" r="5.5" fill="${arenaStyle === 'chalkboard' ? 'none' : hexToRgba(pal.gain, 0.25)}" stroke="${pal.gain}" stroke-width="2.2" />`;
      } else {
        shotDots += `
          <g transform="translate(${sx}, ${sy})" opacity="0.82">
            <line x1="-4.5" y1="-4.5" x2="4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2" />
            <line x1="4.5" y1="-4.5" x2="-4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2" />
          </g>
        `;
      }
    });

    let playAnim = '';
    if (play) {
      const sx = cx(play.fromX || 50);
      const sy = cy(play.fromY || 50);
      const rx = cx(play.rimX || 91);
      const ry = cy(play.rimY || 50);
      const pathId = `nba-shot-${uid}`;
      const teamCol = game[play.teamSide].color;

      if (play.assistX != null && play.assistY != null) {
        const ax = cx(play.assistX);
        const ay = cy(play.assistY);
        playAnim += `
          <circle cx="${ax}" cy="${ay}" r="4.5" fill="${pal.text}" />
          <line x1="${ax}" y1="${ay}" x2="${sx}" y2="${sy}" stroke="${pal.line}" stroke-width="2" stroke-dasharray="5 4" class="${pathClass}" />
        `;
      }

      if (play.kind === 'steal') {
        playAnim += `<circle cx="${sx}" cy="${sy}" r="7" fill="${pal.warn}" stroke="#fff" stroke-width="1.8" />`;
      } else {
        const arcColor = play.result === 'made' ? (play.pts === 3 ? pal.warn : pal.gain) : pal.loss;
        const midX = (sx + rx) / 2;
        const ctrlY = Math.max(20, Math.min(sy, ry) - (isBroadcast ? (play.pts === 3 ? 90 : 52) : 34));
        const dArc = `M ${sx} ${sy} Q ${midX} ${ctrlY} ${rx} ${ry}`;

        playAnim += `
          <circle cx="${sx}" cy="${sy}" r="6" fill="${teamCol}" stroke="#fff" stroke-width="1.8" />
          <path id="${pathId}" d="${dArc}" fill="none" stroke="${arcColor}" stroke-width="${isBroadcast ? 3.2 : 2.2}" stroke-linecap="round" class="${pathClass}" />
        `;
        if (animMode === 'full') {
          playAnim += `
            <g>
              <circle r="6.5" fill="#ea580c" stroke="#fed7aa" stroke-width="1.4" />
              <animateMotion dur="0.76s" fill="freeze" keySplines="0.2 0.8 0.2 1" calcMode="spline">
                <mpath href="#${pathId}" xlink:href="#${pathId}" />
              </animateMotion>
            </g>
          `;
        }
        if (play.result === 'made') {
          playAnim += `<circle cx="${rx}" cy="${ry}" r="8" fill="none" stroke="${arcColor}" stroke-width="2.4" />`;
        } else {
          playAnim += `
            <g transform="translate(${rx}, ${ry})">
              <line x1="-5" y1="-5" x2="5" y2="5" stroke="${pal.loss}" stroke-width="2.4" />
              <line x1="5" y1="-5" x2="-5" y2="5" stroke="${pal.loss}" stroke-width="2.4" />
            </g>
          `;
        }
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} basketball court">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="3" fill="${pal.courtBg}" stroke="${pal.courtLine}" stroke-width="1.8" />

        <rect x="40" y="114" width="150" height="132" fill="${hexToRgba(game.home.color, arenaStyle === 'chalkboard' ? 0.08 : 0.26)}" stroke="${pal.courtLine}" stroke-width="1.4" />
        <rect x="${W - 190}" y="114" width="150" height="132" fill="${hexToRgba(game.away.color, arenaStyle === 'chalkboard' ? 0.08 : 0.26)}" stroke="${pal.courtLine}" stroke-width="1.4" />

        <circle cx="190" cy="180" r="46" fill="none" stroke="${pal.courtLine}" stroke-width="1.3" />
        <circle cx="${W - 190}" cy="180" r="46" fill="none" stroke="${pal.courtLine}" stroke-width="1.3" />

        <path d="M 40 50 L 145 50 A 155 155 0 0 1 145 310 L 40 310" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />
        <path d="M ${W - 40} 50 L ${W - 145} 50 A 155 155 0 0 0 ${W - 145} 310 L ${W - 40} 310" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />

        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="${pal.courtLine}" stroke-width="1.8" />
        <circle cx="${W / 2}" cy="180" r="48" fill="${hexToRgba(game.home.color, arenaStyle === 'chalkboard' ? 0.06 : 0.18)}" stroke="${pal.courtLine}" stroke-width="1.6" />
        <text x="${W / 2}" y="186" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="22" font-weight="800" letter-spacing="3">${esc(game.sport === 'NCAAM' ? 'NCAA' : game.home.abbr)}</text>

        <line x1="72" y1="158" x2="72" y2="202" stroke="${pal.courtLine}" stroke-width="2.5" />
        <circle cx="82" cy="180" r="6.5" fill="none" stroke="#ea580c" stroke-width="2.2" />
        <line x1="${W - 72}" y1="158" x2="${W - 72}" y2="202" stroke="${pal.courtLine}" stroke-width="2.5" />
        <circle cx="${W - 82}" cy="180" r="6.5" fill="none" stroke="#ea580c" stroke-width="2.2" />

        ${shotDots}
        ${playAnim}
      </svg>
    `;
  }

  // ==================== 3. MLB DIAMOND + PITCHCAST ====================
  function renderBaseballDiamond(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const fieldCx = 355;
    const homeY = 326;
    const baseDist = 78;
    const bx1 = fieldCx + baseDist;
    const by1 = homeY - baseDist;
    const bx2 = fieldCx;
    const by2 = homeY - baseDist * 2;
    const bx3 = fieldCx - baseDist;
    const by3 = homeY - baseDist;

    const arenaStyle = opts.arenaStyle || 'analytic';
    const animMode = opts.animIntensity || 'subtle';
    const pal = getPalette(arenaStyle, opts.theme);
    const pathClass = animMode === 'static' ? '' : 'play-path-draw';

    const lx = 115 + ((play ? play.landX : 50) / 100) * 480;
    const ly = 54 + ((play ? play.landY : 40) / 100) * 255;
    const pathId = `mlb-hit-${uid}`;

    let hitAnim = '';
    if (play && play.kind !== 'walk' && play.kind !== 'strikeout') {
      const isHr = play.kind === 'hr';
      const color = isHr ? pal.warn : play.result === 'hit' ? pal.gain : pal.loss;
      const ctrlY = Math.max(24, Math.min(homeY, ly) - (isHr ? 82 : 42));
      const dHit = `M ${fieldCx} ${homeY} Q ${(fieldCx + lx) / 2} ${ctrlY} ${lx} ${ly}`;
      hitAnim = `
        <path id="${pathId}" d="${dHit}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" class="${pathClass}" />
        ${animMode === 'full' ? `
          <g>
            <circle r="5" fill="#fff" stroke="#ef4444" stroke-width="1.4" />
            <animateMotion dur="0.82s" fill="freeze" keySplines="0.2 0.8 0.2 1" calcMode="spline">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
        ` : ''}
        <circle cx="${lx}" cy="${ly}" r="${isHr ? 8 : 5.5}" fill="${color}" stroke="#fff" stroke-width="1.6" />
      `;
    }

    const pitch = game.lastPitch || { x: 50, y: 50, speed: 96, type: '4-Seam', call: 'STRIKE' };
    const szX = 762;
    const szY = 74;
    const szW = 122;
    const szH = 148;
    const px = szX + (pitch.x / 100) * szW;
    const py = szY + (pitch.y / 100) * szH;
    const pColor = pitch.call.includes('BALL') ? pal.accent : pitch.call.includes('HIT') || pitch.call.includes('PLAY') ? pal.gain : pal.loss;

    const renderLeds = (count, max, color, xStart, yPos) => {
      let out = '';
      for (let i = 0; i < max; i++) {
        const active = i < count;
        out += `<circle cx="${xStart + i * 16}" cy="${yPos}" r="4.5" fill="${active ? color : 'rgba(148,163,184,0.22)'}" />`;
      }
      return out;
    };

    const light = isLightTheme(opts.theme) && arenaStyle !== 'broadcast';

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} baseball diamond">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <path d="M ${fieldCx} ${homeY + 10} L 108 164 A 268 104 0 0 1 602 164 Z" fill="${pal.grassA}" stroke="${pal.warn}" stroke-width="2.2" />
        <path d="M ${fieldCx} ${homeY + 10} L 136 180 A 236 92 0 0 1 574 180 Z" fill="${pal.grassB}" />

        <text x="132" y="156" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">330</text>
        <text x="${fieldCx}" y="92" text-anchor="middle" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">405</text>
        <text x="556" y="156" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">330</text>

        <path d="M ${fieldCx} ${homeY + 8} L ${bx1 + 24} ${by1} A 118 118 0 0 0 ${bx3 - 24} ${by3} Z" fill="${pal.dirt}" />
        <polygon points="${fieldCx},${homeY - 12} ${bx1 - 12},${by1} ${bx2},${by2 + 12} ${bx3 + 12},${by3}" fill="${pal.grassA}" />

        <line x1="${fieldCx}" y1="${homeY}" x2="112" y2="160" stroke="${pal.line}" stroke-width="1.8" />
        <line x1="${fieldCx}" y1="${homeY}" x2="598" y2="160" stroke="${pal.line}" stroke-width="1.8" />
        <polygon points="${fieldCx},${homeY} ${bx1},${by1} ${bx2},${by2} ${bx3},${by3}" fill="none" stroke="${pal.line}" stroke-width="1.4" />
        <circle cx="${fieldCx}" cy="${homeY - baseDist}" r="10" fill="${pal.dirt}" stroke="${pal.line}" stroke-width="1" />

        <g transform="translate(${bx1}, ${by1}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[0] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.6" /></g>
        <g transform="translate(${bx2}, ${by2}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[1] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.6" /></g>
        <g transform="translate(${bx3}, ${by3}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[2] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.6" /></g>
        <polygon points="${fieldCx},${homeY + 6} ${fieldCx - 6},${homeY} ${fieldCx - 4},${homeY - 5} ${fieldCx + 4},${homeY - 5} ${fieldCx + 6},${homeY}" fill="#94a3b8" />

        ${hitAnim}

        <rect x="706" y="18" width="234" height="324" rx="6" fill="${light ? '#ffffff' : 'rgba(15,23,42,0.88)'}" stroke="${pal.line}" stroke-width="1.2" />
        <text x="823" y="42" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="700" letter-spacing="2">PITCHCAST ZONE</text>
        <text x="823" y="60" text-anchor="middle" fill="${light ? '#0f172a' : '#fff'}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${pitch.speed} MPH • ${esc(pitch.type)}</text>

        <rect x="${szX}" y="${szY}" width="${szW}" height="${szH}" fill="none" stroke="${pal.line}" stroke-width="1.8" />
        <line x1="${szX + szW / 3}" y1="${szY}" x2="${szX + szW / 3}" y2="${szY + szH}" stroke="${pal.lineSub}" />
        <line x1="${szX + (szW * 2) / 3}" y1="${szY}" x2="${szX + (szW * 2) / 3}" y2="${szY + szH}" stroke="${pal.lineSub}" />
        <line x1="${szX}" y1="${szY + szH / 3}" x2="${szX + szW}" y2="${szY + szH / 3}" stroke="${pal.lineSub}" />
        <line x1="${szX}" y1="${szY + (szH * 2) / 3}" x2="${szX + szW}" y2="${szY + (szH * 2) / 3}" stroke="${pal.lineSub}" />

        <circle cx="${px}" cy="${py}" r="6.5" fill="${pColor}" stroke="#fff" stroke-width="1.8" />

        <text x="726" y="256" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">B</text>
        ${renderLeds(game.balls, 4, pal.gain, 750, 252)}
        <text x="726" y="280" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">S</text>
        ${renderLeds(game.strikes, 3, pal.warn, 750, 276)}
        <text x="726" y="304" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">O</text>
        ${renderLeds(game.outs, 3, pal.loss, 750, 300)}

        <rect x="838" y="256" width="84" height="30" rx="4" fill="${hexToRgba(pColor, 0.16)}" stroke="${pColor}" stroke-width="1" />
        <text x="880" y="275" text-anchor="middle" fill="${light ? '#0f172a' : '#fff'}" font-family="Barlow Condensed, sans-serif" font-size="13" font-weight="800" letter-spacing="1">${esc(pitch.call)}</text>
      </svg>
    `;
  }

  // ==================== 4. NHL HOCKEY RINK ====================
  function renderHockeyRink(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const rx = (p) => 40 + (p / 100) * (W - 80);
    const ry = (p) => 22 + (p / 100) * (H - 44);
    const arenaStyle = opts.arenaStyle || 'analytic';
    const animMode = opts.animIntensity || 'subtle';
    const pal = getPalette(arenaStyle, opts.theme);
    const pathClass = animMode === 'static' ? '' : 'play-path-draw';

    let playAnim = '';
    if (play) {
      const fx = rx(play.fromX || 50);
      const fy = ry(play.fromY || 50);
      const gx = rx(play.goalX || 91);
      const gy = ry(play.goalY || 50);
      const pathId = `nhl-puck-${uid}`;
      const teamCol = game[play.teamSide].color;

      if (play.passX != null && play.passY != null) {
        const px = rx(play.passX);
        const py = ry(play.passY);
        playAnim += `
          <circle cx="${px}" cy="${py}" r="4.5" fill="${teamCol}" stroke="#fff" stroke-width="1.4" />
          <line x1="${px}" y1="${py}" x2="${fx}" y2="${fy}" stroke="${pal.accent}" stroke-width="2" stroke-dasharray="5 4" class="${pathClass}" />
        `;
      }
      if (play.kind === 'hit') {
        playAnim += `<circle cx="${fx}" cy="${fy}" r="7" fill="${pal.warn}" stroke="#fff" stroke-width="1.8" />`;
      } else {
        const isGoal = play.kind === 'goal';
        const col = isGoal ? pal.loss : pal.accent;
        const dShot = `M ${fx} ${fy} L ${gx} ${gy}`;
        playAnim += `
          <circle cx="${fx}" cy="${fy}" r="6" fill="${teamCol}" stroke="#fff" stroke-width="1.6" />
          <path id="${pathId}" d="${dShot}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" class="${pathClass}" />
          <circle cx="${gx}" cy="${gy}" r="${isGoal ? 8 : 5.5}" fill="${col}" stroke="#fff" stroke-width="1.6" />
        `;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} hockey rink">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="72" fill="${pal.iceBg}" stroke="${pal.line}" stroke-width="2" />
        <line x1="112" y1="38" x2="112" y2="${H - 38}" stroke="${hexToRgba(pal.loss, 0.5)}" stroke-width="1.8" />
        <line x1="${W - 112}" y1="38" x2="${W - 112}" y2="${H - 38}" stroke="${hexToRgba(pal.loss, 0.5)}" stroke-width="1.8" />
        <line x1="330" y1="22" x2="330" y2="${H - 22}" stroke="${hexToRgba(pal.accent, 0.6)}" stroke-width="3.5" />
        <line x1="${W - 330}" y1="22" x2="${W - 330}" y2="${H - 22}" stroke="${hexToRgba(pal.accent, 0.6)}" stroke-width="3.5" />
        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="${hexToRgba(pal.loss, 0.6)}" stroke-width="3.5" stroke-dasharray="10 6" />
        <circle cx="${W / 2}" cy="180" r="44" fill="none" stroke="${hexToRgba(pal.accent, 0.4)}" stroke-width="1.6" />
        <circle cx="204" cy="100" r="36" fill="none" stroke="${hexToRgba(pal.loss, 0.35)}" stroke-width="1.4" />
        <circle cx="204" cy="260" r="36" fill="none" stroke="${hexToRgba(pal.loss, 0.35)}" stroke-width="1.4" />
        <circle cx="${W - 204}" cy="100" r="36" fill="none" stroke="${hexToRgba(pal.loss, 0.35)}" stroke-width="1.4" />
        <circle cx="${W - 204}" cy="260" r="36" fill="none" stroke="${hexToRgba(pal.loss, 0.35)}" stroke-width="1.4" />
        <path d="M 112 152 A 28 28 0 0 1 112 208 Z" fill="${hexToRgba(pal.accent, 0.22)}" stroke="${pal.accent}" stroke-width="1.4" />
        <path d="M ${W - 112} 152 A 28 28 0 0 0 ${W - 112} 208 Z" fill="${hexToRgba(pal.accent, 0.22)}" stroke="${pal.accent}" stroke-width="1.4" />
        ${playAnim}
      </svg>
    `;
  }

  // ==================== MAIN ARENA ROUTER ====================
  FC.renderArenaVisualizer = function (game, opts) {
    const options = opts || {};
    const play = options.overridePlay || game.lastPlay;
    const arenaStyle = options.arenaStyle || 'analytic';
    const uid = (game.id + '-' + (play ? play.id : '0') + '-' + (options.nonce || 0)).replace(/[^a-zA-Z0-9_-]/g, '');
    const base = FC.getBaseSport(game.sport);

    let svgHtml = '';
    if (base === 'football') svgHtml = renderFootballField(game, play, uid, options);
    else if (base === 'basketball') svgHtml = renderBasketballCourt(game, play, uid, options);
    else if (base === 'baseball') svgHtml = renderBaseballDiamond(game, play, uid, options);
    else svgHtml = renderHockeyRink(game, play, uid, options);

    let overlays = '';
    if (play) {
      const isMinimalOverlay = arenaStyle !== 'broadcast';
      const bannerClass = isMinimalOverlay
        ? 'type-analytic'
        : play.isScore
          ? 'type-score'
          : play.result === 'interception' || play.result === 'sack' || play.result === 'turnover'
            ? 'type-turnover'
            : play.isBigPlay
              ? 'type-big'
              : '';

      overlays += `
        <div class="play-callout-banner ${bannerClass}">
          <span>${esc(play.teamAbbr)}</span>
          <span>•</span>
          <span>${esc(play.headline)}</span>
        </div>
      `;

      if (!options.compact && play.fptsAwarded && play.fptsAwarded.length) {
        const top = play.fptsAwarded[0];
        if (top && top.delta !== 0) {
          const sign = top.delta > 0 ? '+' : '';
          overlays += `
            <div class="fpts-float-badge ${top.delta < 0 ? 'negative' : ''}">
              ${esc((top.name || '').split(' ').slice(-1)[0])} ${sign}${top.delta.toFixed(1)} FPTS
            </div>
          `;
        }
      }
    }

    return `
      <div class="arena-svg-container" data-anim-key="${uid}">
        ${overlays}
        ${svgHtml}
      </div>
    `;
  };

  // ==================== 5. PER-PLAYER ADVANCED VISUAL ANALYTICS ====================
  // WR Target / Catch / YAC / Tackle / Drop Field Map + NBA/NCAAM X's & O's Shot Chart + MLB/NHL Maps!
  FC.renderPlayerAnalyticsChart = function (player, opts) {
    const options = opts || {};
    const theme = options.theme || 'broadcast';
    const filter = options.filter || 'all';
    const selectedId = options.selectedEventId || null;
    const base = FC.getBaseSport(player.sport);
    const events = player.visualEvents || [];
    const pal = getPalette(options.arenaStyle === 'broadcast' ? 'analytic' : (options.arenaStyle || 'analytic'), theme);
    const light = isLightTheme(theme);

    // ---- A. FOOTBALL (NFL / NCAAF): WR TARGET / DROP / CATCH / YAC / TACKLE MAP ----
    if (base === 'football') {
      const W = 820;
      const H = 310;
      const padX = 54;
      const fw = W - padX * 2;
      const ydX = (y) => padX + Math.max(0, Math.min(100, y)) * (fw / 100);
      const pctY = (p) => 22 + (Math.max(6, Math.min(94, p)) / 100) * (H - 44);

      const filtered = events.filter((ev) => {
        if (filter === 'catches') return ev.outcome === 'catch' || ev.outcome === 'td';
        if (filter === 'drops') return ev.outcome === 'drop' || ev.outcome === 'incomplete';
        if (filter === 'tds') return ev.outcome === 'td';
        return true;
      });

      let grid = '';
      for (let y = 0; y <= 100; y += 10) {
        const x = ydX(y);
        grid += `<line x1="${x}" y1="16" x2="${x}" y2="${H - 16}" stroke="${pal.line}" stroke-width="${y === 50 ? 1.5 : 1}" opacity="0.65" />`;
        if (y > 0 && y < 100) {
          const lbl = y <= 50 ? y : 100 - y;
          grid += `<text x="${x}" y="${H - 4}" text-anchor="middle" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">${lbl}</text>`;
        }
      }

      let vectors = '';
      filtered.forEach((ev) => {
        const isSel = selectedId && selectedId === ev.id;
        const dim = selectedId && !isSel ? 0.22 : 1;
        const xLos = ydX(ev.losYard);
        const xCatch = ydX(ev.catchYard);
        const xEnd = ydX(ev.endYard);
        const yCatch = pctY(ev.catchY);
        const yEnd = pctY(ev.endY);
        const yLos = pctY(50);

        if (ev.outcome === 'drop' || ev.outcome === 'incomplete') {
          const col = ev.outcome === 'drop' ? pal.loss : '#94a3b8';
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <line x1="${xLos}" y1="${yLos}" x2="${xCatch}" y2="${yCatch}" stroke="${col}" stroke-width="${isSel ? 2.4 : 1.4}" stroke-dasharray="4 4" opacity="0.7" />
              <circle cx="${xCatch}" cy="${yCatch}" r="${isSel ? 11 : 8}" fill="${hexToRgba(col, 0.14)}" stroke="${col}" stroke-width="1.6" />
              <line x1="${xCatch - 4.5}" y1="${yCatch - 4.5}" x2="${xCatch + 4.5}" y2="${yCatch + 4.5}" stroke="${col}" stroke-width="2.2" stroke-linecap="round" />
              <line x1="${xCatch + 4.5}" y1="${yCatch - 4.5}" x2="${xCatch - 4.5}" y2="${yCatch + 4.5}" stroke="${col}" stroke-width="2.2" stroke-linecap="round" />
            </g>
          `;
        } else if (ev.outcome === 'rush') {
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <circle cx="${xLos}" cy="${yLos}" r="3.5" fill="${pal.accent}" />
              <line x1="${xLos}" y1="${yLos}" x2="${xEnd}" y2="${yEnd}" stroke="${pal.accent}" stroke-width="${isSel ? 3.2 : 2.2}" stroke-linecap="round" />
              <rect x="${xEnd - 4.5}" y="${yEnd - 4.5}" width="9" height="9" rx="1.5" fill="${pal.accent}" stroke="#fff" stroke-width="1.2" />
            </g>
          `;
        } else {
          const isTd = ev.outcome === 'td';
          const airCol = pal.accent;
          const yacCol = isTd ? pal.warn : pal.gain;
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <!-- LOS Origin -> Air Target Dashed Line -->
              <circle cx="${xLos}" cy="${yLos}" r="3" fill="${airCol}" opacity="0.7" />
              <line x1="${xLos}" y1="${yLos}" x2="${xCatch}" y2="${yCatch}" stroke="${airCol}" stroke-width="${isSel ? 2.4 : 1.5}" stroke-dasharray="5 4" />
              <!-- Catch Spot (Solid Circle) -->
              <circle cx="${xCatch}" cy="${yCatch}" r="${isSel ? 6.5 : 5}" fill="${airCol}" stroke="#fff" stroke-width="1.6" />
              <!-- YAC Run Vector (Catch Spot -> Tackle/Down Spot!) -->
              <line x1="${xCatch}" y1="${yCatch}" x2="${xEnd}" y2="${yEnd}" stroke="${yacCol}" stroke-width="${isSel ? 3.8 : 2.6}" stroke-linecap="round" />
              ${isTd
                ? `<circle cx="${xEnd}" cy="${yEnd}" r="7" fill="${pal.warn}" stroke="#fff" stroke-width="1.6" />`
                : `<rect x="${xEnd - 4.5}" y="${yEnd - 4.5}" width="9" height="9" rx="1.5" fill="${yacCol}" stroke="#fff" stroke-width="1.4" />`
              }
            </g>
          `;
        }
      });

      const catches = events.filter((e) => e.outcome === 'catch' || e.outcome === 'td');
      const drops = events.filter((e) => e.outcome === 'drop');
      const totAir = catches.reduce((s, e) => s + (e.airYds || 0), 0);
      const totYac = catches.reduce((s, e) => s + (e.yacYds || 0), 0);
      const activeEv = filtered.find((e) => e.id === selectedId) || filtered[0];

      return `
        <div class="player-vis-shell">
          <div class="player-vis-toolbar">
            <div class="filter-seg">
              <button class="seg-btn ${filter === 'all' ? 'active' : ''}" data-vis-filter="all">All (${events.length})</button>
              <button class="seg-btn ${filter === 'catches' ? 'active' : ''}" data-vis-filter="catches">Catches + YAC (${catches.length})</button>
              <button class="seg-btn ${filter === 'drops' ? 'active' : ''}" data-vis-filter="drops">Drops / Inc (${events.filter((e) => e.outcome === 'drop' || e.outcome === 'incomplete').length})</button>
              <button class="seg-btn ${filter === 'tds' ? 'active' : ''}" data-vis-filter="tds">TDs (${events.filter((e) => e.outcome === 'td').length})</button>
            </div>
            <div class="vis-metrics-inline tabular">
              <span>AIR <strong>${totAir}</strong> yds</span>
              <span>YAC <strong>${totYac}</strong> yds</span>
              <span>DROPS <strong style="color:${pal.loss}">${drops.length}</strong></span>
            </div>
          </div>

          <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" style="border-radius:6px; border:1px solid var(--border-subtle);">
            <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.turfA}" />
            <rect x="0" y="0" width="${padX}" height="${H}" fill="${light ? '#e2e8f0' : 'rgba(255,255,255,0.04)'}" />
            <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="${hexToRgba(pal.warn, 0.16)}" />
            <text x="${W - 27}" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${W - 27} ${H / 2})" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="16" font-weight="800" letter-spacing="4">END ZONE →</text>
            <rect x="${padX}" y="16" width="${fw}" height="${H - 32}" fill="none" stroke="${pal.line}" stroke-width="1.4" />
            ${grid}
            ${vectors}
          </svg>

          <div class="vis-legend">
            <span><i class="leg-dot" style="background:${pal.accent}"></i>Catch Spot</span>
            <span><i class="leg-line" style="background:${pal.gain}"></i>YAC Run</span>
            <span><i class="leg-sq" style="background:${pal.gain}"></i>Went Down / Tackled</span>
            <span><i class="leg-x" style="color:${pal.loss}">✕</i>Drop / Incomplete</span>
            <span><i class="leg-dot" style="background:${pal.warn}"></i>TD</span>
          </div>

          ${activeEv ? `
            <div class="vis-detail-card">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:3px;">
                <strong style="font-size:12px;">${esc(activeEv.route || 'Play')} • ${esc(activeEv.clock || '')}</strong>
                <span class="tabular" style="font-family:var(--font-mono); font-size:11px; color:var(--accent-brand);">
                  AIR ${activeEv.airYds || 0} YDS • YAC ${activeEv.yacYds || 0} YDS • TOTAL ${activeEv.totalYds || 0} YDS
                </span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary);">${esc(activeEv.desc)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    // ---- B. BASKETBALL (NBA / NCAAM): INDIVIDUAL X's & O's HALF-COURT SHOT CHART ----
    if (base === 'basketball') {
      const W = 540;
      const H = 370;
      const sx = (p) => 24 + (p / 100) * (W - 48);
      const sy = (p) => 22 + (p / 100) * (H - 44);

      const filtered = events.filter((ev) => {
        if (filter === 'makes') return ev.made;
        if (filter === 'misses') return !ev.made;
        if (filter === '3pt') return ev.pts === 3;
        return true;
      });

      const makes = events.filter((e) => e.made);
      const threes = events.filter((e) => e.pts === 3);
      const threeMakes = threes.filter((e) => e.made);
      const twos = events.filter((e) => e.pts !== 3);
      const twoMakes = twos.filter((e) => e.made);
      const pct = (m, a) => (a ? Math.round((m / a) * 100) + '%' : '—');

      let markers = '';
      filtered.forEach((ev) => {
        const x = sx(ev.x);
        const y = sy(ev.y);
        const isSel = selectedId && selectedId === ev.id;
        const dim = selectedId && !isSel ? 0.25 : 1;
        if (ev.made) {
          const col = ev.pts === 3 ? pal.accent : pal.gain;
          markers += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <circle cx="${x}" cy="${y}" r="${isSel ? 10 : 7.5}" fill="${hexToRgba(col, 0.16)}" stroke="${col}" stroke-width="2.4" />
              ${ev.pts === 3 ? `<circle cx="${x}" cy="${y}" r="2.6" fill="${col}" />` : ''}
            </g>
          `;
        } else {
          markers += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <line x1="${x - 6}" y1="${y - 6}" x2="${x + 6}" y2="${y + 6}" stroke="${pal.loss}" stroke-width="${isSel ? 3.2 : 2.3}" stroke-linecap="round" />
              <line x1="${x + 6}" y1="${y - 6}" x2="${x - 6}" y2="${y + 6}" stroke="${pal.loss}" stroke-width="${isSel ? 3.2 : 2.3}" stroke-linecap="round" />
            </g>
          `;
        }
      });

      const activeEv = filtered.find((e) => e.id === selectedId) || filtered[0];

      return `
        <div class="player-vis-shell">
          <div class="player-vis-toolbar">
            <div class="filter-seg">
              <button class="seg-btn ${filter === 'all' ? 'active' : ''}" data-vis-filter="all">All (${events.length})</button>
              <button class="seg-btn ${filter === 'makes' ? 'active' : ''}" data-vis-filter="makes">Makes O (${makes.length})</button>
              <button class="seg-btn ${filter === 'misses' ? 'active' : ''}" data-vis-filter="misses">Misses X (${events.length - makes.length})</button>
              <button class="seg-btn ${filter === '3pt' ? 'active' : ''}" data-vis-filter="3pt">3PT (${threes.length})</button>
            </div>
            <div class="vis-metrics-inline tabular">
              <span>FG <strong>${makes.length}/${events.length}</strong> (${pct(makes.length, events.length)})</span>
              <span>3PT <strong>${threeMakes.length}/${threes.length}</strong> (${pct(threeMakes.length, threes.length)})</span>
              <span>2PT <strong>${twoMakes.length}/${twos.length}</strong> (${pct(twoMakes.length, twos.length)})</span>
            </div>
          </div>

          <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" style="max-height:310px; border-radius:6px; border:1px solid var(--border-subtle);">
            <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.courtBg}" />
            <rect x="24" y="22" width="${W - 48}" height="${H - 44}" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />
            <!-- Paint / Key -->
            <rect x="${W / 2 - 76}" y="22" width="152" height="162" fill="${hexToRgba(pal.accent, 0.06)}" stroke="${pal.courtLine}" stroke-width="1.5" />
            <circle cx="${W / 2}" cy="184" r="52" fill="none" stroke="${pal.courtLine}" stroke-width="1.4" />
            <!-- Restricted Area & Rim -->
            <path d="M ${W / 2 - 36} 48 A 36 36 0 0 0 ${W / 2 + 36} 48" fill="none" stroke="${pal.courtLine}" stroke-width="1.4" />
            <line x1="${W / 2 - 26}" y1="40" x2="${W / 2 + 26}" y2="40" stroke="${pal.courtLine}" stroke-width="2.5" />
            <circle cx="${W / 2}" cy="50" r="7" fill="none" stroke="#ea580c" stroke-width="2.2" />
            <!-- 3-Point Arc -->
            <path d="M 54 22 L 54 114 A 216 216 0 0 0 ${W - 54} 114 L ${W - 54} 22" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />
            ${markers}
          </svg>

          <div class="vis-legend">
            <span><i class="leg-o" style="border-color:${pal.gain}"></i>2PT Make (O)</span>
            <span><i class="leg-o" style="border-color:${pal.accent}"></i>3PT Make (⊙)</span>
            <span><i class="leg-x" style="color:${pal.loss}">✕</i>Missed Shot (X)</span>
          </div>

          ${activeEv ? `
            <div class="vis-detail-card">
              <strong style="font-size:12px;">${esc(activeEv.zone || 'Shot')} • ${esc(activeEv.clock || '')}</strong>
              <span style="font-size:12px; color:var(--text-secondary); margin-left:8px;">${esc(activeEv.desc)}</span>
            </div>
          ` : ''}
        </div>
      `;
    }

    // ---- C. BASEBALL & HOCKEY INDIVIDUAL SPRAY / SHOT CHARTS ----
    const W = 540;
    const H = 260;
    let dots = '';
    events.forEach((ev) => {
      if (base === 'baseball') {
        const x = ev.kind === 'pitch' ? 180 + (ev.x / 100) * 180 : 60 + ((ev.landX || 50) / 100) * 420;
        const y = ev.kind === 'pitch' ? 40 + (ev.y / 100) * 180 : 28 + ((ev.landY || 40) / 100) * 200;
        const col = ev.outcome === 'hr' ? pal.warn : (ev.outcome === 'hit' || ev.outcome === 'strike') ? pal.gain : pal.loss;
        dots += ev.outcome === 'out'
          ? `<g transform="translate(${x},${y})"><line x1="-5" y1="-5" x2="5" y2="5" stroke="${col}" stroke-width="2.2"/><line x1="5" y1="-5" x2="-5" y2="5" stroke="${col}" stroke-width="2.2"/></g>`
          : `<circle cx="${x}" cy="${y}" r="${ev.outcome === 'hr' ? 7.5 : 5.5}" fill="${hexToRgba(col, 0.25)}" stroke="${col}" stroke-width="2.2" />`;
      } else {
        const x = 60 + ((ev.x || 70) / 100) * 420;
        const y = 26 + ((ev.y || 50) / 100) * 208;
        const col = ev.outcome === 'goal' ? pal.warn : pal.accent;
        dots += `<circle cx="${x}" cy="${y}" r="${ev.outcome === 'goal' ? 8 : 5.5}" fill="${hexToRgba(col, 0.28)}" stroke="${col}" stroke-width="2.2" />`;
      }
    });

    return `
      <div class="player-vis-shell">
        <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" style="border-radius:6px; border:1px solid var(--border-subtle);">
          <rect x="0" y="0" width="${W}" height="${H}" fill="${base === 'baseball' ? pal.grassA : pal.iceBg}" />
          ${base === 'baseball' && player.pos === 'P'
            ? `<rect x="180" y="40" width="180" height="180" fill="none" stroke="${pal.line}" stroke-width="2" />
               <line x1="240" y1="40" x2="240" y2="220" stroke="${pal.lineSub}" /><line x1="300" y1="40" x2="300" y2="220" stroke="${pal.lineSub}" />
               <line x1="180" y1="100" x2="360" y2="100" stroke="${pal.lineSub}" /><line x1="180" y1="160" x2="360" y2="160" stroke="${pal.lineSub}" />`
            : base === 'baseball'
              ? `<path d="M 270 238 L 72 110 A 210 92 0 0 1 468 110 Z" fill="${pal.grassB}" stroke="${pal.warn}" stroke-width="2" />`
              : `<rect x="24" y="20" width="${W - 48}" height="${H - 40}" rx="48" fill="none" stroke="${pal.line}" stroke-width="2" />
                 <line x1="270" y1="20" x2="270" y2="${H - 20}" stroke="${hexToRgba(pal.accent, 0.5)}" stroke-width="3" />`
          }
          ${dots}
        </svg>
        <div class="vis-legend">
          <span>${base === 'baseball' ? (player.pos === 'P' ? 'Pitch Location Plot (Strike Zone)' : 'Spray Chart (★ HR • O Hit • X Out)') : 'Attacking-Zone Shot & Goal Map'}</span>
        </div>
      </div>
    `;
  };

  // Win Probability SVG Sparkline
  FC.renderWinProbChart = function (game) {
    const hist = game.winProbHistory || [50];
    const W = 320;
    const H = 56;
    const pts = hist.map((val, i) => {
      const x = hist.length === 1 ? W : (i / (hist.length - 1)) * W;
      const y = H - (val / 100) * H;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

    const lastY = H - (game.winProbHome / 100) * H;
    const homeFav = game.winProbHome >= 50;
    const lineCol = homeFav ? game.home.color : game.away.color;

    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:56px; display:block; overflow:visible;">
        <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="rgba(148,163,184,0.28)" stroke-dasharray="4 4" />
        <polyline fill="none" stroke="${lineCol}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts}" />
        <circle cx="${W}" cy="${lastY.toFixed(1)}" r="3.8" fill="${lineCol}" stroke="#fff" stroke-width="1.4" />
      </svg>
    `;
  };

  // Player Fantasy Points Trend Sparkline
  FC.renderPlayerSparkline = function (player, color) {
    const hist = player.fptsHistory || [player.stats.fpts];
    const W = 420;
    const H = 64;
    const min = Math.min(...hist, 0);
    const max = Math.max(...hist, min + 5);
    const span = max - min || 1;
    const pts = hist.map((val, i) => {
      const x = hist.length === 1 ? W : (i / (hist.length - 1)) * W;
      const y = H - 8 - ((val - min) / span) * (H - 16);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const areaPts = `0,${H} ${pts.join(' ')} ${W},${H}`;
    const last = pts[pts.length - 1].split(',');
    return `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:64px; display:block;">
        <polygon points="${areaPts}" fill="${hexToRgba(color || '#38bdf8', 0.16)}" />
        <polyline fill="none" stroke="${color || '#38bdf8'}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="4" fill="${color || '#38bdf8'}" stroke="#fff" stroke-width="1.4" />
      </svg>
    `;
  };
})(window.FantasyCast);
