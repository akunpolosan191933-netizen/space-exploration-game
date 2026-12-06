import { CONFIG } from './config.js';
import { distance } from './map.js';
import { inRange, isSiteScanned } from './scan.js';

let starfield = null;
let nebulae = null;

function generateStarfield() {
  if (starfield) return starfield;
  
  const stars = [];
  const rng = seedRandom(0xDEADBEEF);
  
  for (let i = 0; i < 400; i++) {
    stars.push({
      x: rng() * CONFIG.canvas.width,
      y: rng() * CONFIG.canvas.height,
      size: 0.5 + rng() * 1.5,
      brightness: 0.3 + rng() * 0.7,
      twinkleSpeed: 0.5 + rng() * 2,
      twinklePhase: rng() * Math.PI * 2,
    });
  }
  
  starfield = stars;
  return stars;
}

function generateNebulae() {
  if (nebulae) return nebulae;
  
  const clouds = [];
  const rng = seedRandom(0xCAFEBABE);
  
  for (let i = 0; i < 6; i++) {
    clouds.push({
      x: rng() * CONFIG.canvas.width,
      y: rng() * CONFIG.canvas.height,
      radius: 150 + rng() * 200,
      color: CONFIG.colors.nebula[Math.floor(rng() * CONFIG.colors.nebula.length)],
      opacity: 0.03 + rng() * 0.05,
      driftX: (rng() - 0.5) * 0.02,
      driftY: (rng() - 0.5) * 0.02,
    });
  }
  
  nebulae = clouds;
  return clouds;
}

function seedRandom(seed) {
  let state = seed >>> 0;
  return function() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state >>> 0) / 0x100000000;
  };
}

