/**
 * Level 3: Surge Overload — Dual-lane intake, 3 specialized allocation zones,
 * 5 staff responders, and high-tempo hazard pressure.
 */

export const L3_CANVAS_WIDTH = 1160;
export const L3_CANVAS_HEIGHT = 700;

export const L3_ZONES = {
  intakeA: {
    id: 'intakeA',
    label: 'LANE A: NORTH INTAKE',
    x: 20,
    y: 20,
    w: 250,
    h: 120,
    fill: '#132a3e',
    stroke: '#38bdf8',
  },
  waitingA: {
    id: 'waitingA',
    label: 'LANE A QUEUE',
    x: 20,
    y: 155,
    w: 250,
    h: 175,
    fill: '#1a2234',
    stroke: '#60a5fa',
  },
  intakeB: {
    id: 'intakeB',
    label: 'LANE B: SOUTH INTAKE',
    x: 20,
    y: 365,
    w: 250,
    h: 120,
    fill: '#231b38',
    stroke: '#c084fc',
  },
  waitingB: {
    id: 'waitingB',
    label: 'LANE B QUEUE',
    x: 20,
    y: 500,
    w: 250,
    h: 180,
    fill: '#1d1c33',
    stroke: '#a78bfa',
  },
  zoneAlpha: {
    id: 'zoneAlpha',
    label: 'ZONE ALPHA (Type-A ●)',
    x: 295,
    y: 20,
    w: 655,
    h: 150,
    fill: '#10262b',
    stroke: '#38bdf8',
    acceptedCategories: ['BLUE'],
  },
  zoneBeta: {
    id: 'zoneBeta',
    label: 'ZONE BETA (Type-B ▲)',
    x: 295,
    y: 185,
    w: 655,
    h: 150,
    fill: '#1d1f2b',
    stroke: '#fbbf24',
    acceptedCategories: ['AMBER'],
  },
  zoneGamma: {
    id: 'zoneGamma',
    label: 'ZONE GAMMA (Type-C ◆)',
    x: 295,
    y: 350,
    w: 655,
    h: 150,
    fill: '#211936',
    stroke: '#c084fc',
    acceptedCategories: ['VIOLET'],
  },
  staffStation: {
    id: 'staffStation',
    label: 'STAFF STATIONS (5 RESPONDERS)',
    x: 295,
    y: 515,
    w: 655,
    h: 165,
    fill: '#1c2331',
    stroke: '#a78bfa',
  },
  exit: {
    id: 'exit',
    label: 'EXIT / DISCHARGE',
    x: 970,
    y: 20,
    w: 170,
    h: 660,
    fill: '#112921',
    stroke: '#34d399',
  },
};

export const L3_LANE_A_SPAWN = { x: 145, y: 82 };
export const L3_LANE_B_SPAWN = { x: 145, y: 427 };
export const L3_EXIT_POINT = { x: 1055, y: 350 };

export const L3_LANE_A_SLOTS = [
  { id: 'L3A-1', x: 80, y: 215 },
  { id: 'L3A-2', x: 205, y: 215 },
  { id: 'L3A-3', x: 80, y: 285 },
  { id: 'L3A-4', x: 205, y: 285 },
];

export const L3_LANE_B_SLOTS = [
  { id: 'L3B-1', x: 80, y: 560 },
  { id: 'L3B-2', x: 205, y: 560 },
  { id: 'L3B-3', x: 80, y: 635 },
  { id: 'L3B-4', x: 205, y: 635 },
];

export const L3_BED_DEFINITIONS = [
  { id: 'L3-A1', label: 'Alpha 01', zoneId: 'zoneAlpha', acceptedCategories: ['BLUE'], x: 470, y: 102, w: 170, h: 72 },
  { id: 'L3-A2', label: 'Alpha 02', zoneId: 'zoneAlpha', acceptedCategories: ['BLUE'], x: 760, y: 102, w: 170, h: 72 },
  { id: 'L3-B1', label: 'Beta 01', zoneId: 'zoneBeta', acceptedCategories: ['AMBER'], x: 470, y: 267, w: 170, h: 72 },
  { id: 'L3-B2', label: 'Beta 02', zoneId: 'zoneBeta', acceptedCategories: ['AMBER'], x: 760, y: 267, w: 170, h: 72 },
  { id: 'L3-G1', label: 'Gamma 01', zoneId: 'zoneGamma', acceptedCategories: ['VIOLET'], x: 470, y: 432, w: 170, h: 72 },
  { id: 'L3-G2', label: 'Gamma 02', zoneId: 'zoneGamma', acceptedCategories: ['VIOLET'], x: 760, y: 432, w: 170, h: 72 },
];

export const L3_STAFF_DEFINITIONS = [
  { id: 'L3-STF-1', name: 'Staff 01', role: 'Responder', x: 365, y: 598, color: '#34d399' },
  { id: 'L3-STF-2', name: 'Staff 02', role: 'Responder', x: 495, y: 598, color: '#22d3ee' },
  { id: 'L3-STF-3', name: 'Staff 03', role: 'Responder', x: 625, y: 598, color: '#a78bfa' },
  { id: 'L3-STF-4', name: 'Staff 04', role: 'Responder', x: 755, y: 598, color: '#f472b6' },
  { id: 'L3-STF-5', name: 'Staff 05', role: 'Responder', x: 885, y: 598, color: '#fbbf24' },
];

export const LEVEL3_SETTINGS = {
  durationSec: 180,
  targetAllocations: 18,
  baseLaneAInterval: 4.8,
  baseLaneBInterval: 5.1,
  minLaneInterval: 2.8,
};
