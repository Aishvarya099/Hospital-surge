import { RESOURCE_CATEGORIES } from '../config/level1Config.js';
import {
  HAZARD_TYPES,
  L2_CANVAS_HEIGHT,
  L2_CANVAS_WIDTH,
  L2_EXIT_POINT,
  L2_LANE_A_SLOTS,
  L2_LANE_A_SPAWN,
  L2_LANE_B_SLOTS,
  L2_LANE_B_SPAWN,
  L2_ZONES,
} from '../config/level2Config.js';
import { BED_STATE } from '../entities/Bed.js';
import { PATIENT_STATUS } from '../entities/Patient.js';
import { STAFF_STATE } from '../entities/Staff.js';
import { HAZARD_PHASE } from './HazardManager.js';

/**
 * 2D Top-Down Renderer for Level 2: Critical Surge
 */
export class Level2Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.colorblindMode = false;
  }

  render(game, hoverPoint = null) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, L2_CANVAS_WIDTH, L2_CANVAS_HEIGHT);

    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, L2_CANVAS_WIDTH, L2_CANVAS_HEIGHT);

    // Floor grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= L2_CANVAS_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, L2_CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= L2_CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(L2_CANVAS_WIDTH, y);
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

    if (game.gameState !== 'playing') {
      this.drawEndOverlay(ctx, game);
    }
  }

  drawZones(ctx, game) {
    const pulse = 0.5 + 0.5 * Math.sin(game.elapsedTime * 7);
    const hazard = game.hazards;

    Object.values(L2_ZONES).forEach((z) => {
      ctx.save();
      ctx.fillStyle = z.fill;
      ctx.strokeStyle = z.stroke;
      ctx.lineWidth = 2;

      // Highlight congested lane or closing zone
      const isLaneAHazard =
        hazard.phase !== HAZARD_PHASE.IDLE &&
        ((hazard.currentType === HAZARD_TYPES.LANE_CONGESTION && hazard.target === 'A') ||
          hazard.currentType === HAZARD_TYPES.SURGE_WAVE) &&
        (z.id === 'intakeA' || z.id === 'waitingA');

      const isLaneBHazard =
        hazard.phase !== HAZARD_PHASE.IDLE &&
        ((hazard.currentType === HAZARD_TYPES.LANE_CONGESTION && hazard.target === 'B') ||
          hazard.currentType === HAZARD_TYPES.SURGE_WAVE) &&
        (z.id === 'intakeB' || z.id === 'waitingB');

      const isZoneClosedHazard =
        hazard.phase !== HAZARD_PHASE.IDLE &&
        hazard.currentType === HAZARD_TYPES.ZONE_CLOSURE &&
        hazard.target === z.id;

      if (isLaneAHazard || isLaneBHazard || isZoneClosedHazard) {
        ctx.strokeStyle = hazard.phase === HAZARD_PHASE.WARNING ? '#fbbf24' : '#f87171';
        ctx.lineWidth = 2 + pulse * 2.5;
      }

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

  drawLaneDetails(ctx, game) {
    ctx.save();
    // Lane A Intake & Slots
    this.drawIntakePad(ctx, L2_LANE_A_SPAWN, '#38bdf8', 'LANE A INTAKE', game.laneWarningTimer.A);
    L2_LANE_A_SLOTS.forEach((slot, i) => {
      this.drawWaitingSlot(ctx, slot, `A${i + 1}`, 'rgba(96, 165, 250, 0.4)');
    });

    // Lane B Intake & Slots
    this.drawIntakePad(ctx, L2_LANE_B_SPAWN, '#c084fc', 'LANE B INTAKE', game.laneWarningTimer.B);
    L2_LANE_B_SLOTS.forEach((slot, i) => {
      this.drawWaitingSlot(ctx, slot, `B${i + 1}`, 'rgba(167, 139, 250, 0.4)');
    });

    // Exit pad
    ctx.fillStyle = 'rgba(52, 211, 153, 0.14)';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(L2_EXIT_POINT.x, L2_EXIT_POINT.y, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DISCHARGE', L2_EXIT_POINT.x, L2_EXIT_POINT.y + 4);
    ctx.restore();
  }

  drawIntakePad(ctx, pt, color, label, warningTimer) {
    ctx.save();
    ctx.fillStyle = warningTimer > 0 ? 'rgba(248, 113, 113, 0.3)' : 'rgba(56, 189, 248, 0.12)';
    ctx.strokeStyle = warningTimer > 0 ? '#f87171' : color;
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

  drawWaitingSlot(ctx, slot, label, stroke) {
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

  drawBeds(ctx, beds, elapsedTime = 0) {
    const staffPulse = 0.5 + 0.5 * Math.sin(elapsedTime * 6);
    beds.forEach((bed) => {
      const shakeOffset = bed.shakeTimer > 0 ? Math.sin(bed.shakeTimer * 45) * 6 : 0;
      const bx = bed.x - bed.w / 2 + shakeOffset;
      const by = bed.y - bed.h / 2;

      ctx.save();

      if (bed.pulseTimer > 0) {
        ctx.strokeStyle = bed.flashColor || '#34d399';
        ctx.globalAlpha = (bed.pulseTimer / 0.6) * 0.7;
        ctx.lineWidth = 4;
        this.roundRect(ctx, bx - 6, by - 6, bed.w + 12, bed.h + 12, 14);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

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
      ctx.lineWidth = bed.hoverStatus ? 3 : bed.needsStaff() ? 2 + staffPulse * 1.5 : 2;
      this.roundRect(ctx, bx, by, bed.w, bed.h, 10);
      ctx.fill();
      ctx.stroke();

      // Accepted category badges
      if (bed.acceptedCategories) {
        bed.acceptedCategories.forEach((catKey, idx) => {
          const meta = RESOURCE_CATEGORIES[catKey];
          ctx.fillStyle = meta.color;
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(meta.symbol, bx + 8 + idx * 14, by + bed.h - 8);
        });
      }

      // Label & Status
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bed.label, bx + 8, by - 7);

      ctx.textAlign = 'right';
      const statusLabel = bed.isClosed
        ? 'CLOSED'
        : bed.state === BED_STATE.AVAILABLE
          ? 'OPEN'
          : bed.state === BED_STATE.OCCUPIED
            ? '⚠ NEEDS STAFF'
            : 'ACTIVE';
      ctx.fillStyle = borderColor;
      ctx.fillText(statusLabel, bx + bed.w - 4, by - 7);

      // Clear inside-bed badge when staff is required
      if (bed.needsStaff()) {
        ctx.globalAlpha = 0.75 + staffPulse * 0.25;
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('+ ASSIGN STAFF', bx + bed.w - 8, by + bed.h - 8);
        ctx.globalAlpha = 1;
      }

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
      ctx.arc(s.homeX, s.homeY, 26, 0, Math.PI * 2);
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
      ctx.strokeStyle = s.isShortage
        ? '#f87171'
        : s.state === STAFF_STATE.AVAILABLE
          ? s.color
          : '#64748b';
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
      if (s.isShortage) {
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✕', 0, 1);
      } else {
        ctx.fillRect(-2.5, -7, 5, 14);
        ctx.fillRect(-7, -2.5, 14, 5);
      }

      ctx.globalAlpha = 1;
      ctx.fillStyle = s.isShortage ? '#fca5a5' : '#e2e8f0';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(s.isShortage ? 'SHORTAGE' : s.name, 0, s.radius + 14);

      ctx.restore();
    });
  }

  drawPatients(ctx, patients) {
    const ordered = [...patients].sort((a, b) => Number(a.isDragging) - Number(b.isDragging));
    ordered.forEach((p) => {
      const meta = p.categoryMeta;
      const shakeX = p.shakeTimer > 0 ? Math.sin(p.shakeTimer * 45) * 6 : 0;
      const bobY =
        p.isDragging || p.status === PATIENT_STATUS.PROCESSING ? 0 : Math.sin(p.animTime) * 2;

      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x + shakeX, p.y + bobY);
      ctx.scale(p.scale, p.scale);

      if (p.selected) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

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
        const bh = 6;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw, bh);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(-bw / 2, -p.radius - 12, bw * p.processProgress, bh);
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
    const pulse = 0.7 + 0.3 * Math.sin(game.elapsedTime * 8);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = isWarning ? 'rgba(217, 119, 6, 0.92)' : 'rgba(185, 28, 28, 0.92)';
    this.roundRect(ctx, 430, 238, 380, 28, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${game.hazards.getLabel()} (${Math.ceil(game.hazards.timer)}s)`, 620, 256);
    ctx.restore();
  }

  drawTooltip(ctx, game, pt) {
    const p = game.patients.find((item) => item.containsPoint(pt.x, pt.y));
    if (!p) return;
    const text = `${p.id} • ${p.categoryMeta.label} (${p.status})`;
    ctx.save();
    ctx.font = '600 11px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 16;
    const tx = Math.min(L2_CANVAS_WIDTH - w - 8, Math.max(8, p.x - w / 2));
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
    ctx.fillRect(0, 0, L2_CANVAS_WIDTH, L2_CANVAS_HEIGHT);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — Press Space or Pause to Resume', L2_CANVAS_WIDTH / 2, L2_CANVAS_HEIGHT / 2);
    ctx.restore();
  }

  drawEndOverlay(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.fillRect(0, 0, L2_CANVAS_WIDTH, L2_CANVAS_HEIGHT);

    const isWin = game.gameState === 'won';
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isWin ? '#34d399' : '#f87171';
    ctx.lineWidth = 3;
    this.roundRect(ctx, L2_CANVAS_WIDTH / 2 - 220, L2_CANVAS_HEIGHT / 2 - 80, 440, 160, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isWin ? '#34d399' : '#f87171';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isWin ? 'LEVEL 2 COMPLETE!' : 'LEVEL 2 FAILED',
      L2_CANVAS_WIDTH / 2,
      L2_CANVAS_HEIGHT / 2 - 22
    );

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(game.endReason, L2_CANVAS_WIDTH / 2, L2_CANVAS_HEIGHT / 2 + 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Click "Reset Level" to play again.', L2_CANVAS_WIDTH / 2, L2_CANVAS_HEIGHT / 2 + 44);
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
