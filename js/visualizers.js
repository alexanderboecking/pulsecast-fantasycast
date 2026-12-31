/* ==========================================================================
   PULSECAST — Permanent Analytic & Subtle SVG Visualizers
   Regulation 50x47ft Basketball Half-Court | Football Lateral & YAC Field Maps
   Split-Color Broadcast Win Probability Chart | Theme-Reactive Palettes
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

  // Theme-reactive permanent Analytic palette (switches immediately with UI theme!)
  function getPalette(theme) {
    if (theme === 'editorial') {
      return {
        light: true,
        bg: '#f1f5f9', turfA: '#edf4f0', turfB: '#e5efe9', line: 'rgba(15,23,42,0.28)', lineSub: 'rgba(15,23,42,0.11)',
        text: 'rgba(15,23,42,0.52)', accent: '#0284c7', gain: '#15803d', loss: '#dc2626', warn: '#d97706',
        endzoneAlpha: 0.2, ezText: '#0f172a', courtBg: '#faf7f0', courtLine: 'rgba(15,23,42,0.38)',
        iceBg: '#eff6ff', grassA: '#e7f2ea', grassB: '#dcebe0', dirt: '#e9dfd4', cardBg: '#ffffff', ink: '#0f172a',
      };
    }
    if (theme === 'twilight') {
      return {
        light: false,
        bg: '#1c2635', turfA: '#1d322c', turfB: '#213831', line: 'rgba(226,232,240,0.3)', lineSub: 'rgba(226,232,240,0.11)',
        text: 'rgba(226,232,240,0.48)', accent: '#22d3ee', gain: '#34d399', loss: '#fb7185', warn: '#fbbf24',
        endzoneAlpha: 0.42, ezText: 'rgba(241,245,249,0.85)', courtBg: '#272420', courtLine: 'rgba(226,232,240,0.38)',
        iceBg: '#213347', grassA: '#1f392c', grassB: '#234031', dirt: '#4e4135', cardBg: '#1c2635', ink: '#f1f5f9',
      };
    }
    // 'broadcast' (Dark Analytic)
    return {
      light: false,
      bg: '#0e151d', turfA: '#13241e', turfB: '#162a23', line: 'rgba(255,255,255,0.26)', lineSub: 'rgba(255,255,255,0.1)',
      text: 'rgba(255,255,255,0.38)', accent: '#38bdf8', gain: '#22c55e', loss: '#ef4444', warn: '#f59e0b',
      endzoneAlpha: 0.46, ezText: 'rgba(255,255,255,0.84)', courtBg: '#1f1c18', courtLine: 'rgba(255,255,255,0.34)',
      iceBg: '#172638', grassA: '#152e20', grassB: '#183525', dirt: '#48392d', cardBg: '#101723', ink: '#f3f6fb',
    };
  }

  // ==================== 1. FOOTBALL FIELD (NFL + NCAAF) ====================
  function renderFootballField(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const padX = 80;
    const fieldW = 800;
    const fieldTop = 14;
    const fieldH = H - 28;
    const ydX = (y) => padX + Math.max(0, Math.min(100, y)) * (fieldW / 100);
    // Exact full-width 0..100% lateral mapping across the 160ft field (14..346)
    const pctY = (p) => fieldTop + (Math.max(2, Math.min(98, p)) / 100) * fieldH;

    const pal = getPalette(opts.theme);
    const isCollege = game.sport === 'NCAAF';
    const hashBounds = FC.getHashBounds(game.sport);
    const hashTopY = pctY(hashBounds.left);
    const hashBotY = pctY(hashBounds.right);
    const awayColor = game.away.color;
    const homeColor = game.home.color;
    const offTeam = game[game.possession];
    const playTeam = play ? game[play.teamSide] : offTeam;
    const inRedZone = FC.isNflRedZone(game);

    let turfBands = '';
    for (let y = 0; y < 100; y += 5) {
      const fill = (y / 5) % 2 === 0 ? pal.turfA : pal.turfB;
      turfBands += `<rect x="${ydX(y)}" y="0" width="${fieldW / 20}" height="${H}" fill="${fill}" />`;
    }

    let markings = '';
    for (let y = 0; y <= 100; y += 5) {
      const x = ydX(y);
      const isMajor = y % 10 === 0;
      markings += `<line x1="${x}" y1="14" x2="${x}" y2="${H - 14}" stroke="${isMajor ? pal.line : pal.lineSub}" stroke-width="${isMajor ? 1.4 : 1}" />`;
    }
    // Exact regulation hash marks (NFL 44.2% / 55.8%, NCAA 37.5% / 62.5%)
    for (let y = 1; y < 100; y++) {
      if (y % 5 === 0) continue;
      const x = ydX(y);
      markings += `<line x1="${x}" y1="${(hashTopY - 2.5).toFixed(1)}" x2="${x}" y2="${(hashTopY + 2.5).toFixed(1)}" stroke="${pal.line}" stroke-width="1.1" opacity="0.72" />`;
      markings += `<line x1="${x}" y1="${(hashBotY - 2.5).toFixed(1)}" x2="${x}" y2="${(hashBotY + 2.5).toFixed(1)}" stroke="${pal.line}" stroke-width="1.1" opacity="0.72" />`;
    }
    [10, 20, 30, 40, 50, 40, 30, 20, 10].forEach((n, idx) => {
      const x = ydX((idx + 1) * 10);
      markings += `
        <text x="${x}" y="44" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="20" font-weight="700" letter-spacing="2">${n}</text>
        <text x="${x}" y="${H - 26}" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="20" font-weight="700" letter-spacing="2">${n}</text>
      `;
    });

    let redZoneOverlay = '';
    if (inRedZone) {
      const rzX = game.possession === 'away' ? ydX(80) : ydX(0);
      redZoneOverlay = `
        <rect x="${rzX}" y="14" width="${fieldW * 0.2}" height="${H - 28}" fill="rgba(220,38,38,0.08)" />
        <text x="${rzX + fieldW * 0.1}" y="70" text-anchor="middle" fill="${pal.loss}" opacity="0.55" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="800" letter-spacing="3">RED ZONE</text>
      `;
    }

    const losX = ydX(game.ballOn);
    const fdX = ydX(game.firstDownLine);
    const showFd = game.firstDownLine > 0 && game.firstDownLine < 100;

    let playAnimLayer = '';
    if (play) {
      const x1 = ydX(play.fromYard);
      const xCatch = ydX(play.catchYard != null ? play.catchYard : play.toYard);
      const x2 = ydX(play.toYard);
      const y1 = pctY(FC.clampToHashes(play.qbY != null ? play.qbY : 50, game.sport));
      const y2 = pctY(play.targetY || 50);
      const y3 = pctY(play.yacY || play.targetY || 50);
      const isLoss = play.yards < 0 || play.result === 'sack' || play.result === 'interception';
      const strokeColor = play.result === 'touchdown' ? pal.warn : isLoss ? pal.loss : play.result === 'incomplete' ? '#94a3b8' : pal.accent;

      // Subtle split Air vs YAC yardage zone shading
      if (play.kind === 'pass' && play.result !== 'incomplete' && play.result !== 'interception') {
        if (Math.abs(xCatch - x1) > 2) {
          playAnimLayer += `<rect class="play-zone-expand" x="${Math.min(x1, xCatch)}" y="14" width="${Math.abs(xCatch - x1)}" height="${H - 28}" fill="${hexToRgba(pal.accent, 0.09)}" />`;
        }
        if (Math.abs(x2 - xCatch) > 2) {
          const yacFill = play.result === 'touchdown' ? hexToRgba(pal.warn, 0.16) : hexToRgba(pal.gain, 0.14);
          playAnimLayer += `<rect class="play-zone-expand" x="${Math.min(xCatch, x2)}" y="14" width="${Math.abs(x2 - xCatch)}" height="${H - 28}" fill="${yacFill}" />`;
        }
      } else if ((play.kind === 'rush' || play.kind === 'sack') && Math.abs(x2 - x1) > 2) {
        const rectX = Math.min(x1, x2);
        const rectW = Math.abs(x2 - x1);
        const zoneColor = play.result === 'touchdown' ? hexToRgba(pal.warn, 0.15) : isLoss ? hexToRgba(pal.loss, 0.14) : hexToRgba(playTeam.color, 0.15);
        playAnimLayer += `<rect class="play-zone-expand" x="${rectX}" y="14" width="${rectW}" height="${H - 28}" fill="${zoneColor}" />`;
      }

      if (play.kind === 'pass' || play.kind === 'interception') {
        const hasYac = play.result !== 'incomplete' && play.result !== 'interception' && Math.abs(x2 - xCatch) > 4;
        const yacCol = play.result === 'touchdown' ? pal.warn : pal.gain;
        const yacMarker = play.result === 'touchdown' ? `url(#arr-warn-${uid})` : `url(#arr-gain-${uid})`;

        // Top-Down Next Gen Stats: flat straight dashed air-pass line (no rainbow arc!)
        playAnimLayer += `
          <circle cx="${x1}" cy="${y1}" r="4" fill="${playTeam.color}" stroke="#fff" stroke-width="1.4" />
          <line x1="${x1}" y1="${y1}" x2="${xCatch}" y2="${y2}" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 4" class="play-path-draw" />
        `;

        if (play.result === 'incomplete') {
          playAnimLayer += `
            <g transform="translate(${xCatch}, ${y2})">
              <line x1="-5" y1="-5" x2="5" y2="5" stroke="${pal.loss}" stroke-width="2.4" stroke-linecap="round" />
              <line x1="5" y1="-5" x2="-5" y2="5" stroke="${pal.loss}" stroke-width="2.4" stroke-linecap="round" />
            </g>
          `;
        } else if (play.result === 'interception') {
          const retX = ydX(play.retYard || play.toYard);
          const retCtrlX = (xCatch + retX) / 2;
          const retCtrlY = (y2 + y3) / 2 + (y3 >= y2 ? 14 : -14);
          playAnimLayer += `
            <circle cx="${xCatch}" cy="${y2}" r="5.5" fill="${pal.turfA}" stroke="${pal.loss}" stroke-width="2.4" />
            <path d="M ${xCatch} ${y2} Q ${retCtrlX} ${retCtrlY} ${retX} ${y3}" fill="none" stroke="${pal.loss}" stroke-width="2.6" stroke-linecap="round" marker-end="url(#arr-loss-${uid})" class="play-path-draw" />
          `;
        } else {
          // Smooth curved YAC arrow flowing cleanly out of the open Catch Ring (○)
          if (hasYac) {
            const cpx = xCatch + (x2 - xCatch) * 0.45;
            const cpy = y2 + (y3 - y2) * 0.85 + (y3 === y2 ? (y2 > H / 2 ? -10 : 10) : 0);
            playAnimLayer += `
              <path d="M ${xCatch} ${y2} Q ${cpx} ${cpy} ${x2} ${y3}" fill="none" stroke="${yacCol}" stroke-width="3" stroke-linecap="round" marker-end="${yacMarker}" class="play-path-draw" />
            `;
          }
          // Crisp open Catch Ring (○) on top so path transitions seamlessly
          playAnimLayer += `<circle cx="${xCatch}" cy="${y2}" r="5.5" fill="${pal.turfA}" stroke="${strokeColor}" stroke-width="2.4" />`;
          if (!hasYac && play.result === 'touchdown') {
            playAnimLayer += `<circle cx="${xCatch}" cy="${y2}" r="2.5" fill="${pal.warn}" />`;
          }
        }
      } else if (play.kind === 'rush') {
        const c1x = x1 + (x2 - x1) * 0.35;
        const c2x = x1 + (x2 - x1) * 0.72;
        const dRush = `M ${x1} ${y1} C ${c1x} ${y2}, ${c2x} ${y2}, ${x2} ${y3}`;
        const rushMarker = play.result === 'touchdown' ? `url(#arr-warn-${uid})` : isLoss ? `url(#arr-loss-${uid})` : `url(#arr-accent-${uid})`;
        playAnimLayer += `
          <circle cx="${x1}" cy="${y1}" r="4.5" fill="${playTeam.color}" stroke="#fff" stroke-width="1.4" />
          <path d="${dRush}" fill="none" stroke="${strokeColor}" stroke-width="2.8" stroke-linecap="round" marker-end="${rushMarker}" class="play-path-draw" />
        `;
      } else if (play.kind === 'sack') {
        playAnimLayer += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y1}" stroke="${pal.loss}" stroke-width="2.8" stroke-dasharray="5 4" class="play-path-draw" />
          <g transform="translate(${x2}, ${y1})">
            <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5" stroke="${pal.loss}" stroke-width="2.5" />
            <line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5" stroke="${pal.loss}" stroke-width="2.5" />
          </g>
        `;
      } else if (play.kind === 'fg' || play.kind === 'punt') {
        const kickColor = play.result === 'fg_good' ? pal.gain : play.result === 'fg_miss' ? pal.loss : '#94a3b8';
        playAnimLayer += `<path d="M ${x1} ${y1} Q ${(x1 + x2) / 2} 22 ${x2} ${y2}" fill="none" stroke="${kickColor}" stroke-width="2.4" stroke-dasharray="6 4" class="play-path-draw" />`;
      }

      if (!opts.compact && play.yards !== 0) {
        const midX = Math.max(130, Math.min(W - 130, (x1 + x2) / 2));
        const pillBg = play.result === 'touchdown' ? pal.warn : isLoss ? pal.loss : pal.accent;
        const yacNote = play.airYds && play.yacYds ? ` (${play.airYds}A/${play.yacYds}Y)` : '';
        const pillTxt = `${play.yards > 0 ? '+' : ''}${play.yards} YDS${yacNote}`;
        const pillW = Math.max(88, pillTxt.length * 7.1 + 18);
        playAnimLayer += `
          <g transform="translate(${midX}, ${H - 42})">
            <rect x="${-pillW / 2}" y="-11" width="${pillW}" height="21" rx="4" fill="${pillBg}" />
            <text x="0" y="3" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700">${esc(pillTxt)}</text>
          </g>
        `;
      }
    }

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
      <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} field">
        <defs>
          <marker id="arr-gain-${uid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.gain}" />
          </marker>
          <marker id="arr-warn-${uid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.warn}" />
          </marker>
          <marker id="arr-accent-${uid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.accent}" />
          </marker>
          <marker id="arr-loss-${uid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.loss}" />
          </marker>
        </defs>
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        ${turfBands}
        <rect x="0" y="0" width="${padX}" height="${H}" fill="${hexToRgba(awayColor, pal.endzoneAlpha)}" />
        <text x="42" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(-90 42 ${H / 2})" fill="${pal.ezText}" font-family="Barlow Condensed, sans-serif" font-size="28" font-weight="800" letter-spacing="7">${esc(game.away.name.toUpperCase())}</text>
        <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="${hexToRgba(homeColor, pal.endzoneAlpha)}" />
        <text x="${W - 42}" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${W - 42} ${H / 2})" fill="${pal.ezText}" font-family="Barlow Condensed, sans-serif" font-size="28" font-weight="800" letter-spacing="7">${esc(game.home.name.toUpperCase())}</text>

        ${redZoneOverlay}
        <rect x="${padX}" y="14" width="${fieldW}" height="${H - 28}" fill="none" stroke="${pal.line}" stroke-width="1.6" />
        ${markings}

        <circle cx="${W / 2}" cy="${H / 2}" r="24" fill="none" stroke="${pal.line}" stroke-width="1.4" />
        <text x="${W / 2}" y="${H / 2 + 5}" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="800" letter-spacing="2">${isCollege ? 'CFB' : 'NFL'}</text>

        ${play && play.result === 'touchdown' ? '' : `
          ${showFd ? `
            <line x1="${fdX}" y1="14" x2="${fdX}" y2="${H - 14}" stroke="${pal.warn}" stroke-width="2.2" />
            <rect x="${fdX - 15}" y="2" width="30" height="12" rx="2" fill="${pal.warn}" />
            <text x="${fdX}" y="11" text-anchor="middle" fill="#0f172a" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">1ST</text>
          ` : ''}
          <line x1="${losX}" y1="14" x2="${losX}" y2="${H - 14}" stroke="${pal.accent}" stroke-width="2.2" />
          <rect x="${losX - 16}" y="2" width="32" height="12" rx="2" fill="${pal.accent}" />
          <text x="${losX}" y="11" text-anchor="middle" fill="#fff" font-family="JetBrains Mono, monospace" font-size="8" font-weight="800">LOS</text>
          <!-- Exact Current Ball-Snap Spot Between Hashes -->
          <ellipse cx="${losX}" cy="${pctY(FC.clampToHashes(game.ballY != null ? game.ballY : 50, game.sport)).toFixed(1)}" rx="6" ry="3.6" fill="#92400e" stroke="#fef3c7" stroke-width="1.4" />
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
    const pal = getPalette(opts.theme);

    let shotDots = '';
    (game.shots || []).forEach((s) => {
      const sx = cx(s.x);
      const sy = cy(s.y);
      if (s.made) {
        shotDots += `<circle cx="${sx}" cy="${sy}" r="5" fill="${hexToRgba(pal.gain, 0.22)}" stroke="${pal.gain}" stroke-width="2" />`;
      } else {
        shotDots += `
          <g transform="translate(${sx}, ${sy})" opacity="0.82">
            <line x1="-4" y1="-4" x2="4" y2="4" stroke="${pal.loss}" stroke-width="2" />
            <line x1="4" y1="-4" x2="-4" y2="4" stroke="${pal.loss}" stroke-width="2" />
          </g>
        `;
      }
    });

    let playAnim = '';
    if (play && play.kind !== 'event' && play.fromX != null && play.fromY != null) {
      const sx = cx(play.fromX);
      const sy = cy(play.fromY);
      const attackingRight = play.rimX != null ? play.rimX > 50 : play.teamSide === 'away';
      const rx = attackingRight ? W - 82 : 82;
      const ry = 180;
      const teamCol = game[play.teamSide].color;

      if (play.kind === 'steal') {
        playAnim += `<circle cx="${sx}" cy="${sy}" r="6.5" fill="${pal.warn}" stroke="#fff" stroke-width="1.6" />`;
      } else {
        const arcColor = play.result === 'made' ? (play.pts === 3 ? pal.accent : pal.gain) : pal.loss;
        const midX = (sx + rx) / 2;
        const ctrlY = Math.max(20, Math.min(sy, ry) - 34);
        const dArc = `M ${sx} ${sy} Q ${midX} ${ctrlY} ${rx} ${ry}`;

        playAnim += `
          <circle cx="${sx}" cy="${sy}" r="5.5" fill="${teamCol}" stroke="#fff" stroke-width="1.6" />
          <path d="${dArc}" fill="none" stroke="${arcColor}" stroke-width="2.2" stroke-linecap="round" class="play-path-draw" />
        `;
        if (play.result === 'made') {
          playAnim += `<circle cx="${rx}" cy="${ry}" r="7.5" fill="none" stroke="${arcColor}" stroke-width="2.2" />`;
        } else {
          playAnim += `
            <g transform="translate(${rx}, ${ry})">
              <line x1="-4.5" y1="-4.5" x2="4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2.2" />
              <line x1="4.5" y1="-4.5" x2="-4.5" y2="4.5" stroke="${pal.loss}" stroke-width="2.2" />
            </g>
          `;
        }
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} basketball court">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="3" fill="${pal.courtBg}" stroke="${pal.courtLine}" stroke-width="1.8" />
        <rect x="40" y="129" width="166" height="102" fill="${hexToRgba(game.home.color, 0.22)}" stroke="${pal.courtLine}" stroke-width="1.4" />
        <rect x="${W - 206}" y="129" width="166" height="102" fill="${hexToRgba(game.away.color, 0.22)}" stroke="${pal.courtLine}" stroke-width="1.4" />
        <circle cx="206" cy="180" r="38" fill="none" stroke="${pal.courtLine}" stroke-width="1.3" />
        <circle cx="${W - 206}" cy="180" r="38" fill="none" stroke="${pal.courtLine}" stroke-width="1.3" />

        <!-- Regulation scaled 3-Point Arcs (approx 23.75ft from rim at 91%/9%) -->
        <path d="M 40 42 L 154 42 A 150 150 0 0 1 154 318 L 40 318" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />
        <path d="M ${W - 40} 42 L ${W - 154} 42 A 150 150 0 0 0 ${W - 154} 318 L ${W - 40} 318" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />

        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="${pal.courtLine}" stroke-width="1.8" />
        <circle cx="${W / 2}" cy="180" r="46" fill="${hexToRgba(game.home.color, 0.14)}" stroke="${pal.courtLine}" stroke-width="1.5" />
        <text x="${W / 2}" y="186" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="22" font-weight="800" letter-spacing="3">${esc(game.sport === 'NCAAM' ? 'NCAA' : game.home.abbr)}</text>

        <line x1="72" y1="158" x2="72" y2="202" stroke="${pal.courtLine}" stroke-width="2.4" />
        <circle cx="82" cy="180" r="6" fill="none" stroke="#ea580c" stroke-width="2" />
        <line x1="${W - 72}" y1="158" x2="${W - 72}" y2="202" stroke="${pal.courtLine}" stroke-width="2.4" />
        <circle cx="${W - 82}" cy="180" r="6" fill="none" stroke="#ea580c" stroke-width="2" />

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
    const pal = getPalette(opts.theme);

    const lx = 115 + ((play ? play.landX : 50) / 100) * 480;
    const ly = 54 + ((play ? play.landY : 40) / 100) * 255;

    let hitAnim = '';
    if (play && play.kind !== 'walk' && play.kind !== 'strikeout') {
      const isHr = play.kind === 'hr';
      const color = isHr ? pal.warn : play.result === 'hit' ? pal.gain : pal.loss;
      const ctrlY = Math.max(24, Math.min(homeY, ly) - (isHr ? 82 : 42));
      const dHit = `M ${fieldCx} ${homeY} Q ${(fieldCx + lx) / 2} ${ctrlY} ${lx} ${ly}`;
      hitAnim = `
        <path d="${dHit}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" class="play-path-draw" />
        <circle cx="${lx}" cy="${ly}" r="${isHr ? 7.5 : 5}" fill="${color}" stroke="#fff" stroke-width="1.5" />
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
        out += `<circle cx="${xStart + i * 16}" cy="${yPos}" r="4.5" fill="${i < count ? color : 'rgba(148,163,184,0.22)'}" />`;
      }
      return out;
    };

    return `
      <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} baseball diamond">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <path d="M ${fieldCx} ${homeY + 10} L 108 164 A 268 104 0 0 1 602 164 Z" fill="${pal.grassA}" stroke="${pal.warn}" stroke-width="2" />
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
        <g transform="translate(${bx1}, ${by1}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[0] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.5" /></g>
        <g transform="translate(${bx2}, ${by2}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[1] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.5" /></g>
        <g transform="translate(${bx3}, ${by3}) rotate(45)"><rect x="-7" y="-7" width="14" height="14" fill="${game.bases[2] ? pal.warn : '#e2e8f0'}" stroke="#334155" stroke-width="1.5" /></g>
        <polygon points="${fieldCx},${homeY + 6} ${fieldCx - 6},${homeY} ${fieldCx - 4},${homeY - 5} ${fieldCx + 4},${homeY - 5} ${fieldCx + 6},${homeY}" fill="#94a3b8" />
        ${hitAnim}

        <rect x="706" y="18" width="234" height="324" rx="5" fill="${pal.cardBg}" stroke="${pal.line}" stroke-width="1.2" />
        <text x="823" y="42" text-anchor="middle" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="14" font-weight="700" letter-spacing="2">PITCH ZONE</text>
        <text x="823" y="60" text-anchor="middle" fill="${pal.ink}" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700">${pitch.speed} MPH • ${esc(pitch.type)}</text>
        <rect x="${szX}" y="${szY}" width="${szW}" height="${szH}" fill="none" stroke="${pal.line}" stroke-width="1.8" />
        <line x1="${szX + szW / 3}" y1="${szY}" x2="${szX + szW / 3}" y2="${szY + szH}" stroke="${pal.lineSub}" />
        <line x1="${szX + (szW * 2) / 3}" y1="${szY}" x2="${szX + (szW * 2) / 3}" y2="${szY + szH}" stroke="${pal.lineSub}" />
        <line x1="${szX}" y1="${szY + szH / 3}" x2="${szX + szW}" y2="${szY + szH / 3}" stroke="${pal.lineSub}" />
        <line x1="${szX}" y1="${szY + (szH * 2) / 3}" x2="${szX + szW}" y2="${szY + (szH * 2) / 3}" stroke="${pal.lineSub}" />
        <circle cx="${px}" cy="${py}" r="6.5" fill="${pColor}" stroke="#fff" stroke-width="1.6" />
        <text x="726" y="256" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">B</text>
        ${renderLeds(game.balls, 4, pal.gain, 750, 252)}
        <text x="726" y="280" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">S</text>
        ${renderLeds(game.strikes, 3, pal.warn, 750, 276)}
        <text x="726" y="304" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700">O</text>
        ${renderLeds(game.outs, 3, pal.loss, 750, 300)}
        <rect x="838" y="256" width="84" height="30" rx="4" fill="${hexToRgba(pColor, 0.16)}" stroke="${pColor}" stroke-width="1" />
        <text x="880" y="275" text-anchor="middle" fill="${pal.ink}" font-family="Barlow Condensed, sans-serif" font-size="13" font-weight="800" letter-spacing="1">${esc(pitch.call)}</text>
      </svg>
    `;
  }

  // ==================== 4. NHL HOCKEY RINK ====================
  function renderHockeyRink(game, play, uid, opts) {
    const W = 960;
    const H = 360;
    const rx = (p) => 40 + (p / 100) * (W - 80);
    const ry = (p) => 22 + (p / 100) * (H - 44);
    const pal = getPalette(opts.theme);

    let playAnim = '';
    if (play) {
      const fx = rx(play.fromX || 50);
      const fy = ry(play.fromY || 50);
      const gx = rx(play.goalX || 91);
      const gy = ry(play.goalY || 50);
      const teamCol = game[play.teamSide].color;

      if (play.passX != null && play.passY != null) {
        const px = rx(play.passX);
        const py = ry(play.passY);
        playAnim += `
          <circle cx="${px}" cy="${py}" r="4.5" fill="${teamCol}" stroke="#fff" stroke-width="1.4" />
          <line x1="${px}" y1="${py}" x2="${fx}" y2="${fy}" stroke="${pal.accent}" stroke-width="1.8" stroke-dasharray="5 4" class="play-path-draw" />
        `;
      }
      if (play.kind === 'hit') {
        playAnim += `<circle cx="${fx}" cy="${fy}" r="6.5" fill="${pal.warn}" stroke="#fff" stroke-width="1.6" />`;
      } else {
        const isGoal = play.kind === 'goal';
        const col = isGoal ? pal.loss : pal.accent;
        playAnim += `
          <circle cx="${fx}" cy="${fy}" r="5.5" fill="${teamCol}" stroke="#fff" stroke-width="1.5" />
          <path d="M ${fx} ${fy} L ${gx} ${gy}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" class="play-path-draw" />
          <circle cx="${gx}" cy="${gy}" r="${isGoal ? 7.5 : 5}" fill="${col}" stroke="#fff" stroke-width="1.5" />
        `;
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(game.away.abbr)} at ${esc(game.home.abbr)} hockey rink">
        <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.bg}" />
        <rect x="40" y="22" width="${W - 80}" height="${H - 44}" rx="72" fill="${pal.iceBg}" stroke="${pal.line}" stroke-width="2" />
        <line x1="112" y1="38" x2="112" y2="${H - 38}" stroke="${hexToRgba(pal.loss, 0.5)}" stroke-width="1.8" />
        <line x1="${W - 112}" y1="38" x2="${W - 112}" y2="${H - 38}" stroke="${hexToRgba(pal.loss, 0.5)}" stroke-width="1.8" />
        <line x1="330" y1="22" x2="330" y2="${H - 22}" stroke="${hexToRgba(pal.accent, 0.6)}" stroke-width="3.2" />
        <line x1="${W - 330}" y1="22" x2="${W - 330}" y2="${H - 22}" stroke="${hexToRgba(pal.accent, 0.6)}" stroke-width="3.2" />
        <line x1="${W / 2}" y1="22" x2="${W / 2}" y2="${H - 22}" stroke="${hexToRgba(pal.loss, 0.6)}" stroke-width="3.2" stroke-dasharray="10 6" />
        <circle cx="${W / 2}" cy="180" r="44" fill="none" stroke="${hexToRgba(pal.accent, 0.4)}" stroke-width="1.5" />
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
    const isIdleFinalOrPre = game.isLiveApi && game.status !== 'LIVE' && !options.isExplicitReplay;
    const play = isIdleFinalOrPre ? null : (options.overridePlay || game.lastPlay);
    const uid = (game.id + '-' + (play ? play.id : 'idle') + '-' + (options.nonce || 0) + '-' + (options.theme || 'b')).replace(/[^a-zA-Z0-9_-]/g, '');
    const base = FC.getBaseSport(game.sport);

    let svgHtml = '';
    if (base === 'football') svgHtml = renderFootballField(game, play, uid, options);
    else if (base === 'basketball') svgHtml = renderBasketballCourt(game, play, uid, options);
    else if (base === 'baseball') svgHtml = renderBaseballDiamond(game, play, uid, options);
    else svgHtml = renderHockeyRink(game, play, uid, options);

    let overlay = '';
    if (play) {
      overlay = `<div class="play-callout-banner type-analytic"><span>${esc(play.teamAbbr)}</span><span>•</span><span>${esc(play.headline)}</span></div>`;
    } else if (isIdleFinalOrPre && !options.compact) {
      const msg = game.status === 'FINAL' ? 'FINAL • SELECT A PLAY OR PLAYER ABOVE' : `UPCOMING • ${game.espnClockText || 'SCHEDULED'}`;
      overlay = `<div class="play-callout-banner type-analytic"><span>${esc(msg)}</span></div>`;
    }

    return `
      <div class="arena-svg-container" data-anim-key="${uid}">
        ${overlay}
        ${svgHtml}
      </div>
    `;
  };

  // ==================== 5. PER-PLAYER ADVANCED VISUAL ANALYTICS ====================
  FC.renderPlayerAnalyticsChart = function (player, opts) {
    const options = opts || {};
    const theme = options.theme || 'broadcast';
    const filter = options.filter || 'all';
    const selectedId = options.selectedEventId || null;
    const base = FC.getBaseSport(player.sport);
    const events = player.visualEvents || [];
    const pal = getPalette(theme);

    // ---- A. FOOTBALL (NFL / NCAAF): TARGET / DROP / CATCH / YAC / TACKLE FIELD MAP ----
    if (base === 'football') {
      const W = 820;
      const H = 310;
      const padX = 54;
      const fw = W - padX * 2;
      const fieldTop = 16;
      const fieldH = H - 32;
      const ydX = (y) => padX + Math.max(0, Math.min(100, y)) * (fw / 100);
      const pctY = (p) => fieldTop + (Math.max(2, Math.min(98, p)) / 100) * fieldH;
      const hBounds = FC.getHashBounds(player.sport);
      const hTopY = pctY(hBounds.left);
      const hBotY = pctY(hBounds.right);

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
          grid += `<text x="${x}" y="${H - 4}" text-anchor="middle" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">${y <= 50 ? y : 100 - y}</text>`;
        }
      }
      // Regulation NFL / NCAA hash lines across the route map
      for (let y = 2; y < 100; y += 2) {
        if (y % 10 === 0) continue;
        const x = ydX(y);
        grid += `<line x1="${x}" y1="${(hTopY - 2).toFixed(1)}" x2="${x}" y2="${(hTopY + 2).toFixed(1)}" stroke="${pal.line}" stroke-width="1" opacity="0.55" />`;
        grid += `<line x1="${x}" y1="${(hBotY - 2).toFixed(1)}" x2="${x}" y2="${(hBotY + 2).toFixed(1)}" stroke="${pal.line}" stroke-width="1" opacity="0.55" />`;
      }
      // Subtle lateral zone guide lines aligned to the hashes (Left / Between Hashes / Right)
      grid += `
        <line x1="${padX}" y1="${hTopY.toFixed(1)}" x2="${W - padX}" y2="${hTopY.toFixed(1)}" stroke="${pal.lineSub}" stroke-dasharray="3 5" />
        <line x1="${padX}" y1="${hBotY.toFixed(1)}" x2="${W - padX}" y2="${hBotY.toFixed(1)}" stroke="${pal.lineSub}" stroke-dasharray="3 5" />
        <text x="${padX + 6}" y="${pctY(17).toFixed(1)}" fill="${pal.text}" opacity="0.55" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">LEFT</text>
        <text x="${padX + 6}" y="${pctY(51).toFixed(1)}" fill="${pal.text}" opacity="0.55" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">MID</text>
        <text x="${padX + 6}" y="${pctY(85).toFixed(1)}" fill="${pal.text}" opacity="0.55" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">RIGHT</text>
      `;

      const mUid = ('pvis-' + player.id).replace(/[^a-zA-Z0-9_-]/g, '');
      let vectors = '';
      filtered.forEach((ev) => {
        const isSel = selectedId && selectedId === ev.id;
        const dim = selectedId && !isSel ? 0.22 : 1;
        const xLos = ydX(ev.losYard);
        const xCatch = ydX(ev.catchYard);
        const xEnd = ydX(ev.endYard);
        const yCatch = pctY(ev.catchY);
        const yEnd = pctY(ev.endY);
        // Accurate LOS snap position between the regulation hashes!
        const yLos = pctY(FC.clampToHashes(ev.losY != null ? ev.losY : 50, player.sport));

        if (ev.outcome === 'drop' || ev.outcome === 'incomplete') {
          const col = ev.outcome === 'drop' ? pal.loss : '#94a3b8';
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <line x1="${xLos}" y1="${yLos}" x2="${xCatch}" y2="${yCatch}" stroke="${col}" stroke-width="${isSel ? 2.2 : 1.4}" stroke-dasharray="4 4" opacity="0.65" />
              <line x1="${xCatch - 5}" y1="${yCatch - 5}" x2="${xCatch + 5}" y2="${yCatch + 5}" stroke="${col}" stroke-width="${isSel ? 3 : 2.3}" stroke-linecap="round" />
              <line x1="${xCatch + 5}" y1="${yCatch - 5}" x2="${xCatch - 5}" y2="${yCatch + 5}" stroke="${col}" stroke-width="${isSel ? 3 : 2.3}" stroke-linecap="round" />
            </g>
          `;
        } else if (ev.outcome === 'rush') {
          const cpx = xLos + (xEnd - xLos) * 0.45;
          const cpy = yEnd;
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <circle cx="${xLos}" cy="${yLos}" r="3" fill="${pal.accent}" />
              <path d="M ${xLos} ${yLos} Q ${cpx} ${cpy} ${xEnd} ${yEnd}" fill="none" stroke="${pal.accent}" stroke-width="${isSel ? 3.2 : 2.3}" stroke-linecap="round" marker-end="url(#parr-acc-${mUid})" />
            </g>
          `;
        } else {
          const isTd = ev.outcome === 'td';
          const airCol = pal.accent;
          const yacCol = isTd ? pal.warn : pal.gain;
          const hasYac = Math.abs(xEnd - xCatch) > 3 || Math.abs(yEnd - yCatch) > 3;
          const cpx = xCatch + (xEnd - xCatch) * 0.45;
          const cpy = yCatch + (yEnd - yCatch) * 0.85 + (yEnd === yCatch ? (yCatch > H / 2 ? -8 : 8) : 0);
          vectors += `
            <g class="vis-ev-node" data-select-vis-event="${esc(ev.id)}" opacity="${dim}" style="cursor:pointer;">
              <circle cx="${xLos}" cy="${yLos}" r="2.8" fill="${airCol}" opacity="0.65" />
              <line x1="${xLos}" y1="${yLos}" x2="${xCatch}" y2="${yCatch}" stroke="${airCol}" stroke-width="${isSel ? 2.2 : 1.5}" stroke-dasharray="5 4" />
              ${hasYac ? `<path d="M ${xCatch} ${yCatch} Q ${cpx} ${cpy} ${xEnd} ${yEnd}" fill="none" stroke="${yacCol}" stroke-width="${isSel ? 3.6 : 2.6}" stroke-linecap="round" marker-end="url(#${isTd ? 'parr-warn' : 'parr-gain'}-${mUid})" />` : ''}
              <circle cx="${xCatch}" cy="${yCatch}" r="${isSel ? 6 : 4.8}" fill="${pal.turfA}" stroke="${airCol}" stroke-width="2.2" />
              ${isTd && !hasYac ? `<circle cx="${xCatch}" cy="${yCatch}" r="2.4" fill="${pal.warn}" />` : ''}
            </g>
          `;
        }
      });

      const catches = events.filter((e) => e.outcome === 'catch' || e.outcome === 'td');
      const drops = events.filter((e) => e.outcome === 'drop');
      const totAir = catches.reduce((s, e) => s + (e.airYds || 0), 0);
      const totYac = catches.reduce((s, e) => s + (e.yacYds || 0), 0);
      const totEpa = events.reduce((s, e) => s + (typeof e.epa === 'number' ? e.epa : 0), 0);
      const srPct = events.length ? Math.round((events.filter((e) => e.success).length / events.length) * 100) : 0;
      const activeEv = filtered.find((e) => e.id === selectedId) || filtered[0];

      // Compute Directional Splits (LEFT / MIDDLE / RIGHT) & Depth Splits (SHORT / INT / DEEP)
      const calcZoneSplit = (arr) => {
        const comp = arr.filter((e) => e.outcome === 'catch' || e.outcome === 'td' || e.outcome === 'rush');
        const yds = arr.reduce((s, e) => s + (e.totalYds || 0), 0);
        const epa = arr.reduce((s, e) => s + (typeof e.epa === 'number' ? e.epa : 0), 0);
        return { n: arr.length, comp: comp.length, yds: Math.round(yds), epa };
      };
      const leftSplit = calcZoneSplit(events.filter((e) => e.catchY < 35 || (e.lateral || '').includes('left')));
      const midSplit = calcZoneSplit(events.filter((e) => (e.catchY >= 35 && e.catchY <= 65) || (e.lateral || '').includes('middle')));
      const rightSplit = calcZoneSplit(events.filter((e) => e.catchY > 65 || (e.lateral || '').includes('right')));

      const passEvs = events.filter((e) => e.kind === 'target');
      const shortSplit = calcZoneSplit(passEvs.filter((e) => (e.airYds || 0) < 10));
      const intSplit = calcZoneSplit(passEvs.filter((e) => (e.airYds || 0) >= 10 && (e.airYds || 0) < 20));
      const deepSplit = calcZoneSplit(passEvs.filter((e) => (e.airYds || 0) >= 20));

      const fmtEpa = (v) => `<span style="color:${v > 0 ? pal.gain : v < 0 ? pal.loss : pal.text}; font-weight:700;">${v > 0 ? '+' : ''}${v.toFixed(1)} EPA</span>`;

      if (!events.length) {
        return `
          <div class="player-vis-shell">
            <div class="empty-state" style="border:1px solid var(--border-subtle); border-radius:6px; background:var(--bg-surface-2);">
              No tracked targets, catches, or carries recorded in live play-by-play for <strong>${esc(player.name)}</strong> yet.
            </div>
          </div>
        `;
      }

      const srcNote = events.some((e) => e.sourceType === 'espn-text')
        ? 'Live play-by-play yardlines, EPA & directional lanes'
        : 'Route, Air, YAC & EPA tracking';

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
              <span>${fmtEpa(totEpa)}</span>
              <span>SR <strong>${srPct}%</strong></span>
              <span>AIR <strong>${totAir}</strong></span>
              <span>YAC <strong>${totYac}</strong></span>
              <span>DRP <strong style="color:${pal.loss}">${drops.length}</strong></span>
            </div>
          </div>

          <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" style="border-radius:6px; border:1px solid var(--border-subtle);">
            <defs>
              <marker id="parr-gain-${mUid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.gain}" />
              </marker>
              <marker id="parr-warn-${mUid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.warn}" />
              </marker>
              <marker id="parr-acc-${mUid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="${pal.accent}" />
              </marker>
            </defs>
            <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.turfA}" />
            <rect x="0" y="0" width="${padX}" height="${H}" fill="${pal.light ? '#e2e8f0' : 'rgba(255,255,255,0.04)'}" />
            <rect x="${W - padX}" y="0" width="${padX}" height="${H}" fill="${hexToRgba(pal.warn, 0.16)}" />
            <text x="${W - 27}" y="${H / 2}" text-anchor="middle" dominant-baseline="middle" transform="rotate(90 ${W - 27} ${H / 2})" fill="${pal.text}" font-family="Barlow Condensed, sans-serif" font-size="16" font-weight="800" letter-spacing="4">END ZONE →</text>
            <rect x="${padX}" y="16" width="${fw}" height="${H - 32}" fill="none" stroke="${pal.line}" stroke-width="1.4" />
            ${grid}
            ${vectors}
          </svg>

          <!-- ADVANCED DIRECTIONAL & DEPTH EPA SPLITS -->
          <div class="fb-splits-grid">
            <div class="fb-split-box">
              <div class="fb-split-title">LEFT LANE</div>
              <div class="fb-split-main tabular">${leftSplit.comp}/${leftSplit.n} • ${leftSplit.yds} yds</div>
              <div class="fb-split-sub tabular">${fmtEpa(leftSplit.epa)}</div>
            </div>
            <div class="fb-split-box">
              <div class="fb-split-title">MIDDLE</div>
              <div class="fb-split-main tabular">${midSplit.comp}/${midSplit.n} • ${midSplit.yds} yds</div>
              <div class="fb-split-sub tabular">${fmtEpa(midSplit.epa)}</div>
            </div>
            <div class="fb-split-box">
              <div class="fb-split-title">RIGHT LANE</div>
              <div class="fb-split-main tabular">${rightSplit.comp}/${rightSplit.n} • ${rightSplit.yds} yds</div>
              <div class="fb-split-sub tabular">${fmtEpa(rightSplit.epa)}</div>
            </div>
            ${passEvs.length ? `
              <div class="fb-split-box">
                <div class="fb-split-title">SHORT (&lt;10 AIR)</div>
                <div class="fb-split-main tabular">${shortSplit.comp}/${shortSplit.n} • ${shortSplit.yds} yds</div>
                <div class="fb-split-sub tabular">${fmtEpa(shortSplit.epa)}</div>
              </div>
              <div class="fb-split-box">
                <div class="fb-split-title">INT (10–19)</div>
                <div class="fb-split-main tabular">${intSplit.comp}/${intSplit.n} • ${intSplit.yds} yds</div>
                <div class="fb-split-sub tabular">${fmtEpa(intSplit.epa)}</div>
              </div>
              <div class="fb-split-box">
                <div class="fb-split-title">DEEP (20+ AIR)</div>
                <div class="fb-split-main tabular">${deepSplit.comp}/${deepSplit.n} • ${deepSplit.yds} yds</div>
                <div class="fb-split-sub tabular">${fmtEpa(deepSplit.epa)}</div>
              </div>
            ` : ''}
          </div>

          <div class="vis-legend">
            <span><i class="leg-o" style="border-color:${pal.accent}"></i>Catch Spot (○)</span>
            <span><i class="leg-line" style="background:${pal.gain}"></i>YAC Arrow (▸)</span>
            <span><i class="leg-line" style="background:${pal.warn}"></i>TD (▸)</span>
            <span><i class="leg-x" style="color:${pal.loss}">✕</i>Drop / Inc</span>
            <span style="margin-left:auto; opacity:0.75;">${esc(srcNote)}</span>
          </div>

          ${activeEv ? `
            <div class="vis-detail-card">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:3px; flex-wrap:wrap;">
                <strong style="font-size:12px;">${esc(activeEv.route || 'Play')}${activeEv.down ? ` • ${activeEv.down}${['st','nd','rd','th'][Math.min(3, activeEv.down - 1)]} &amp; ${activeEv.distance || 10}` : ''}${activeEv.formation ? ` • ${esc(activeEv.formation)}` : ''} • ${esc(activeEv.clock || '')}</strong>
                <span class="tabular" style="font-family:var(--font-mono); font-size:11px; color:var(--accent-brand);">
                  AIR ${activeEv.airYds || 0} • YAC ${activeEv.yacYds || 0} • ${typeof activeEv.epa === 'number' ? ((activeEv.epa > 0 ? '+' : '') + activeEv.epa.toFixed(2) + ' EPA') : ''} ${typeof activeEv.wpa === 'number' ? ('• ' + (activeEv.wpa > 0 ? '+' : '') + activeEv.wpa.toFixed(1) + '% WPA') : ''}
                </span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary);">${esc(activeEv.desc)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    // ---- B. BASKETBALL (NBA / NCAAM): TRUE UNMODIFIED COURT COORDS & ZERO MEASUREMENT LABELS ----
    if (base === 'basketball') {
      const W = 540;
      const H = 430;
      const isCollege = player.sport === 'NCAAM';
      // 10px = 1ft; Baseline y=20, Rim=(270, 72.5). NBA 3PT R=237.5 (corners x=50/490 to y=162); NCAA Men's 3PT R=221.5 (corners x=53/487 to y=117).
      const ftX = (xFt) => 20 + Math.max(0.6, Math.min(49.4, xFt)) * 10;
      const ftY = (yFt) => 20 + Math.max(0.8, Math.min(39.8, yFt)) * 10;
      const threeArcPath = isCollege
        ? 'M 53 20 L 53 117 A 221.5 221.5 0 0 0 487 117 L 487 20'
        : 'M 50 20 L 50 162 A 237.5 237.5 0 0 0 490 162 L 490 20';

      if (!events.length) {
        return `
          <div class="player-vis-shell">
            <div class="empty-state" style="border:1px solid var(--border-subtle); border-radius:6px; background:var(--bg-surface-2);">
              No tracked field-goal attempts with court coordinates for <strong>${esc(player.name)}</strong> (${esc(player.teamAbbr)}) in this game.
            </div>
          </div>
        `;
      }

      const filtered = events.filter((ev) => {
        if (filter === 'makes') return ev.made;
        if (filter === 'misses') return !ev.made;
        if (filter === '3pt') return ev.pts === 3;
        return true;
      });

      const makes = events.filter((e) => e.made);
      const threes = events.filter((e) => e.pts === 3);
      const threeMakes = threes.filter((e) => e.made);
      const pct = (m, a) => (a ? Math.round((m / a) * 100) + '%' : '—');
      const efg = events.length ? Math.round(((makes.length + 0.5 * threeMakes.length) / events.length) * 100) + '%' : '—';

      let markers = '';
      filtered.forEach((ev) => {
        // Use exact unmodified coordinates for real live ESPN shots!
        const xVal = ev.sourceType === 'espn-coord' ? ev.xFt : FC.normalizeCourtShotFeet(ev.xFt != null ? ev.xFt : 25, ev.yFt != null ? ev.yFt : 15, ev.pts || 2).xFt;
        const yVal = ev.sourceType === 'espn-coord' ? ev.yFt : FC.normalizeCourtShotFeet(ev.xFt != null ? ev.xFt : 25, ev.yFt != null ? ev.yFt : 15, ev.pts || 2).yFt;
        const x = ftX(xVal);
        const y = ftY(yVal);
        const isSel = selectedId && selectedId === ev.id;
        const dim = selectedId && !isSel ? 0.24 : 1;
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
      const realCount = events.filter((e) => e.sourceType === 'espn-coord').length;
      const srcNote = realCount > 0 ? `Verified live court coords (${realCount} shots)` : 'Demo shot locations';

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
              <span>eFG% <strong>${efg}</strong></span>
            </div>
          </div>

          <svg xmlns="http://www.w3.org/2000/svg" class="arena-svg" viewBox="0 0 ${W} ${H}" style="max-height:360px; border-radius:6px; border:1px solid var(--border-subtle);">
            <rect x="0" y="0" width="${W}" height="${H}" fill="${pal.courtBg}" />
            <rect x="20" y="20" width="500" height="390" fill="none" stroke="${pal.courtLine}" stroke-width="1.8" />
            <rect x="190" y="20" width="160" height="190" fill="${hexToRgba(pal.accent, 0.06)}" stroke="${pal.courtLine}" stroke-width="1.5" />
            <path d="M 210 210 A 60 60 0 0 0 330 210" fill="none" stroke="${pal.courtLine}" stroke-width="1.4" />
            <path d="M 210 210 A 60 60 0 0 1 330 210" fill="none" stroke="${pal.courtLine}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.6" />
            <path d="M 230 72.5 A 40 40 0 0 0 310 72.5" fill="none" stroke="${pal.courtLine}" stroke-width="1.4" />
            <line x1="240" y1="60" x2="300" y2="60" stroke="${pal.courtLine}" stroke-width="2.5" />
            <circle cx="270" cy="72.5" r="7.5" fill="none" stroke="#ea580c" stroke-width="2.2" />
            <path d="${threeArcPath}" fill="none" stroke="${pal.courtLine}" stroke-width="2" />
            ${markers}
          </svg>

          <div class="vis-legend">
            <span><i class="leg-o" style="border-color:${pal.gain}"></i>2PT Make (O)</span>
            <span><i class="leg-o" style="border-color:${pal.accent}"></i>3PT Make (⊙)</span>
            <span><i class="leg-x" style="color:${pal.loss}">✕</i>Missed Shot (X)</span>
            <span style="margin-left:auto; opacity:0.75;">${esc(srcNote)}</span>
          </div>

          ${activeEv ? `
            <div class="vis-detail-card">
              <strong style="font-size:12px;">${esc(activeEv.zone || 'Shot')}${activeEv.distFt != null ? ` (${activeEv.distFt} ft)` : ''} • ${esc(activeEv.clock || '')}</strong>
              <span style="font-size:12px; color:var(--text-secondary); margin-left:8px;">${esc(activeEv.desc)}</span>
            </div>
          ` : ''}
        </div>
      `;
    }

    // ---- C. BASEBALL & HOCKEY INDIVIDUAL CHARTS ----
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

  // ==================== 6. REBUILT BROADCAST WIN PROBABILITY CHART ====================
  // Split-color shaded area chart (Home color above 50%, Away color below 50%) with axes & live pill
  FC.renderWinProbChart = function (game, theme) {
    const pal = getPalette(theme);
    const raw = game.winProbHistory && game.winProbHistory.length ? game.winProbHistory : [50, game.winProbHome || 50];
    const hist = raw.length === 1 ? [50, raw[0]] : raw;

    const W = 360;
    const H = 128;
    const left = 34;
    const right = W - 10;
    const top = 12;
    const bot = H - 20;
    const midY = (top + bot) / 2;
    const plotW = right - left;
    const plotH = bot - top;

    const coords = hist.map((val, i) => {
      const clamped = Math.max(2, Math.min(98, val));
      const x = left + (i / (hist.length - 1)) * plotW;
      const y = bot - (clamped / 100) * plotH;
      return { x, y, val: clamped };
    });

    // Smooth cubic path through points
    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const curr = coords[i];
      const cpx = ((prev.x + curr.x) / 2).toFixed(1);
      lineD += ` C ${cpx} ${prev.y.toFixed(1)}, ${cpx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
    }
    const last = coords[coords.length - 1];
    const areaD = `${lineD} L ${last.x.toFixed(1)} ${midY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${midY.toFixed(1)} Z`;

    const homeCol = game.home.color;
    const awayCol = game.away.color;
    const homeFav = game.winProbHome >= 50;
    const activeCol = homeFav ? homeCol : awayCol;
    const uid = ('wp-' + game.id).replace(/[^a-zA-Z0-9_-]/g, '');
    const awayProb = 100 - game.winProbHome;

    return `
      <div class="wp-meter-bar">
        <div class="wp-meter-seg" style="width:${awayProb}%; background:${awayCol};"></div>
        <div class="wp-meter-seg" style="width:${game.winProbHome}%; background:${homeCol};"></div>
      </div>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%; height:128px; display:block;">
        <defs>
          <clipPath id="${uid}-top"><rect x="${left}" y="${top}" width="${plotW}" height="${midY - top}" /></clipPath>
          <clipPath id="${uid}-bot"><rect x="${left}" y="${midY}" width="${plotW}" height="${bot - midY}" /></clipPath>
        </defs>

        <!-- Gridlines (100%, 75%, 50%, 25%, 0%) -->
        <line x1="${left}" y1="${top}" x2="${right}" y2="${top}" stroke="${pal.lineSub}" />
        <line x1="${left}" y1="${top + plotH * 0.25}" x2="${right}" y2="${top + plotH * 0.25}" stroke="${pal.lineSub}" stroke-dasharray="2 4" />
        <line x1="${left}" y1="${midY}" x2="${right}" y2="${midY}" stroke="${pal.line}" stroke-width="1.2" stroke-dasharray="4 3" />
        <line x1="${left}" y1="${top + plotH * 0.75}" x2="${right}" y2="${top + plotH * 0.75}" stroke="${pal.lineSub}" stroke-dasharray="2 4" />
        <line x1="${left}" y1="${bot}" x2="${right}" y2="${bot}" stroke="${pal.lineSub}" />

        <!-- Y-Axis Labels -->
        <text x="${left - 5}" y="${top + 4}" text-anchor="end" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">${esc(game.home.abbr)}</text>
        <text x="${left - 5}" y="${midY + 3}" text-anchor="end" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">50%</text>
        <text x="${left - 5}" y="${bot}" text-anchor="end" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">${esc(game.away.abbr)}</text>

        <!-- Split Shaded Areas (Home above 50%, Away below 50%) -->
        <path d="${areaD}" fill="${hexToRgba(homeCol, 0.28)}" clip-path="url(#${uid}-top)" />
        <path d="${areaD}" fill="${hexToRgba(awayCol, 0.28)}" clip-path="url(#${uid}-bot)" />

        <!-- Split Colored Curve Stroke -->
        <path d="${lineD}" fill="none" stroke="${homeCol}" stroke-width="2.4" stroke-linecap="round" clip-path="url(#${uid}-top)" />
        <path d="${lineD}" fill="none" stroke="${awayCol}" stroke-width="2.4" stroke-linecap="round" clip-path="url(#${uid}-bot)" />

        <!-- Live Endpoint Dot -->
        <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4.5" fill="${activeCol}" stroke="#fff" stroke-width="1.8" />

        <!-- X-Axis Time Labels -->
        <text x="${left}" y="${H - 4}" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5">START</text>
        <text x="${left + plotW / 2}" y="${H - 4}" text-anchor="middle" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5">MID</text>
        <text x="${right}" y="${H - 4}" text-anchor="end" fill="${pal.text}" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700">NOW</text>
      </svg>
    `;
  };
})(window.FantasyCast);
