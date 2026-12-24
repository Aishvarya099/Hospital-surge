import { RESOURCE_CATEGORIES } from '../config/level1Config.js';
import { HAZARD_TYPES } from '../config/level2Config.js';
import {
  L3_CANVAS_HEIGHT,
  L3_CANVAS_WIDTH,
  L3_EXIT_POINT,
  L3_LANE_A_SLOTS,
  L3_LANE_A_SPAWN,
  L3_LANE_B_SLOTS,
  L3_LANE_B_SPAWN,
  L3_ZONES,
} from '../config/level3Config.js';
import { BED_STATE } from '../entities/Bed.js';
import { PATIENT_STATUS } from '../entities/Patient.js';
import { STAFF_STATE } from '../entities/Staff.js';
import { HAZARD_PHASE } from './HazardManager.js';

/**
 * 2D Top-Down Renderer for Level 3: Surge Overload
 */
export class Level3Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.colorblindMode = false;
  }

  render(game, hoverPoint = null) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, L3_CANVAS_WIDTH, L3_CANVAS_HEIGHT);

    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, L3_CANVAS_WIDTH, L3_CANVAS_HEIGHT);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= L3_CANVAS_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, L3_CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= L3_CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(L3_CANVAS_WIDTH, y);
      ctx.stroke();
    }

    this.drawZones(ctx, game);
    this.drawLaneDetails(ctx, game);
    this.drawBeds(ctx, game.beds, game.elapsedTime);
    this.drawStaff(ctx, game.staff);
    this.drawPatients(ctx, game.patients);
    this.drawEffects(ctx, game.effects);

    if (game.hazards.phase !== HAZARD_PHASE.IDLE) {
      this.drawHazardBanner(ctx, game);
    }

    if (hoverPoint && !game.dragState && game.gameState === 'playing') {
      this.drawTooltip(ctx, game, hoverPoint);
    }

    if (game.paused && game.gameState === 'playing') {
      this.drawPauseOverlay(ctx);
    }
  }

  drawZones(ctx, game) {
    const pulse = 0.5 + 0.5 * Math.sin(game.elapsedTime * 7);
    const hazard = game.hazards;

    Object.values(L3_ZONES).forEach((z) => {
      ctx.save();
      ctx.fillStyle = z.fill;
      ctx.strokeStyle = z.stroke;
      ctx.lineWidth = 2;

      const isHazard =
        hazard.phase !== HAZARD_PHASE.IDLE &&
        ((hazard.currentType === HAZARD_TYPES.ZONE_CLOSURE && hazard.target === z.id) ||
          (hazard.currentType === HAZARD_TYPES.SURGE_WAVE &&
            (z.id === 'intakeA' || z.id === 'intakeB')));

      if (isHazard) {
        ctx.strokeStyle = hazard.phase === HAZARD_PHASE.WARNING ? '#fbbf24' : '#f87171';
        ctx.lineWidth = 2 + pulse * 2.5;
      }

      this.roundRect(ctx, z.x, z.y, z.w, z.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = z.stroke;
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(z.label, z.x + 12, z.y + 18);
      ctx.restore();
    });
  }

  drawLaneDetails(ctx, game) {
    ctx.save();
    this.drawIntakePad(ctx, L3_LANE_A_SPAWN, '#38bdf8', 'LANE A INTAKE', game.laneWarningTimer.A);
    L3_LANE_A_SLOTS.forEach((slot, i) => this.drawSlot(ctx, slot, `A${i + 1}`, 'rgba(96, 165, 250, 0.4)'));

    this.drawIntakePad(ctx, L3_LANE_B_SPAWN, '#c084fc', 'LANE B INTAKE', game.laneWarningTimer.B);
    L3_LANE_B_SLOTS.forEach((slot, i) => this.drawSlot(ctx, slot, `B${i + 1}`, 'rgba(167, 139, 250, 0.4)'));

    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L3_EXIT_POINT.x, L3_EXIT_POINT.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DISCHARGE', L3_EXIT_POINT.x, L3_EXIT_POINT.y + 4);
    ctx.restore();
  }

  drawIntakePad(ctx, pt, color, label, warn) {
    ctx.save();
    ctx.fillStyle = warn > 0 ? 'rgba(248, 113, 113, 0.3)' : 'rgba(56, 189, 248, 0.12)';
    ctx.strokeStyle = warn > 0 ? '#f87171' : color;
    ctx.lineWidth = 2;
    this.roundRect(ctx, pt.x - 65, pt.y - 24, 130, 48, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, pt.x, pt.y + 4);
    ctx.restore();
  }

  drawSlot(ctx, slot, label, stroke) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, slot.x - 26, slot.y - 24, 52, 48, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.5)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, slot.x, slot.y + 34);
    ctx.restore();
  }

  drawBeds(ctx, beds, elapsedTime) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 6);
    beds.forEach((bed) => {
      const shake = bed.shakeTimer > 0 ? Math.sin(bed.shakeTimer * 45) * 6 : 0;
      const bx = bed.x - bed.w / 2 + shake;
      const by = bed.y - bed.h / 2;

      ctx.save();
      let borderColor = '#2dd4bf';
      let bgColor = '#112a2e';
      if (bed.isClosed) {
        borderColor = '#f87171';
        bgColor = '#2d151b';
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
      ctx.lineWidth = bed.hoverStatus ? 3 : bed.needsStaff() ? 2 + pulse * 1.5 : 2;
      this.roundRect(ctx, bx, by, bed.w, bed.h, 10);
      ctx.fill();
      ctx.stroke();

      if (bed.acceptedCategories) {
        bed.acceptedCategories.forEach((catKey, idx) => {
          const meta = RESOURCE_CATEGORIES[catKey];
          ctx.fillStyle = meta.color;
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(meta.symbol, bx + 8 + idx * 14, by + bed.h - 8);
        });
      }

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bed.label, bx + 8, by - 6);

      ctx.textAlign = 'right';
      const statusLabel = bed.isClosed
        ? 'CLOSED'
        : bed.state === BED_STATE.AVAILABLE
          ? 'OPEN'
          : bed.state === BED_STATE.OCCUPIED
            ? '⚠ NEEDS STAFF'
            : 'ACTIVE';
      ctx.fillStyle = borderColor;
      ctx.fillText(statusLabel, bx + bed.w - 4, by - 6);
      ctx.restore();
    });
  }

  drawStaff(ctx, staffList) {
    staffList.forEach((s) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.45)';
      ctx.fillStyle = 'rgba(167, 139, 250, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.homeX, s.homeY, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      const shakeX = s.shakeTimer > 0 ? Math.sin(s.shakeTimer * 45) * 5 : 0;
      const bobY = s.isDragging ? 0 : Math.sin(s.animTime) * 1.5;
      ctx.save();
      ctx.translate(s.x + shakeX, s.y + bobY);
      ctx.scale(s.scale, s.scale);
      if (s.isShortage) ctx.globalAlpha = 0.45;

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = s.isShortage ? '#f87171' : s.state === STAFF_STATE.AVAILABLE ? s.color : '#64748b';
      ctx.lineWidth = s.selected ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = s.isShortage ? '#ef4444' : s.color;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius - 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-2.5, -7, 5, 14);
      ctx.fillRect(-7, -2.5, 14, 5);

      ctx.globalAlpha = 1;
      ctx.fillStyle = s.isShortage ? '#fca5a5' : '#e2e8f0';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.isShortage ? 'SHORTAGE' : s.name, 0, s.radius + 14);
      ctx.restore();
    });
  }

  drawPatients(ctx, patients) {
    const ordered = [...patients].sort((a, b) => Number(a.isDragging) - Number(b.isDragging));
    ordered.forEach((p) => {
      const meta = p.categoryMeta;
      const shakeX = p.shakeTimer > 0 ? Math.sin(p.shakeTimer * 45) * 6 : 0;
      const bobY = p.isDragging || p.status === PATIENT_STATUS.PROCESSING ? 0 : Math.sin(p.animTime) * 2;
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x + shakeX, p.y + bobY);
      ctx.scale(p.scale, p.scale);

      ctx.fillStyle = meta.bg;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = meta.color;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.colorblindMode ? `${meta.symbol}${p.patternTag}` : meta.symbol, 0, -1);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.id, 0, p.radius + 13);

      if (p.status === PATIENT_STATUS.PROCESSING) {
        const bw = 42;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw, 6);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw * p.processProgress, 6);
      }
      ctx.restore();
    });
  }

  drawEffects(ctx, effects) {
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
    effects.particles.forEach((p) => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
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

  drawHazardBanner(ctx, game) {
    const isWarning = game.hazards.phase === HAZARD_PHASE.WARNING;
    ctx.save();
    ctx.fillStyle = isWarning ? 'rgba(217, 119, 6, 0.92)' : 'rgba(185, 28, 28, 0.92)';
    this.roundRect(ctx, 430, 165, 380, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${game.hazards.getLabel()} (${Math.ceil(game.hazards.timer)}s)`, 620, 182);
    ctx.restore();
  }

  drawTooltip(ctx, game, pt) {
    const p = game.patients.find((item) => item.containsPoint(pt.x, pt.y));
    if (!p) return;
    const text = `${p.id} • ${p.categoryMeta.label} (${p.status})`;
    ctx.save();
    ctx.font = '600 11px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 16;
    const tx = Math.min(L3_CANVAS_WIDTH - w - 8, Math.max(8, p.x - w / 2));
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
    ctx.fillRect(0, 0, L3_CANVAS_WIDTH, L3_CANVAS_HEIGHT);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — Press Space or Pause to Resume', L3_CANVAS_WIDTH / 2, L3_CANVAS_HEIGHT / 2);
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
