import { CONFIG } from './config.js';

const { sites, beacon, hiddenSite } = CONFIG;

export function getAllSites() {
  return [...sites];
}

export function getBeacon() {
  return { ...beacon };
}

export function getHiddenSite() {
  return { ...hiddenSite };
}

export function getSiteById(id) {
  const all = [...sites, beacon];
  if (!hiddenSite.hidden) all.push(hiddenSite);
  return all.find(s => s.id === id) || null;
}

export function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

export function fuelCost(dist, efficiency = 1) {
  return Math.ceil((dist / CONFIG.ship.fuelCostDivisor) * efficiency);
}

export function findNearestSite(shipX, shipY, excludeHidden = true) {
  const allSites = [...sites, beacon];
  if (!hiddenSite.hidden && !excludeHidden) allSites.push(hiddenSite);
  
  let nearest = null;
  let minDist = Infinity;
  
  for (const site of allSites) {
    const d = distance(shipX, shipY, site.x, site.y);
    if (d < minDist) {
      minDist = d;
      nearest = site;
    }
  }
  return { site: nearest, distance: minDist };
}

export function findSiteAtPoint(x, y, radius = 30) {
  const allSites = [...sites, beacon];
  if (!hiddenSite.hidden) allSites.push(hiddenSite);
  
  for (const site of allSites) {
    const d = distance(x, y, site.x, site.y);
    if (d <= radius + site.radius) return site;
  }
  return null;
}

export function revealHiddenSite() {
  hiddenSite.hidden = false;
}

export function isHiddenSiteRevealed() {
  return !hiddenSite.hidden;
}
