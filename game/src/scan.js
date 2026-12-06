import { CONFIG } from './config.js';
import { fuelCost, distance, revealHiddenSite, isHiddenSiteRevealed, getSiteById } from './map.js';

const scannedSites = new Set();
let hiddenRevealed = false;
let fuelEfficiencyApplied = false;

export function resetScanState() {
  scannedSites.clear();
  hiddenRevealed = false;
  fuelEfficiencyApplied = false;
}

export function inRange(ship, site) {
  if (!site) return false;
  const dist = distance(ship.x, ship.y, site.x, site.y);
  return dist <= CONFIG.ship.scanRange + site.radius;
}

export function canScan(ship, site) {
  return inRange(ship, site) && !scannedSites.has(site.id) && site.resource !== null;
}

export function scan(ship, site) {
  if (!canScan(ship, site)) {
    return { success: false, message: 'Cannot scan: out of range or already scanned.' };
  }

  const dist = distance(ship.x, ship.y, site.x, site.y);
  const cost = fuelCost(dist, ship.fuelEfficiency);
  
  if (ship.fuel < cost) {
    return { success: false, message: `Insufficient fuel. Need ${cost}, have ${ship.fuel}.` };
  }

  ship.consumeFuel(cost);
  scannedSites.add(site.id);

  let message = `Scanned ${site.name}. `;
  let discoveryEffect = null;
  let bannerText = null;

  if (site.resource) {
    const { type, amount } = site.resource;
    if (type === 'fuel') {
      ship.addFuel(amount);
      message += `Recovered ${amount} fuel. `;
    } else if (type === 'parts') {
      ship.addParts(amount);
      message += `Salvaged ${amount} parts. `;
    } else if (type === 'data') {
      ship.addData(amount);
      message += `Downloaded ${amount} data. `;
    }
  }

  if (site.discovery === 'fuel_efficiency' && !fuelEfficiencyApplied) {
    ship.applyFuelEfficiency();
    fuelEfficiencyApplied = true;
    discoveryEffect = 'fuel_efficiency';
    bannerText = 'DISCOVERY: Fuel Efficiency Module — Travel costs halved!';
    message += 'Found Fuel Efficiency Module! Travel costs halved. ';
  } else if (site.discovery === 'reveal_hidden' && !hiddenRevealed) {
    revealHiddenSite();
    hiddenRevealed = true;
    discoveryEffect = 'reveal_hidden';
    bannerText = 'DISCOVERY: Hidden coordinates unlocked — Nyx\'s Cache revealed!';
    message += 'Hidden site revealed: Nyx\'s Cache! ';
  }

  const logEntry = {
    site: site.name,
    resource: site.resource,
    discovery: site.discovery,
    message: message.trim(),
    timestamp: Date.now(),
  };

  return {
    success: true,
    message: message.trim(),
    logEntry,
    discoveryEffect,
    bannerText,
    fuelCost: cost,
  };
}

export function getScannedSites() {
  return new Set(scannedSites);
}

export function isSiteScanned(siteId) {
  return scannedSites.has(siteId);
}

export function isHiddenRevealed() {
  return hiddenRevealed || isHiddenSiteRevealed();
}

export function isFuelEfficiencyActive() {
  return fuelEfficiencyApplied;
}
