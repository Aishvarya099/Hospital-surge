import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  EXIT_TARGET_POINT,
  INTAKE_SPAWN_POINT,
  RECEPTION_WAYPOINT,
  WAITING_SLOTS,
  ZONES,
} from '../config/level1Config.js';
import { BED_STATE } from '../entities/Bed.js';
import { PATIENT_STATUS } from '../entities/Patient.js';
import { STAFF_STATE } from '../entities/Staff.js';

/**
 * 2D Top-Down Hospital Emergency Department Renderer
 */
export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.colorblindMode = false;
  }

  render(game, hoverPoint = null) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background floor
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle floor tile grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    this.drawZones(ctx);
    this.drawZoneDetails(ctx);
    this.drawBeds(ctx, game.beds);
    this.drawStaffStations(ctx);
    this.drawStaff(ctx, game.staff);
    this.drawPatients(ctx, game.patients);
    this.drawEffects(ctx, game.effects);

    if (hoverPoint && !game.dragState) {
      this.drawTooltip(ctx, game, hoverPoint);
    }

    if (game.paused) {
      this.drawPauseOverlay(ctx);
    }
  }

  drawZones(ctx) {
    Object.values(ZONES).forEach((z) => {
      ctx.save();
      ctx.fillStyle = z.fill;
      ctx.strokeStyle = z.stroke;
      ctx.lineWidth = 2;
      this.roundRect(ctx, z.x, z.y, z.w, z.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = z.stroke;
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(z.label, z.x + 12, z.y + 20);
      ctx.restore();
    });
  }

  drawZoneDetails(ctx) {
    // Intake automatic sliding doors
    ctx.save();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(INTAKE_SPAWN_POINT.x - 36, 20, 72, 6);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.arc(INTAKE_SPAWN_POINT.x, INTAKE_SPAWN_POINT.y, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARRIVAL', INTAKE_SPAWN_POINT.x, INTAKE_SPAWN_POINT.y + 4);

    // Reception desk
    ctx.fillStyle = '#1e3a5f';
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    this.roundRect(ctx, RECEPTION_WAYPOINT.x - 52, RECEPTION_WAYPOINT.y - 22, 104, 44, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText('CHECK-IN DESK', RECEPTION_WAYPOINT.x, RECEPTION_WAYPOINT.y + 4);

    // Flow arrows (Intake -> Reception -> Waiting)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(INTAKE_SPAWN_POINT.x, INTAKE_SPAWN_POINT.y + 34);
    ctx.lineTo(RECEPTION_WAYPOINT.x, RECEPTION_WAYPOINT.y - 26);
    ctx.moveTo(RECEPTION_WAYPOINT.x, RECEPTION_WAYPOINT.y + 26);
    ctx.lineTo(RECEPTION_WAYPOINT.x, 420);
    ctx.stroke();
    ctx.setLineDash([]);

    // Waiting area chair slots
    WAITING_SLOTS.forEach((slot, idx) => {
      ctx.fillStyle = 'rgba(129, 140, 248, 0.12)';
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.4)';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, slot.x - 26, slot.y - 26, 52, 52, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(199, 210, 254, 0.5)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(`W${idx + 1}`, slot.x, slot.y + 38);
    });

    // Exit / Completion pad
    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(EXIT_TARGET_POINT.x, EXIT_TARGET_POINT.y, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('COMPLETE', EXIT_TARGET_POINT.x, EXIT_TARGET_POINT.y + 4);
    ctx.restore();
  }

  drawStaffStations(ctx) {
    // Subtle station pads are drawn under staff home positions
    ctx.save();
    ctx.fillStyle = 'rgba(167, 139, 250, 0.15)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('Drag staff to an occupied bed to begin processing', 580, 595);
    ctx.restore();
  }

  drawBeds(ctx, beds) {
    beds.forEach((bed) => {
      const shakeOffset = bed.shakeTimer > 0 ? Math.sin(bed.shakeTimer * 45) * 6 : 0;
      const bx = bed.x - bed.w / 2 + shakeOffset;
      const by = bed.y - bed.h / 2;

      ctx.save();

      // Pulse ring on state change
      if (bed.pulseTimer > 0) {
        const alpha = bed.pulseTimer / 0.6;
        ctx.strokeStyle = bed.flashColor || '#34d399';
        ctx.globalAlpha = alpha * 0.7;
        ctx.lineWidth = 4;
        this.roundRect(ctx, bx - 6, by - 6, bed.w + 12, bed.h + 12, 14);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Bed base
      let borderColor = '#334155';
      let bgColor = '#162231';
      if (bed.state === BED_STATE.AVAILABLE) {
        borderColor = '#2dd4bf';
        bgColor = '#112a2e';
      } else if (bed.state === BED_STATE.OCCUPIED) {
        borderColor = '#fbbf24';
        bgColor = '#292214';
      } else if (bed.state === BED_STATE.PROCESSING) {
        borderColor = '#38bdf8';
        bgColor = '#13273d';
      }

      if (bed.hoverStatus === 'valid') {
        borderColor = '#34d399';
        bgColor = '#12382b';
      } else if (bed.hoverStatus === 'invalid') {
        borderColor = '#f87171';
        bgColor = '#3a161c';
      }

      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = bed.hoverStatus ? 3 : 2;
      this.roundRect(ctx, bx, by, bed.w, bed.h, 10);
      ctx.fill();
      ctx.stroke();

      // Pillow
      ctx.fillStyle = 'rgba(226, 232, 240, 0.2)';
      this.roundRect(ctx, bx + 8, by + 18, 22, bed.h - 36, 5);
      ctx.fill();

      // Bed label & status
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bed.label, bx + 8, by - 7);

      ctx.textAlign = 'right';
      const statusLabel =
        bed.state === BED_STATE.AVAILABLE
          ? 'OPEN'
          : bed.state === BED_STATE.OCCUPIED
            ? 'NEEDS STAFF'
            : 'ACTIVE';
      ctx.fillStyle = borderColor;
      ctx.fillText(statusLabel, bx + bed.w - 4, by - 7);

      ctx.restore();
    });
  }

  drawStaff(ctx, staffList) {
    staffList.forEach((s) => {
      // Draw station pad at homeX/homeY
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.fillStyle = 'rgba(167, 139, 250, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.homeX, s.homeY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const shakeX = s.shakeTimer > 0 ? Math.sin(s.shakeTimer * 45) * 5 : 0;
      const bobY = s.isDragging ? 0 : Math.sin(s.animTime) * 1.5;
      const x = s.x + shakeX;
      const y = s.y + bobY;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s.scale, s.scale);

      if (s.isDragging || s.selected) {
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 5;
      }

      // Outer ring
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = s.state === STAFF_STATE.AVAILABLE ? s.color : '#64748b';
      ctx.lineWidth = s.selected ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner badge
      ctx.shadowBlur = 0;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius - 6, 0, Math.PI * 2);
      ctx.fill();

      // Plus icon (staff resource)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-2.5, -7, 5, 14);
      ctx.fillRect(-7, -2.5, 14, 5);

      // Nameplate
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.name, 0, s.radius + 14);

      ctx.restore();
    });
  }

  drawPatients(ctx, patients) {
    // Draw non-dragged first, dragged on top
    const ordered = [...patients].sort((a, b) => Number(a.isDragging) - Number(b.isDragging));

    ordered.forEach((p) => {
      const meta = p.categoryMeta;
      const shakeX = p.shakeTimer > 0 ? Math.sin(p.shakeTimer * 45) * 6 : 0;
      const bobY =
        p.isDragging || p.status === PATIENT_STATUS.PROCESSING ? 0 : Math.sin(p.animTime) * 2;

      const x = p.x + shakeX;
      const y = p.y + bobY;

      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(x, y);
      ctx.scale(p.scale, p.scale);

      if (p.isDragging || p.selected) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
      }

      // Selection ring
      if (p.selected) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Token body
      ctx.fillStyle = meta.bg;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;

      // Category symbol
      ctx.fillStyle = meta.color;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.colorblindMode ? `${meta.symbol}${p.patternTag}` : meta.symbol, 0, -1);

      // Patient ID label
      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.id, 0, p.radius + 13);

      // Processing progress bar
      if (p.status === PATIENT_STATUS.PROCESSING) {
        const bw = 42;
        const bh = 6;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw, bh);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw * p.processProgress, bh);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(-bw / 2, -p.radius - 12, bw, bh);
      }

      ctx.restore();
    });
  }

  drawEffects(ctx, effects) {
    // Rings
    effects.rings.forEach((r) => {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Particles
    effects.particles.forEach((p) => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating feedback text
    effects.floatingTexts.forEach((t) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    });
  }

  drawTooltip(ctx, game, pt) {
    const p = game.patients.find((item) => item.containsPoint(pt.x, pt.y));
    if (!p) return;
    const text = `${p.id} • ${p.categoryMeta.label} (${p.status})`;
    ctx.save();
    ctx.font = '600 11px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 16;
    const tx = Math.min(CANVAS_WIDTH - w - 8, Math.max(8, p.x - w / 2));
    const ty = Math.max(8, p.y - 48);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = p.categoryMeta.color;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, tx, ty, w, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(text, tx + w / 2, ty + 16);
    ctx.restore();
  }

  drawPauseOverlay(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — Press Space or Pause to Resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
