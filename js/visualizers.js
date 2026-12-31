/* ==========================================================================
   PULSECAST — Animated Broadcast SVG Visualizers
   ESPN FantasyCast-style Football Field + NBA Court + MLB Diamond + NHL Rink
   ========================================================================== */

window.FantasyCast = window.FantasyCast || {};

(function (FC) {
  'use strict';

  function esc(str) {
    return String(str || '')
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

  // ==================== 1. NFL FANTASYCAST FOOTBALL FIELD ====================
  function renderFootballField(game, play, uid, compact) {
    const W = 960;
    const H = 360;
    const padX = 80; // endzones 0..80 and 880..960
    const fieldW = 800; // 100 yards => 8px per yard
    const ydX = (y) => padX + Math.max(0, Math.min(100, y)) * (fieldW / 100);
    const pctY = (p) => 28 + (Math.max(5, Math.min(95, p)) / 100) * (H - 56);

    const awayColor = game.away.color;
    const homeColor = game.home.color;
    const offTeam = game[game.possession];
    const playTeam = play ? game[play.teamSide] : offTeam;
    const inRedZone = FC.isNflRedZone(game);

    // 5-yard alternating turf stripes
    let turfBands = '';
    for (let y = 0; y < 100; y += 5) {
      const fill = (y / 5) % 2 === 0 ? '#113522' : '#153f28';
      turfBands += `<rect x="${ydX(y)}" y="0" width="${fieldW / 20}" height="${H}" fill="${fill}" />`;
    }

    // Yard lines, numbers & hash marks
    let markings = '';
    for (let y = 0; y <= 100; y += 5) {
      const x = ydX(y);
      const isMajor = y % 10 === 0;
      markings += `<line x1="${x}" y1="14" x2="${x}" y2="${H - 14}" stroke="rgba(255,255,255,${isMajor ? 0.32 : 0.14})" stroke-width="${isMajor ? 1.5 : 1}" />`;
    }
    // Hash marks every 1 yard
    for (let y = 1; y < 100; y++) {
      if (y % 5 === 0) continue;
      const x = ydX(y);
      markings += `<line x1="${x}" y1="126" x2="${x}" y2="132" stroke="rgba(255,255,255,0.22)" stroke-width="1" />`;
      markings += `<line x1="${x}" y1="228" x2="${x}" y2="234" stroke="rgba(255,255,255,0.22)" stroke-width="1" />`;
    }
    // Yard numbers
    const nums = [10, 20, 30, 40, 50, 40, 30, 20, 10];
    nums.forEach((n, idx) => {
      const x = ydX((idx + 1) * 10);
      markings += `
        <text x="${x}" y="46" text-anchor="middle" fill="rgba(255,255,255,0.34)" font-family="Barlow Condensed, sans-serif" font-size="22" font-weight="800" letter-spacing="2">${n}</text>
        <text x="${x}" y="${H - 28}" text-anchor="middle" fill="rgba(255,255,255,0.34)" font-family="Barlow Condensed, sans-serif" font-size="22" font-weight="800" letter-spacing="2">${n}</text>
      `;
    });

    // Red Zone shaded tint
    let redZoneOverlay = '';
    if (inRedZone) {
      const rzX = game.possession === 'away' ? ydX(80) : ydX(0);
      redZoneOverlay = `
        <rect x="${rzX}" y="14" width="${fieldW * 0.2}" height="${H - 28}" fill="url(#rzGrad-${uid})" />
        <text x="${rzX + fieldW * 0.1}" y="76" text-anchor="middle" fill="rgba(248,113,113,0.45)" font-family="Barlow Condensed, sans-serif" font-size="18" font-weight="800" letter-spacing="4">RED ZONE</text>
      `;
    }

    // Current Line of Scrimmage & First Down Line
    const losX = ydX(game.ballOn);
    const fdX = ydX(game.firstDownLine);
    const showFd = game.firstDownLine > 0 && game.firstDownLine < 100;

    // Animated Live Play Layer
    let playAnimLayer = '';
    if (play) {
      const x1 = ydX(play.fromYard);
      const x2 = ydX(play.toYard);
      const y1 = pctY(play.qbY || 50);
      const y2 = pctY(play.targetY || 50);
      const y3 = pctY(play.yacY || play.targetY || 50);
      const pathId = `nfl-path-${uid}`;
      const isGain = play.yards > 0;
      const isLoss = play.yards < 0 || play.result === 'sack' || play.result === 'interception';
      const strokeColor = play.result === 'touchdown'
        ? '#facc15'
        : isLoss
          ? '#ef4444'
          : play.result === 'incomplete'
            ? '#94a3b8'
            : '#38bdf8';

      // Yardage zone fill
      if (play.kind === 'pass' || play.kind === 'rush' || play.kind === 'sack') {
        if (play.result !== 'incomplete' && Math.abs(x2 - x1) > 2) {
          const rectX = Math.min(x1, x2);
          const rectW = Math.abs(x2 - x1);
          const zoneColor = play.result === 'touchdown'
            ? 'rgba(250, 204, 21, 0.24)'
            : isLoss
              ? 'rgba(239, 68, 68, 0.24)'
              : hexToRgba(playTeam.color, 0.34);
          playAnimLayer += `
            <rect class="play-zone-expand" x="${rectX}" y="14" width="${rectW}" height="${H - 28}" fill="${zoneColor}" />
          `;
        }
      }

      // TD Endzone Celebration Flash
      if (play.result === 'touchdown') {
        const ezX = play.toYard >= 99 ? W - padX : 0;
        playAnimLayer += `
          <rect class="td-flash-rect" x="${ezX}" y="0" width="${padX}" height="${H}" fill="#facc15" opacity="0.55" />
          <circle class="pulse-ring" cx="${ezX + padX / 2}" cy="${y2}" r="26" fill="none" stroke="#fef08a" stroke-width="4" />
        `;
      }

      // Pass trajectory (curved ESPN FantasyCast arc + animated flying football!)
      if (play.kind === 'pass' || play.kind === 'interception') {
        const midX = (x1 + x2) / 2;
        const arcLift = Math.min(110, 34 + Math.abs(x2 - x1) * 0.26);
        const ctrlY = Math.max(20, Math.min(y1, y2) - arcLift);
        const dPath = `M ${x1} ${y1} Q ${midX} ${ctrlY} ${x2} ${y2}`;
        const dashAttr = play.result === 'incomplete' ? 'stroke-dasharray="8 6"' : '';

        playAnimLayer += `
          <!-- QB Origin -->
          <circle cx="${x1}" cy="${y1}" r="6" fill="${playTeam.color}" stroke="#fff" stroke-width="2" />
          <circle class="pulse-ring" cx="${x1}" cy="${y1}" r="10" fill="none" stroke="#fff" stroke-width="1.5" />

          <!-- Glowing Pass Arc -->
          <path d="${dPath}" fill="none" stroke="${strokeColor}" stroke-width="9" stroke-linecap="round" opacity="0.22" class="play-path-draw" />
          <path id="${pathId}" d="${dPath}" fill="none" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round" ${dashAttr} class="play-path-draw" />

          <!-- Flying Football Along Arc -->
          <g>
            <ellipse cx="0" cy="0" rx="9" ry="5.5" fill="#92400e" stroke="#fef3c7" stroke-width="1.6" />
            <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="#fff" stroke-width="1.3" />
            <line x1="-2" y1="-2" x2="-2" y2="2" stroke="#fff" stroke-width="1" />
            <line x1="0" y1="-2" x2="0" y2="2" stroke="#fff" stroke-width="1" />
            <line x1="2" y1="-2" x2="2" y2="2" stroke="#fff" stroke-width="1" />
            <animateMotion dur="0.82s" fill="freeze" rotate="auto" keySplines="0.2 0.8 0.2 1" calcMode="spline">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
        `;

        if (play.result === 'incomplete') {
          playAnimLayer += `
            <g transform="translate(${x2}, ${y2})">
              <circle r="13" fill="rgba(239,68,68,0.22)" stroke="#f87171" stroke-width="2" />
              <line x1="-5" y1="-5" x2="5" y2="5" stroke="#fca5a5" stroke-width="2.5" stroke-linecap="round" />
              <line x1="5" y1="-5" x2="-5" y2="5" stroke="#fca5a5" stroke-width="2.5" stroke-linecap="round" />
            </g>
          `;
        } else if (play.result === 'interception') {
          const retX = ydX(play.retYard || play.toYard);
          const retPath = `M ${x2} ${y2} Q ${(x2 + retX) / 2} ${(y2 + y3) / 2 - 20} ${retX} ${y3}`;
          playAnimLayer += `
            <circle class="pulse-ring" cx="${x2}" cy="${y2}" r="16" fill="none" stroke="#ef4444" stroke-width="3" />
            <circle cx="${x2}" cy="${y2}" r="8" fill="#ef4444" stroke="#fff" stroke-width="2" />
            <path d="${retPath}" fill="none" stroke="#ef4444" stroke-width="3" stroke-dasharray="6 4" class="play-path-draw" />
          `;
        } else {
          playAnimLayer += `
            <circle class="pulse-ring" cx="${x2}" cy="${y2}" r="13" fill="none" stroke="${strokeColor}" stroke-width="2.5" />
            <circle cx="${x2}" cy="${y2}" r="6.5" fill="${strokeColor}" stroke="#fff" stroke-width="2" />
          `;
        }
      } else if (play.kind === 'rush') {
        const c1x = x1 + (x2 - x1) * 0.35;
        const c2x = x1 + (x2 - x1) * 0.72;
        const dRush = `M ${x1} ${y1} C ${c1x} ${y2}, ${c2x} ${y2}, ${x2} ${y3}`;
        playAnimLayer += `
          <circle cx="${x1}" cy="${y1}" r="5.5" fill="${playTeam.color}" stroke="#fff" stroke-width="2" />
          <path d="${dRush}" fill="none" stroke="${strokeColor}" stroke-width="11" stroke-linecap="round" opacity="0.22" class="play-path-draw" />
          <path id="${pathId}" d="${dRush}" fill="none" stroke="${strokeColor}" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 5" class="play-path-draw" />
          <g>
            <circle r="8" fill="${playTeam.color}" stroke="#fff" stroke-width="2" />
            <animateMotion dur="0.78s" fill="freeze" keySplines="0.22 1 0.36 1" calcMode="spline">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
          <circle class="pulse-ring" cx="${x2}" cy="${y3}" r="13" fill="none" stroke="${strokeColor}" stroke-width="2.5" />
        `;
      } else if (play.kind === 'sack') {
        playAnimLayer += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="#ef4444" stroke-width="4" stroke-dasharray="6 4" class="play-path-draw" />
          <circle class="pulse-ring" cx="${x2}" cy="${y1}" r="18" fill="none" stroke="#ef4444" stroke-width="3" />
          <circle cx="${x2}" cy="${y1}" r="8" fill="#ef4444" stroke="#fff" stroke-width="2" />
        `;
      } else if (play.kind === 'fg' || play.kind === 'punt') {
        const kickColor = play.result === 'fg_good' ? '#4ade80' : play.result === 'fg_miss' ? '#f87171' : '#cbd5e1';
        const ctrlY = 18;
        const dKick = `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${ctrlY} ${x2} ${y2}`;
        playAnimLayer += `
          <path id="${pathId}" d="${dKick}" fill="none" stroke="${kickColor}" stroke-width="3.5" stroke-dasharray="8 4" class="play-path-draw" />
          <g>
            <ellipse cx="0" cy="0" rx="8" ry="5" fill="#92400e" stroke="#fff" stroke-width="1.5" />
            <animateMotion dur="0.95s" fill="freeze" rotate="auto">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
        `;
      }

      // Yardage floating pill directly on field
      if (!compact && play.yards !== 0) {
        const midX = Math.max(125, Math.min(W - 125, (x1 + x2) / 2));
        const pillBg = play.result === 'touchdown' ? '#f59e0b' : isLoss ? '#dc2626' : '#0ea5e9';
        const pillTxt = play.result === 'touchdown' ? `TD +${play.yards} YDS` : `${play.yards > 0 ? '+' : ''}${play.yards} YDS`;
        playAnimLayer += `
          <g transform="translate(${midX}, ${H - 44})">
            <rect x="-46" y="-13" width="92" height="24" rx="12" fill="${pillBg}" stroke="rgba(255,255,255,0.45)" stroke-width="1" />
            <text x="0" y="3" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="11.5" font-weight="800">${pillTxt}</text>
          </g>
        `;
      }
    }

    // Drive trail along bottom sideline
    let driveTrail = '';
    if (game.drivePlays && game.drivePlays.length) {
      const startX = ydX(game.driveStart);
      const currX = ydX(game.ballOn);
      driveTrail += `
        <line x1="${startX}" y1="${H - 7}" x2="${currX}" y2="${H - 7}" stroke="${offTeam.color}" stroke-width="4" stroke-linecap="round" opacity="0.85" />
        <circle cx="${startX}" cy="${H - 7}" r="3.5" fill="#fff" />
        <circle cx="${currX}" cy="${H - 7}" r="4.5" fill="#facc15" stroke="#000" stroke-width="1" />
      `;
    }

    // Field Goal Posts in both endzones
    const goalPosts = `
      <line x1="12" y1="152" x2="12" y2="208" stroke="#facc15" stroke-width="3.5" stroke-linecap="round" />
      <line x1="${W - 12}" y1="152" x2="${W - 12}" y2="208" stroke="#facc15" stroke-width="3.5" stroke-linecap="round" />
    `;

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} live football field">
        <defs>
          <radialGradient id="fieldSpot-${uid}" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stop-color="rgba(255,255,255,0.08)" />
            <stop offset="100%" stop-color="rgba(0,0,0,0.34)" />
          </radialGradient>
          <linearGradient id="rzGrad-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="rgba(239,68,68,0.22)" />
            <stop offset="50%" stop-color="rgba(239,68,68,0.09)" />
            <stop offset="100%" stop-color="rgba(239,68,68,0.22)" />
          </linearGradient>
        </defs>

        <!-- Sidelines -->
        <rect x="0" y="0" width="${W}" height="${H}" fill="#0a1f14" />

        <!-- Turf -->
        ${turfBands}

        <!-- Away Endzone (Left) -->
        <rect x="0" y="0" width="${padX}" height="${H}" fill="${awayColor}" />
        <rect x="0" y="0" width="${padX}" height="${H}" fill="rgba(0,0,0,0.22)" />
        <text x="42" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 42 ${H / 2})" fill="rgba(255,255,255,0.88)" font-family="Barlow Condensed, sans-serif" font-size="34" font-weight="800" letter-spacing="8">${esc(game.away.name.toUpperCase())}</text>

        <!-- Home Endzone (Right) -->
        <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="${homeColor}" />
        <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="rgba(0,0,0,0.22)" />
        <text x="${W - 42}" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${W - 42} ${H / 2})" fill="rgba(255,255,255,0.88)" font-family="Barlow Condensed, sans-serif" font-size="34" font-weight="800" letter-spacing="8">${esc(game.home.name.toUpperCase())}</text>

        <!-- Stadium Lighting Overlay -->
        <rect x="0" y="0" width="${W}" height="${H}" fill="url(#fieldSpot-${uid})" pointer-events="none" />

        <!-- Red Zone Highlight -->
        ${redZoneOverlay}

        <!-- Field Borders & Markings -->
        <rect x="${padX}" y="14" width="${fieldW}" height="${H - 28}" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="2" />
        ${markings}
        ${goalPosts}

        <!-- 50-Yard Midfield Emblem -->
        <circle cx="${W / 2}" cy="${H / 2}" r="28" fill="rgba(11,15,23,0.45)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" />
        <text x="${W / 2}" y="${H / 2 + 5}" text-anchor="middle" fill="rgba(255,255,255,0.48)" font-family="Barlow Condensed, sans-serif" font-size="16" font-weight="800" letter-spacing="2">NFL</text>

        <!-- First Down Yellow Line & LOS (hidden during TD celebration for clean broadcast look) -->
        ${play && play.result === 'touchdown' ? '' : `
          ${showFd ? `
            <line x1="${fdX}" y1="14" x2="${fdX}" y2="${H - 14}" stroke="#facc15" stroke-width="3" opacity="0.92" />
            <rect x="${fdX - 16}" y="2" width="32" height="13" rx="3" fill="#facc15" />
            <text x="${fdX}" y="11.5" text-anchor="middle" fill="#0b0e14" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="800">1ST</text>
          ` : ''}

          <!-- Line of Scrimmage Blue Line -->
          <line x1="${losX}" y1="14" x2="${losX}" y2="${H - 14}" stroke="#38bdf8" stroke-width="3" />
          <rect x="${losX - 17}" y="2" width="34" height="13" rx="3" fill="#0284c7" />
          <text x="${losX}" y="11.5" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="800">LOS</text>

          <!-- Direction Arrow for Possessing Team -->
          <g transform="translate(${losX + (game.possession === 'away' ? 18 : -18)}, ${H / 2})">
            <polygon points="${game.possession === 'away' ? '-6,-7 8,0 -6,7' : '6,-7 -8,0 6,7'}" fill="${offTeam.color}" stroke="#fff" stroke-width="1.4" />
          </g>
        `}

        <!-- Live Play Animation Layer -->
        ${playAnimLayer}

        <!-- Drive Progress Bar -->
        ${driveTrail}
      </svg>
    `;
  }

  // ==================== 2. NBA LIVE HARDWOOD COURT ====================
  function renderBasketballCourt(game, play, uid) {
    const W = 960;
    const H = 360;
    const cx = (p) => 40 + (p / 100) * (W - 80);
    const cy = (p) => 22 + (p / 100) * (H - 44);

    // Recent shot chart markers
    let shotDots = '';
    (game.shots || []).forEach((s) => {
      const sx = cx(s.x);
      const sy = cy(s.y);
      const col = s.teamSide === 'away' ? game.away.color : game.home.color;
      if (s.made) {
        shotDots += `<circle cx="${sx}" cy="${sy}" r="5.5" fill="${col}" stroke="#4ade80" stroke-width="1.8" opacity="0.88" />`;
      } else {
        shotDots += `
          <g transform="translate(${sx}, ${sy})" opacity="0.7">
            <line x1="-4" y1="-4" x2="4" y2="4" stroke="#f87171" stroke-width="2" />
            <line x1="4" y1="-4" x2="-4" y2="4" stroke="#f87171" stroke-width="2" />
          </g>
        `;
      }
    });

    // Live animated play on court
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
          <circle cx="${ax}" cy="${ay}" r="5" fill="#94a3b8" stroke="#fff" stroke-width="1.5" />
          <line x1="${ax}" y1="${ay}" x2="${sx}" y2="${sy}" stroke="#cbd5e1" stroke-width="2.5" stroke-dasharray="6 5" class="play-path-draw" />
        `;
      }

      if (play.kind === 'steal') {
        playAnim += `
          <circle class="pulse-ring" cx="${sx}" cy="${sy}" r="18" fill="none" stroke="#f59e0b" stroke-width="3" />
          <circle cx="${sx}" cy="${sy}" r="8" fill="#f59e0b" stroke="#fff" stroke-width="2" />
        `;
      } else {
        const arcColor = play.result === 'made' ? (play.pts === 3 ? '#facc15' : '#4ade80') : '#f87171';
        const midX = (sx + rx) / 2;
        const ctrlY = Math.max(16, Math.min(sy, ry) - (play.pts === 3 ? 95 : 55));
        const dArc = `M ${sx} ${sy} Q ${midX} ${ctrlY} ${rx} ${ry}`;

        playAnim += `
          <circle cx="${sx}" cy="${sy}" r="7" fill="${teamCol}" stroke="#fff" stroke-width="2" />
          <path d="${dArc}" fill="none" stroke="${arcColor}" stroke-width="9" opacity="0.2" class="play-path-draw" />
          <path id="${pathId}" d="${dArc}" fill="none" stroke="${arcColor}" stroke-width="3.5" stroke-linecap="round" class="play-path-draw" />
          <g>
            <circle r="7.5" fill="#ea580c" stroke="#fed7aa" stroke-width="1.5" />
            <animateMotion dur="0.78s" fill="freeze" keySplines="0.2 0.8 0.2 1" calcMode="spline">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
        `;

        if (play.result === 'made') {
          playAnim += `
            <circle class="pulse-ring" cx="${rx}" cy="${ry}" r="18" fill="none" stroke="${arcColor}" stroke-width="3.5" />
            <circle cx="${rx}" cy="${ry}" r="9" fill="none" stroke="#fff" stroke-width="2" />
          `;
        } else {
          playAnim += `
            <g transform="translate(${rx}, ${ry})">
              <circle r="13" fill="rgba(239,68,68,0.22)" stroke="#f87171" stroke-width="2" />
              <line x1="-5" y1="-5" x2="5" y2="5" stroke="#fca5a5" stroke-width="2.5" />
              <line x1="5" y1="-5" x2="-5" y2="5" stroke="#fca5a5" stroke-width="2.5" />
            </g>
          `;
        }
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} live basketball court">
        <defs>
          <pattern id="wood-${uid}" width="40" height="16" patternUnits="userSpaceOnUse">
            <rect width="40" height="16" fill="#231c17" />
            <rect width="40" height="8" fill="#28201a" />
            <line x1="0" y1="8" x2="40" y2="8" stroke="rgba(255,210,160,0.04)" stroke-width="1" />
          </pattern>
        </defs>

        <!-- Court Apron -->
        <rect x="0" y="0" width="${W}" height="${H}" fill="#141822" />
        <!-- Hardwood Floor -->
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="4" fill="url(#wood-${uid})" stroke="rgba(255,255,255,0.42)" stroke-width="2" />

        <!-- Painted Keys -->
        <rect x="40" y="114" width="150" height="132" fill="${hexToRgba(game.home.color, 0.35)}" stroke="rgba(255,255,255,0.38)" stroke-width="1.5" />
        <rect x="${W - 190}" y="114" width="150" height="132" fill="${hexToRgba(game.away.color, 0.35)}" stroke="rgba(255,255,255,0.38)" stroke-width="1.5" />

        <!-- Free Throw Circles -->
        <circle cx="190" cy="180" r="46" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.5" />
        <circle cx="${W - 190}" cy="180" r="46" fill="none" stroke="rgba(255,255,255,0.32)" stroke-width="1.5" />

        <!-- 3-Point Arcs -->
        <path d="M 40 50 L 145 50 A 155 155 0 0 1 145 310 L 40 310" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="2" />
        <path d="M ${W - 40} 50 L ${W - 145} 50 A 155 155 0 0 0 ${W - 145} 310 L ${W - 40} 310" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="2" />

        <!-- Half-Court Line & Center Logo -->
        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="rgba(255,255,255,0.38)" stroke-width="2" />
        <circle cx="${W / 2}" cy="180" r="52" fill="${hexToRgba(game.home.color, 0.28)}" stroke="rgba(255,255,255,0.4)" stroke-width="2" />
        <text x="${W / 2}" y="186" text-anchor="middle" fill="rgba(255,255,255,0.72)" font-family="Barlow Condensed, sans-serif" font-size="24" font-weight="800" letter-spacing="3">${esc(game.home.abbr)}</text>

        <!-- Backboards & Rims -->
        <line x1="72" y1="158" x2="72" y2="202" stroke="#fff" stroke-width="3" />
        <circle cx="82" cy="180" r="7" fill="none" stroke="#f97316" stroke-width="2.5" />
        <line x1="${W - 72}" y1="158" x2="${W - 72}" y2="202" stroke="#fff" stroke-width="3" />
        <circle cx="${W - 82}" cy="180" r="7" fill="none" stroke="#f97316" stroke-width="2.5" />

        <!-- Shot Chart -->
        ${shotDots}

        <!-- Live Play Animation -->
        ${playAnim}
      </svg>
    `;
  }

  // ==================== 3. MLB LIVE DIAMOND + PITCH ZONE ====================
  function renderBaseballDiamond(game, play, uid) {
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

    // Map play.landX (0..100) and play.landY (0..100) onto diamond region
    const lx = 115 + ((play ? play.landX : 50) / 100) * 480;
    const ly = 54 + ((play ? play.landY : 40) / 100) * 255;
    const pathId = `mlb-hit-${uid}`;

    let hitAnim = '';
    if (play && play.kind !== 'walk' && play.kind !== 'strikeout') {
      const isHr = play.kind === 'hr';
      const color = isHr ? '#facc15' : play.result === 'hit' ? '#4ade80' : '#f87171';
      const ctrlY = Math.max(24, Math.min(homeY, ly) - (isHr ? 88 : 48));
      const dHit = `M ${fieldCx} ${homeY} Q ${(fieldCx + lx) / 2} ${ctrlY} ${lx} ${ly}`;
      hitAnim = `
        <path d="${dHit}" fill="none" stroke="${color}" stroke-width="9" opacity="0.22" class="play-path-draw" />
        <path id="${pathId}" d="${dHit}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" class="play-path-draw" />
        <g>
          <circle r="5.5" fill="#fff" stroke="#ef4444" stroke-width="1.5" />
          <animateMotion dur="0.88s" fill="freeze" keySplines="0.2 0.8 0.2 1" calcMode="spline">
            <mpath href="#${pathId}" xlink:href="#${pathId}" />
          </animateMotion>
        </g>
        <circle class="pulse-ring" cx="${lx}" cy="${ly}" r="${isHr ? 22 : 13}" fill="none" stroke="${color}" stroke-width="3" />
        ${isHr ? `<circle class="pulse-ring" cx="${lx}" cy="${ly}" r="11" fill="none" stroke="#fff" stroke-width="2" />` : ''}
      `;
    }

    // Strike Zone Pitchcast Panel on right (x: 710..936)
    const pitch = game.lastPitch || { x: 50, y: 50, speed: 96, type: '4-Seam', call: 'STRIKE' };
    const szX = 762;
    const szY = 74;
    const szW = 122;
    const szH = 148;
    const px = szX + (pitch.x / 100) * szW;
    const py = szY + (pitch.y / 100) * szH;
    const pColor = pitch.call.includes('BALL') ? '#38bdf8' : pitch.call.includes('HIT') || pitch.call.includes('PLAY') ? '#4ade80' : '#ef4444';

    // LEDs for Balls, Strikes, Outs
    const renderLeds = (count, max, color, xStart, yPos) => {
      let out = '';
      for (let i = 0; i < max; i++) {
        const active = i < count;
        out += `<circle cx="${xStart + i * 16}" cy="${yPos}" r="5" fill="${active ? color : 'rgba(255,255,255,0.12)'}" stroke="${active ? color : 'rgba(255,255,255,0.22)'}" stroke-width="1" />`;
      }
      return out;
    };

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} live baseball diamond">
        <rect x="0" y="0" width="${W}" height="${H}" fill="#0c1520" />

        <!-- Outfield Grass Fan (elliptical arc framed cleanly below top banner) -->
        <path d="M ${fieldCx} ${homeY + 10} L 108 164 A 268 104 0 0 1 602 164 Z" fill="#154728" stroke="#ca8a04" stroke-width="3" />
        <path d="M ${fieldCx} ${homeY + 10} L 136 180 A 236 92 0 0 1 574 180 Z" fill="#19522e" />

        <!-- Outfield Wall Distance Markers -->
        <text x="132" y="156" fill="rgba(255,255,255,0.52)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">330</text>
        <text x="${fieldCx}" y="92" text-anchor="middle" fill="rgba(255,255,255,0.52)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">405</text>
        <text x="556" y="156" fill="rgba(255,255,255,0.52)" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">330</text>

        <!-- Infield Dirt Diamond -->
        <path d="M ${fieldCx} ${homeY + 8} L ${bx1 + 24} ${by1} A 118 118 0 0 0 ${bx3 - 24} ${by3} Z" fill="#6b4b32" />
        <!-- Inner Infield Grass -->
        <polygon points="${fieldCx},${homeY - 12} ${bx1 - 12},${by1} ${bx2},${by2 + 12} ${bx3 + 12},${by3}" fill="#174c2b" />

        <!-- Foul Lines -->
        <line x1="${fieldCx}" y1="${homeY}" x2="112" y2="160" stroke="rgba(255,255,255,0.65)" stroke-width="2" />
        <line x1="${fieldCx}" y1="${homeY}" x2="598" y2="160" stroke="rgba(255,255,255,0.65)" stroke-width="2" />

        <!-- Base Paths -->
        <polygon points="${fieldCx},${homeY} ${bx1},${by1} ${bx2},${by2} ${bx3},${by3}" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="1.5" />

        <!-- Pitcher Mound -->
        <circle cx="${fieldCx}" cy="${homeY - baseDist}" r="11" fill="#825b3d" stroke="rgba(255,255,255,0.35)" stroke-width="1" />
        <rect x="${fieldCx - 5}" y="${homeY - baseDist - 1.5}" width="10" height="3" fill="#fff" />

        <!-- 1B, 2B, 3B Bases (Glow Gold when Runner On!) -->
        <g transform="translate(${bx1}, ${by1}) rotate(45)">
          <rect x="-8" y="-8" width="16" height="16" fill="${game.bases[0] ? '#facc15' : '#e2e8f0'}" stroke="${game.bases[0] ? '#fff' : '#334155'}" stroke-width="2" />
        </g>
        ${game.bases[0] ? `<circle class="pulse-ring" cx="${bx1}" cy="${by1}" r="14" fill="none" stroke="#facc15" stroke-width="2.5" />` : ''}

        <g transform="translate(${bx2}, ${by2}) rotate(45)">
          <rect x="-8" y="-8" width="16" height="16" fill="${game.bases[1] ? '#facc15' : '#e2e8f0'}" stroke="${game.bases[1] ? '#fff' : '#334155'}" stroke-width="2" />
        </g>
        ${game.bases[1] ? `<circle class="pulse-ring" cx="${bx2}" cy="${by2}" r="14" fill="none" stroke="#facc15" stroke-width="2.5" />` : ''}

        <g transform="translate(${bx3}, ${by3}) rotate(45)">
          <rect x="-8" y="-8" width="16" height="16" fill="${game.bases[2] ? '#facc15' : '#e2e8f0'}" stroke="${game.bases[2] ? '#fff' : '#334155'}" stroke-width="2" />
        </g>
        ${game.bases[2] ? `<circle class="pulse-ring" cx="${bx3}" cy="${by3}" r="14" fill="none" stroke="#facc15" stroke-width="2.5" />` : ''}

        <!-- Home Plate -->
        <polygon points="${fieldCx},${homeY + 7} ${fieldCx - 7},${homeY} ${fieldCx - 5},${homeY - 6} ${fieldCx + 5},${homeY - 6} ${fieldCx + 7},${homeY}" fill="#fff" />

        <!-- Batted Ball Animation -->
        ${hitAnim}

        <!-- RIGHT SIDE: LIVE PITCHCAST STRIKE ZONE -->
        <rect x="706" y="18" width="234" height="324" rx="10" fill="rgba(15,23,42,0.88)" stroke="rgba(255,255,255,0.12)" stroke-width="1.5" />
        <text x="823" y="42" text-anchor="middle" fill="#94a3b8" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="700" letter-spacing="2">PITCHCAST ZONE</text>
        <text x="823" y="60" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${pitch.speed} MPH • ${esc(pitch.type)}</text>

        <!-- 3x3 Strike Zone Box -->
        <rect x="${szX}" y="${szY}" width="${szW}" height="${szH}" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.45)" stroke-width="2" />
        <line x1="${szX + szW / 3}" y1="${szY}" x2="${szX + szW / 3}" y2="${szY + szH}" stroke="rgba(255,255,255,0.16)" />
        <line x1="${szX + (szW * 2) / 3}" y1="${szY}" x2="${szX + (szW * 2) / 3}" y2="${szY + szH}" stroke="rgba(255,255,255,0.16)" />
        <line x1="${szX}" y1="${szY + szH / 3}" x2="${szX + szW}" y2="${szY + szH / 3}" stroke="rgba(255,255,255,0.16)" />
        <line x1="${szX}" y1="${szY + (szH * 2) / 3}" x2="${szX + szW}" y2="${szY + (szH * 2) / 3}" stroke="rgba(255,255,255,0.16)" />

        <!-- Live Pitch Location -->
        <circle class="pulse-ring" cx="${px}" cy="${py}" r="14" fill="none" stroke="${pColor}" stroke-width="2.5" />
        <circle cx="${px}" cy="${py}" r="7" fill="${pColor}" stroke="#fff" stroke-width="2" />

        <!-- Count & Outs LEDs -->
        <text x="726" y="256" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">B</text>
        ${renderLeds(game.balls, 4, '#22c55e', 750, 252)}
        <text x="726" y="280" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">S</text>
        ${renderLeds(game.strikes, 3, '#facc15', 750, 276)}
        <text x="726" y="304" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">O</text>
        ${renderLeds(game.outs, 3, '#ef4444', 750, 300)}

        <rect x="838" y="256" width="84" height="32" rx="6" fill="${hexToRgba(pColor, 0.22)}" stroke="${pColor}" stroke-width="1" />
        <text x="880" y="276" text-anchor="middle" fill="#fff" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="800" letter-spacing="1">${esc(pitch.call)}</text>
      </svg>
    `;
  }

  // ==================== 4. NHL LIVE HOCKEY RINK ====================
  function renderHockeyRink(game, play, uid) {
    const W = 960;
    const H = 360;
    const rx = (p) => 40 + (p / 100) * (W - 80);
    const ry = (p) => 22 + (p / 100) * (H - 44);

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
          <circle cx="${px}" cy="${py}" r="5.5" fill="${teamCol}" stroke="#fff" stroke-width="1.5" />
          <line x1="${px}" y1="${py}" x2="${fx}" y2="${fy}" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6 5" class="play-path-draw" />
        `;
      }

      if (play.kind === 'hit') {
        playAnim += `
          <circle class="pulse-ring" cx="${fx}" cy="${fy}" r="20" fill="none" stroke="#f59e0b" stroke-width="3.5" />
          <circle cx="${fx}" cy="${fy}" r="8" fill="#f59e0b" stroke="#fff" stroke-width="2" />
        `;
      } else {
        const isGoal = play.kind === 'goal';
        const col = isGoal ? '#ef4444' : '#38bdf8';
        const dShot = `M ${fx} ${fy} L ${gx} ${gy}`;
        playAnim += `
          <circle cx="${fx}" cy="${fy}" r="6.5" fill="${teamCol}" stroke="#fff" stroke-width="2" />
          <path d="${dShot}" fill="none" stroke="${col}" stroke-width="9" opacity="0.22" class="play-path-draw" />
          <path id="${pathId}" d="${dShot}" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round" class="play-path-draw" />
          <g>
            <circle r="5.5" fill="#0f172a" stroke="#fff" stroke-width="1.6" />
            <animateMotion dur="0.58s" fill="freeze">
              <mpath href="#${pathId}" xlink:href="#${pathId}" />
            </animateMotion>
          </g>
        `;
        if (isGoal) {
          const lampX = play.goalX > 50 ? W - 24 : 24;
          playAnim += `
            <circle class="goal-lamp-flash" cx="${lampX}" cy="180" r="22" fill="rgba(239,68,68,0.65)" />
            <circle class="goal-lamp-flash" cx="${lampX}" cy="180" r="9" fill="#ef4444" stroke="#fff" stroke-width="2" />
            <circle class="pulse-ring" cx="${gx}" cy="${gy}" r="22" fill="none" stroke="#ef4444" stroke-width="3.5" />
          `;
        } else {
          playAnim += `
            <circle class="pulse-ring" cx="${gx}" cy="${gy}" r="15" fill="none" stroke="#38bdf8" stroke-width="3" />
          `;
        }
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} live hockey rink">
        <rect x="0" y="0" width="${W}" height="${H}" fill="#0c1524" />
        <!-- Ice Surface -->
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="72" fill="#d8ecfa" fill-opacity="0.13" stroke="rgba(255,255,255,0.5)" stroke-width="2.5" />

        <!-- Goal Lines -->
        <line x1="112" y1="38" x2="112" y2="${H - 38}" stroke="rgba(239,68,68,0.55)" stroke-width="2" />
        <line x1="${W - 112}" y1="38" x2="${W - 112}" y2="${H - 38}" stroke="rgba(239,68,68,0.55)" stroke-width="2" />

        <!-- Blue Zone Lines -->
        <line x1="330" y1="22" x2="330" y2="${H - 22}" stroke="rgba(56,189,248,0.65)" stroke-width="4" />
        <line x1="${W - 330}" y1="22" x2="${W - 330}" y2="${H - 22}" stroke="rgba(56,189,248,0.65)" stroke-width="4" />

        <!-- Red Center Line -->
        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="rgba(239,68,68,0.65)" stroke-width="4" stroke-dasharray="12 6" />
        <circle cx="${W / 2}" cy="180" r="46" fill="none" stroke="rgba(56,189,248,0.45)" stroke-width="2" />
        <circle cx="${W / 2}" cy="180" r="6" fill="#38bdf8" />

        <!-- 4 Zone Faceoff Circles -->
        <circle cx="204" cy="100" r="38" fill="none" stroke="rgba(239,68,68,0.38)" stroke-width="1.5" />
        <circle cx="204" cy="260" r="38" fill="none" stroke="rgba(239,68,68,0.38)" stroke-width="1.5" />
        <circle cx="${W - 204}" cy="100" r="38" fill="none" stroke="rgba(239,68,68,0.38)" stroke-width="1.5" />
        <circle cx="${W - 204}" cy="260" r="38" fill="none" stroke="rgba(239,68,68,0.38)" stroke-width="1.5" />

        <!-- Goal Creases & Nets -->
        <path d="M 112 152 A 28 28 0 0 1 112 208 Z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1.5" />
        <rect x="96" y="160" width="16" height="40" rx="4" fill="rgba(255,255,255,0.12)" stroke="#f87171" stroke-width="2" />

        <path d="M ${W - 112} 152 A 28 28 0 0 0 ${W - 112} 208 Z" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="1.5" />
        <rect x="${W - 112}" y="160" width="16" height="40" rx="4" fill="rgba(255,255,255,0.12)" stroke="#f87171" stroke-width="2" />

        <!-- Live Puck Animation -->
        ${playAnim}
      </svg>
    `;
  }

  // Unified entry point for rendering any sport's live animated arena
  FC.renderArenaVisualizer = function (game, opts) {
    const options = opts || {};
    const play = options.overridePlay || game.lastPlay;
    const uid = (game.id + '-' + (play ? play.id : '0') + '-' + (options.nonce || 0)).replace(/[^a-zA-Z0-9_-]/g, '');

    let svgHtml = '';
    if (game.sport === 'NFL') svgHtml = renderFootballField(game, play, uid, !!options.compact);
    else if (game.sport === 'NBA') svgHtml = renderBasketballCourt(game, play, uid);
    else if (game.sport === 'MLB') svgHtml = renderBaseballDiamond(game, play, uid);
    else svgHtml = renderHockeyRink(game, play, uid);

    // Callout banner & Floating FPTS badge
    let overlays = '';
    if (play) {
      const bannerClass = play.isScore
        ? 'type-score'
        : play.result === 'interception' || play.result === 'sack' || play.result === 'turnover'
          ? 'type-turnover'
          : play.isBigPlay
            ? 'type-big'
            : '';

      overlays += `
        <div class="play-callout-banner ${bannerClass}" key="${uid}">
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
        <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="4 4" />
        <polyline fill="none" stroke="${lineCol}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${pts}" />
        <circle cx="${W}" cy="${lastY.toFixed(1)}" r="4" fill="${lineCol}" stroke="#fff" stroke-width="1.5" />
      </svg>
    `;
  };

  // Player Fantasy Points Trend Sparkline
  FC.renderPlayerSparkline = function (player, color) {
    const hist = player.fptsHistory || [player.stats.fpts];
    const W = 420;
    const H = 74;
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
      <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:74px; display:block;">
        <polygon points="${areaPts}" fill="${hexToRgba(color || '#38bdf8', 0.18)}" />
        <polyline fill="none" stroke="${color || '#38bdf8'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${color || '#38bdf8'}" stroke="#fff" stroke-width="1.6" />
      </svg>
    `;
  };
})(window.FantasyCast);
