import { CONFIG } from './config.js';
import { fuelCost, distance } from './map.js';

export class Ship {
  constructor() {
    this.x = 80;
    this.y = 360;
    this.angle = 0;
    this.vx = 0;
    this.vy = 0;
    this.fuel = CONFIG.ship.startFuel;
    this.maxFuel = CONFIG.ship.startFuel;
    this.thrusting = false;
    this.rotatingLeft = false;
    this.rotatingRight = false;
    this.fuelEfficiency = 1.0;
    this.resources = { fuel: 0, parts: 0, data: 0 };
  }

  thrust() {
    if (this.fuel <= 0) return;
    this.thrusting = true;
    const force = CONFIG.ship.thrustPower;
    this.vx += Math.cos(this.angle) * force;
    this.vy += Math.sin(this.angle) * force;
  }

  rotateLeft() {
    this.rotatingLeft = true;
    this.angle -= CONFIG.ship.rotateSpeed;
  }

  rotateRight() {
    this.rotatingRight = true;
    this.angle += CONFIG.ship.rotateSpeed;
  }

  stopThrust() {
    this.thrusting = false;
  }

  stopRotate() {
    this.rotatingLeft = false;
    this.rotatingRight = false;
  }

  move(dt) {
    const drag = CONFIG.ship.drag;
    this.vx *= drag;
    this.vy *= drag;
    
    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    if (speed > CONFIG.ship.maxSpeed) {
      this.vx = (this.vx / speed) * CONFIG.ship.maxSpeed;
      this.vy = (this.vy / speed) * CONFIG.ship.maxSpeed;
    }
    
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    this.x = Math.max(0, Math.min(CONFIG.canvas.width, this.x));
    this.y = Math.max(0, Math.min(CONFIG.canvas.height, this.y));
  }

  canReach(site) {
    if (!site) return false;
    const dist = distance(this.x, this.y, site.x, site.y);
    const cost = fuelCost(dist, this.fuelEfficiency);
    return this.fuel >= cost;
  }

  getFuelCostTo(site) {
    if (!site) return Infinity;
    const dist = distance(this.x, this.y, site.x, site.y);
    return fuelCost(dist, this.fuelEfficiency);
  }

  consumeFuel(amount) {
    this.fuel = Math.max(0, this.fuel - amount);
  }

  addFuel(amount) {
    this.fuel = Math.min(this.maxFuel, this.fuel + amount);
    this.resources.fuel += amount;
  }

  addParts(amount) {
    this.resources.parts += amount;
  }

  addData(amount) {
    this.resources.data += amount;
  }

  applyFuelEfficiency() {
    this.fuelEfficiency = 0.5;
  }

  getSpeed() {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy);
  }

  isMoving() {
    return this.getSpeed() > 0.1;
  }
}
