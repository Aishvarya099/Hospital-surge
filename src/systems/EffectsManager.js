/**
 * Visual effects manager for particles, expanding rings, and floating feedback text.
 */
export class EffectsManager {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.floatingTexts = [];
  }

  spawnBurst(x, y, color = '#34d399', count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const speed = 45 + Math.random() * 75;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2.5 + Math.random() * 2.5,
        color,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 10,
      maxRadius: 56,
      color,
      life: 0.45,
      maxLife: 0.45,
    });
  }

  spawnRing(x, y, color = '#38bdf8', maxRadius = 42) {
    this.rings.push({
      x,
      y,
      radius: 8,
      maxRadius,
      color,
      life: 0.5,
      maxLife: 0.5,
    });
  }

  spawnFloatingText(x, y, text, color = '#f8fafc') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.2,
      maxLife: 1.2,
    });
  }

  spawnComboBadge(x, y, streak) {
    if (streak < 2) return;
    this.spawnFloatingText(x, y - 22, `🔥 ${streak}x STREAK!`, '#fbbf24');
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const progress = 1 - r.life / r.maxLife;
      r.radius = 8 + (r.maxRadius - 8) * progress;
      if (r.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.y -= 26 * dt;
      t.life -= dt;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.floatingTexts.length = 0;
  }
}