function drawStarfield(ctx, time) {
  const stars = generateStarfield();
  ctx.fillStyle = CONFIG.colors.space;
  ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  
  for (const star of stars) {
    const brightness = star.brightness * (0.7 + 0.3 * Math.sin(time * star.twinkleSpeed + star.twinklePhase));
    const alpha = Math.max(0.1, Math.min(1, brightness));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = CONFIG.colors.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, time) {
  const clouds = generateNebulae();
  
  for (const cloud of clouds) {
    cloud.x += cloud.driftX * time * 0.1;
    cloud.y += cloud.driftY * time * 0.1;
    
    const gradient = ctx.createRadialGradient(
      cloud.x, cloud.y, 0,
      cloud.x, cloud.y, cloud.radius
    );
    gradient.addColorStop(0, cloud.color.replace(')', `, ${cloud.opacity * 3})`).replace('rgb', 'rgba'));
    gradient.addColorStop(1, cloud.color.replace(')', ', 0)').replace('rgb', 'rgba'));
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, site, isSelected, isScanned, scanProgress) {
  const { x, y, radius, color, hasRing, ringColor } = site;
  
  if (hasRing) {
    ctx.strokeStyle = ringColor || CONFIG.colors.planetRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.6, radius * 0.4, Math.PI / 6, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.strokeStyle = ringColor || CONFIG.colors.planetRing;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.4, radius * 0.35, -Math.PI / 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  
  const gradient = ctx.createRadialGradient(
    x - radius * 0.3, y - radius * 0.3, 0,
    x, y, radius
  );
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.3, color);
  gradient.addColorStop(1, '#1a1a2e');
  
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  
  if (isSelected) {
    ctx.strokeStyle = CONFIG.colors.selectedSite;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(x, y, radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  if (isScanned) {
    ctx.fillStyle = 'rgba(34, 197, 94, 0.3)';
    ctx.beginPath();
    ctx.arc(x, y, radius + 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('✓', x, y + 3);
  }
  
  if (scanProgress > 0 && scanProgress < 1) {
    ctx.strokeStyle = `rgba(0, 255, 255, ${0.8 * (1 - scanProgress)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + 10 + scanProgress * 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBeacon(ctx, site, isSelected, scanProgress) {
  const { x, y, radius, color, hasRing, ringColor } = site;
  const pulse = 1 + 0.2 * Math.sin(Date.now() / 300);
  
  if (hasRing) {
    ctx.strokeStyle = ringColor || CONFIG.colors.beaconGlow;
    ctx.lineWidth = 2 * pulse;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.2 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius * pulse);
  gradient.addColorStop(0, '#fffef0');
  gradient.addColorStop(0.4, color);
  gradient.addColorStop(1, '#3d2a00');
  
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.strokeStyle = CONFIG.colors.beaconGlow;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.3 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  
  if (isSelected) {
    ctx.strokeStyle = CONFIG.colors.selectedSite;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.arc(x, y, radius + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  if (scanProgress > 0 && scanProgress < 1) {
    ctx.strokeStyle = `rgba(0, 255, 255, ${0.8 * (1 - scanProgress)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius + 15 + scanProgress * 40, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShip(ctx, ship, thrusting) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  
  if (thrusting) {
    const flareLength = 15 + Math.random() * 10;
    const gradient = ctx.createLinearGradient(0, 0, -flareLength, 0);
    gradient.addColorStop(0, CONFIG.colors.flareGlow);
    gradient.addColorStop(0.5, CONFIG.colors.shipFlare);
    gradient.addColorStop(1, 'rgba(255, 107, 53, 0)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-flareLength, 0);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = 'rgba(255, 170, 0, 0.3)';
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-flareLength - 5, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
  }
  
  ctx.fillStyle = CONFIG.colors.ship;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.fill();
  
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 8);
  ctx.closePath();
  ctx.stroke();
  
  ctx.fillStyle = '#4da6ff';
  ctx.beginPath();
  ctx.arc(2, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.restore();
}

function drawRouteLine(ctx, ship, targetSite) {
  if (!targetSite) return;
  
  const dist = distance(ship.x, ship.y, targetSite.x, targetSite.y);
  const cost = Math.ceil(dist / CONFIG.ship.fuelCostDivisor);
  
  ctx.strokeStyle = CONFIG.colors.routeLine;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(targetSite.x, targetSite.y);
  ctx.stroke();
  ctx.setLineDash([]);
  
  const midX = (ship.x + targetSite.x) / 2;
  const midY = (ship.y + targetSite.y) / 2;
  
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = '11px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(`${cost} fuel • ${Math.round(dist)}u`, midX, midY - 10);
}

function drawHUD(ctx, state) {
  const { ship, selectedSite, scannedCount, totalSites, timeElapsed, lowFuelWarning, discoveryBanner, gameOver, win } = state;
  
  const panelX = 10;
  const panelY = 10;
  const panelW = 260;
  const panelH = 200;
  
  ctx.fillStyle = CONFIG.colors.logBg;
  ctx.strokeStyle = CONFIG.colors.uiBorder;
  ctx.lineWidth = 1;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeRect(panelX, panelY, panelW, panelH);
  
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText('SALVAGE SHIP', panelX + 12, panelY + 24);
  
  const fuelPct = ship.fuel / ship.maxFuel;
  let fuelColor = CONFIG.colors.fuelHigh;
  if (fuelPct < 0.15) fuelColor = CONFIG.colors.fuelCritical;
  else if (fuelPct < 0.35) fuelColor = CONFIG.colors.fuelLow;
  else if (fuelPct < 0.6) fuelColor = CONFIG.colors.fuelMid;
  
  ctx.fillStyle = CONFIG.colors.uiTextDim;
  ctx.font = '12px system-ui';
  ctx.fillText('FUEL', panelX + 12, panelY + 44);
  
  const barX = panelX + 12;
  const barY = panelY + 50;
  const barW = panelW - 24;
  const barH = 16;
  
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(barX, barY, barW, barH);
  
  ctx.fillStyle = fuelColor;
  ctx.fillRect(barX, barY, barW * fuelPct, barH);
  
  ctx.strokeStyle = CONFIG.colors.uiBorder;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);
  
  ctx.fillStyle = fuelPct < 0.2 ? CONFIG.colors.fuelCritical : CONFIG.colors.uiText;
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'right';
  ctx.fillText(`${ship.fuel}/${ship.maxFuel}`, barX + barW - 4, barY + 12);
  
  ctx.textAlign = 'left';
  ctx.fillStyle = CONFIG.colors.uiTextDim;
  ctx.font = '11px system-ui';
  ctx.fillText(`Efficiency: ${(ship.fuelEfficiency * 100).toFixed(0)}%`, panelX + 12, panelY + 78);
  
  const resY = panelY + 96;
  ctx.fillStyle = CONFIG.colors.resourceFuel;
  ctx.fillText(`⛽ Fuel: ${ship.resources.fuel}`, panelX + 12, resY);
  ctx.fillStyle = CONFIG.colors.resourceParts;
  ctx.fillText(`⚙ Parts: ${ship.resources.parts}`, panelX + 12, resY + 18);
  ctx.fillStyle = CONFIG.colors.resourceData;
  ctx.fillText(`📊 Data: ${ship.resources.data}`, panelX + 12, resY + 36);
  
  ctx.fillStyle = CONFIG.colors.uiTextDim;
  ctx.font = '11px system-ui';
  ctx.fillText(`Scanned: ${scannedCount}/${totalSites}`, panelX + 12, panelY + 160);
  
  const minutes = Math.floor(timeElapsed / 60000);
  const seconds = Math.floor((timeElapsed % 60000) / 1000);
  ctx.fillText(`Time: ${minutes}:${seconds.toString().padStart(2, '0')}`, panelX + 12, panelY + 178);
  
  if (lowFuelWarning && ship.fuel > 0 && ship.fuel <= 15) {
    drawBanner(ctx, 'LOW FUEL — Seek refueling sites immediately', CONFIG.colors.warningBanner, CONFIG.canvas.width / 2, 60);
  }
  
  if (discoveryBanner) {
    drawBanner(ctx, discoveryBanner.text, CONFIG.colors.discoveryBanner, CONFIG.canvas.width / 2, 100, discoveryBanner.progress);
  }
  
  if (selectedSite && inRange({ x: ship.x, y: ship.y }, selectedSite)) {
    drawScanPrompt(ctx, selectedSite);
  }
  
  if (gameOver) {
    drawGameOverScreen(ctx, state);
  }
}

function drawBanner(ctx, text, color, x, y, progress = 1) {
  ctx.save();
  ctx.globalAlpha = progress;
  
  const paddingX = 24;
  const paddingY = 12;
  ctx.font = 'bold 16px system-ui';
  const textW = ctx.measureText(text).width;
  const w = textW + paddingX * 2;
  const h = 40;
  
  const gradient = ctx.createLinearGradient(x - w/2, y - h/2, x + w/2, y + h/2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.replace(')', ', 0.7)').replace('rgb', 'rgba'));
  
  ctx.fillStyle = gradient;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  const r = 8;
  ctx.beginPath();
  ctx.roundRect(x - w/2, y - h/2, w, h, r);
  ctx.fill();
  ctx.stroke();
  
  ctx.fillStyle = '#050510';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  
  ctx.restore();
}

function drawScanPrompt(ctx, site) {
  const promptY = CONFIG.canvas.height - 100;
  ctx.fillStyle = 'rgba(10, 10, 30, 0.9)';
  ctx.strokeStyle = CONFIG.colors.scanRing;
  ctx.lineWidth = 2;
  const w = 320;
  const h = 60;
  const x = (CONFIG.canvas.width - w) / 2;
  ctx.fillRect(x, promptY, w, h);
  ctx.strokeRect(x, promptY, w, h);
  
  ctx.fillStyle = CONFIG.colors.scanRing;
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(`SCAN: ${site.name}`, CONFIG.canvas.width / 2, promptY + 22);
  
  ctx.fillStyle = CONFIG.colors.uiTextDim;
  ctx.font = '12px system-ui';
  ctx.fillText('Press SPACE or click SCAN', CONFIG.canvas.width / 2, promptY + 44);
}

function drawLogPanel(ctx, logEntries) {
  const panelX = CONFIG.canvas.width - 320;
  const panelY = 10;
  const panelW = 310;
  const panelH = 400;
  
  ctx.fillStyle = CONFIG.colors.logBg;
  ctx.strokeStyle = CONFIG.colors.uiBorder;
  ctx.lineWidth = 1;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeRect(panelX, panelY, panelW, panelH);
  
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = 'bold 13px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', panelX + 12, panelY + 24);
  
  ctx.strokeStyle = CONFIG.colors.uiBorder;
  ctx.beginPath();
  ctx.moveTo(panelX + 12, panelY + 30);
  ctx.lineTo(panelX + panelW - 12, panelY + 30);
  ctx.stroke();
  
  if (logEntries.length === 0) {
    ctx.fillStyle = CONFIG.colors.uiTextDim;
    ctx.font = '12px system-ui';
    ctx.fillText('No discoveries yet...', panelX + 12, panelY + 60);
    ctx.fillText('Fly to a site and SCAN', panelX + 12, panelY + 80);
    return;
  }
  
  const lineHeight = 18;
  const maxLines = Math.floor((panelH - 50) / lineHeight);
  const start = Math.max(0, logEntries.length - maxLines);
  
  ctx.font = '11px system-ui';
  for (let i = start; i < logEntries.length; i++) {
    const entry = logEntries[i];
    const y = panelY + 42 + (i - start) * lineHeight;
    
    if (entry.discovery) {
      ctx.fillStyle = CONFIG.colors.discoveryBanner;
    } else {
      ctx.fillStyle = CONFIG.colors.uiText;
    }
    
    const lines = wrapText(ctx, entry.message, panelW - 24);
    for (let j = 0; j < lines.length; j++) {
      const lineY = y + j * 14;
      if (lineY > panelY + panelH - 16) break;
      ctx.fillText(lines[j], panelX + 12, lineY);
    }
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = '';
  
  for (const word of words) {
    const testLine = currentLine + (currentLine ? ' ' : '') + word;
    if (ctx.measureText(testLine).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawGameOverScreen(ctx, state) {
  const { win, ship, scannedCount, totalSites, timeElapsed, logEntries } = state;
  
  ctx.fillStyle = 'rgba(5, 5, 16, 0.95)';
  ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  
  const centerX = CONFIG.canvas.width / 2;
  const centerY = CONFIG.canvas.height / 2;
  
  if (win) {
    ctx.fillStyle = CONFIG.colors.discoveryBanner;
    ctx.font = 'bold 48px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('MISSION COMPLETE', centerX, centerY - 120);
    
    ctx.fillStyle = CONFIG.colors.beaconGlow;
    ctx.font = '24px system-ui';
    ctx.fillText('The Long Beacon reached', centerX, centerY - 80);
  } else {
    ctx.fillStyle = CONFIG.colors.dangerBanner;
    ctx.font = 'bold 48px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('MISSION FAILED', centerX, centerY - 120);
    
    ctx.fillStyle = CONFIG.colors.warningBanner;
    ctx.font = '24px system-ui';
    ctx.fillText('Fuel exhausted in the void', centerX, centerY - 80);
  }
  
  const statsY = centerY - 20;
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = '16px system-ui';
  
  const minutes = Math.floor(timeElapsed / 60000);
  const seconds = Math.floor((timeElapsed % 60000) / 1000);
  
  const stats = [
    `Fuel Remaining: ${ship.fuel}`,
    `Sites Scanned: ${scannedCount}/${totalSites}`,
    `Resources — Fuel: ${ship.resources.fuel}  Parts: ${ship.resources.parts}  Data: ${ship.resources.data}`,
    `Time: ${minutes}:${seconds.toString().padStart(2, '0')}`,
  ];
  
  stats.forEach((stat, i) => {
    ctx.fillText(stat, centerX, statsY + i * 28);
  });
  
  const retryY = centerY + 120;
  ctx.fillStyle = 'rgba(30, 30, 60, 0.9)';
  ctx.strokeStyle = CONFIG.colors.uiBorder;
  ctx.lineWidth = 2;
  const btnW = 200;
  const btnH = 50;
  ctx.fillRect(centerX - btnW/2, retryY, btnW, btnH);
  ctx.strokeRect(centerX - btnW/2, retryY, btnW, btnH);
  
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = 'bold 18px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RETRY', centerX, retryY + btnH/2);
  
  state.retryButton = { x: centerX - btnW/2, y: retryY, w: btnW, h: btnH };
}

function drawTitleScreen(ctx) {
  ctx.fillStyle = CONFIG.colors.space;
  ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  
  drawStarfield(ctx, Date.now() / 1000);
  drawNebulae(ctx, Date.now() / 1000);
  
  const centerX = CONFIG.canvas.width / 2;
  const centerY = CONFIG.canvas.height / 2;
  
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 64px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STARLIGHT SALVAGE', centerX, centerY - 100);
  
  ctx.fillStyle = '#a78bfa';
  ctx.font = '22px system-ui';
  ctx.fillText('Drift the void. Scan the ruins. Follow the signal home.', centerX, centerY - 30);
  
  drawButton(ctx, centerX, centerY + 50, 220, 56, 'START MISSION', true);
  drawButton(ctx, centerX, centerY + 120, 220, 56, 'HOW TO PLAY', false);
  
  ctx.fillStyle = CONFIG.colors.uiTextDim;
  ctx.font = '12px system-ui';
  ctx.fillText('Arrow/WASD: Thrust & Rotate  •  Click: Select Site  •  Space: Scan', centerX, centerY + 200);
}

function drawHowToPlay(ctx) {
  ctx.fillStyle = 'rgba(5, 5, 16, 0.98)';
  ctx.fillRect(0, 0, CONFIG.canvas.width, CONFIG.canvas.height);
  
  const centerX = CONFIG.canvas.width / 2;
  let y = 60;
  
  ctx.fillStyle = CONFIG.colors.uiText;
  ctx.font = 'bold 32px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('HOW TO PLAY', centerX, y);
  y += 50;
  
  const sections = [
    { title: 'CONTROLS', lines: [
      '↑ / W — Thrust forward (shows engine flare)',
      '← / A — Rotate left',
      '→ / D — Rotate right',
      'Mouse click — Select site / Set scan target',
      'Space / Click SCAN — Scan selected site in range',
    ]},
    { title: 'FUEL', lines: [
      'Start with 100 fuel',
      'Moving costs: distance ÷ 12 (rounded up)',
      'Drift is free — use momentum wisely',
      'Fuel sites (green) restore fuel',
      'Fuel Efficiency artifact halves all travel costs',
    ]},
    { title: 'SCANNING', lines: [
      'Approach within scan range (dashed ring appears)',
      'Press Space or click SCAN button',
      'Collects resources: Fuel, Parts, Data',
      'Some sites hold discoveries that change the run',
      'Scanned sites show a green checkmark',
    ]},
    { title: 'GOAL', lines: [
      'Reach THE LONG BEACON at far right of map',
      '8 sites to explore, 1 hidden site to uncover',
      'Plan route: waste fuel and you strand',
      'Win: Beacon reached — shows stats & time',
      'Lose: Fuel hits 0 — shows distance + Retry',
    ]},
  ];
  
  ctx.font = '14px system-ui';
  ctx.textAlign = 'left';
  const leftX = 140;
  
  for (const section of sections) {
    ctx.fillStyle = CONFIG.colors.resourceData;
    ctx.font = 'bold 16px system-ui';
    ctx.fillText(section.title, leftX, y);
    y += 28;
    
    ctx.fillStyle = CONFIG.colors.uiText;
    ctx.font = '13px system-ui';
    for (const line of section.lines) {
      ctx.fillText('• ' + line, leftX + 10, y);
      y += 22;
    }
    y += 16;
  }
  
  drawButton(ctx, centerX, CONFIG.canvas.height - 80, 180, 48, 'BACK', false);
}

function drawButton(ctx, x, y, w, h, text, primary) {
  const isPrimary = primary;
  ctx.fillStyle = isPrimary ? 'rgba(34, 197, 94, 0.9)' : 'rgba(30, 30, 60, 0.9)';
  ctx.strokeStyle = isPrimary ? '#22c55e' : CONFIG.colors.uiBorder;
  ctx.lineWidth = 2;
  ctx.fillRect(x - w/2, y, w, h);
  ctx.strokeRect(x - w/2, y, w, h);
  
  ctx.fillStyle = '#050510';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + h/2);
}

export function draw(ctx, state) {
  const { screen, ship, selectedSite, sites, beacon, hiddenSite, logEntries, timeElapsed, discoveryBanner, gameOver, win } = state;
  
  if (screen === 'title') {
    drawTitleScreen(ctx);
    return;
  }
  
  if (screen === 'howto') {
    drawHowToPlay(ctx);
    return;
  }
  
  const time = Date.now() / 1000;
  drawStarfield(ctx, time);
  drawNebulae(ctx, time);
  
  const allSites = [...sites];
  if (beacon) allSites.push(beacon);
  if (hiddenSite && !hiddenSite.hidden) allSites.push(hiddenSite);
  
  for (const site of allSites) {
    const isSelected = selectedSite && selectedSite.id === site.id;
    const isScanned = site.id !== 'beacon' && isSiteScanned(site.id);
    const scanProgress = state.scanningSite === site.id ? state.scanProgress : 0;
    
    if (site.id === 'beacon') {
      drawBeacon(ctx, site, isSelected, scanProgress);
    } else {
      drawPlanet(ctx, site, isSelected, isScanned, scanProgress);
    }
  }
  
  if (selectedSite) {
    drawRouteLine(ctx, ship, selectedSite);
  }
  
  drawShip(ctx, ship, ship.thrusting);
  
  drawHUD(ctx, {
    ship,
    selectedSite,
    scannedCount: logEntries.filter(e => e.discovery !== undefined || e.resource).length,
    totalSites: sites.length,
    timeElapsed,
    lowFuelWarning: ship.fuel > 0 && ship.fuel <= 15,
    discoveryBanner,
    gameOver,
    win,
  });
  
  drawLogPanel(ctx, logEntries);
}
