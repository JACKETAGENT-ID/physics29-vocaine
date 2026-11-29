// Demolition Yard — dust, debris, shockwave rings and floating score
// popups: the feedback that makes a collapse feel heavy.

export class Effects {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.popups = [];
  }

  dust(x, y, count, colour = '#b9a98a') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 140;
      this.particles.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
        life: 0.5 + Math.random() * 0.5, age: 0,
        size: 2 + Math.random() * 5, colour, gravity: 500, kind: 'dust',
      });
    }
  }

  debris(x, y, count, colour) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 320;
      this.particles.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 140,
        life: 0.4 + Math.random() * 0.6, age: 0,
        size: 3 + Math.random() * 6, colour, gravity: 1100, kind: 'chip',
      });
    }
  }

  explosion(x, y) {
    this.rings.push({ x, y, age: 0, life: 0.45, maxR: 190 });
    this.dust(x, y, 26, '#ffcf5e');
    this.debris(x, y, 22, '#3a2c1c');
    this.debris(x, y, 12, '#ff7a2e');
  }

  popup(x, y, text, colour = '#ffd23e') {
    this.popups.push({ x, y, text, colour, age: 0, life: 1.1 });
  }

  tick(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.985;
    }
    this.particles = this.particles.filter((p) => p.age < p.life && p.y < 730);
    for (const r of this.rings) r.age += dt;
    this.rings = this.rings.filter((r) => r.age < r.life);
    for (const p of this.popups) { p.age += dt; p.y -= 42 * dt; }
    this.popups = this.popups.filter((p) => p.age < p.life);
  }
}
