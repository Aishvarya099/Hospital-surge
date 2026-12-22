/**
 * Level 2: Critical Surge — Larger dual-lane emergency arena, multiple allocation zones,
 * tighter resources, and fictional hazard definitions.
 */

export const L2_CANVAS_WIDTH = 1160;
export const L2_CANVAS_HEIGHT = 700;

export const L2_ZONES = {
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
    label: 'ALLOCATION ZONE ALPHA (Type-A ● / Type-B ▲)',
    x: 295,
    y: 20,
    w: 655,
    h: 230,
    fill: '#10262b',
    stroke: '#2dd4bf',
    acceptedCategories: ['BLUE', 'AMBER'],
  },
  zoneBeta: {
    id: 'zoneBeta',
    label: 'ALLOCATION ZONE BETA (Type-B ▲ / Type-C ◆)',
    x: 295,
    y: 265,
    w: 655,
    h: 230,
    fill: '#182136',
    stroke: '#fbbf24',
    acceptedCategories: ['AMBER', 'VIOLET'],
  },
  staffStation: {
    id: 'staffStation',
    label: 'STAFF STATIONS (4 RESPONDERS)',
    x: 295,
    y: 510,
    w: 655,
    h: 170,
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

export const L2_LANE_A_SPAWN = { x: 145, y: 82 };
export const L2_LANE_B_SPAWN = { x: 145, y: 427 };
export const L2_EXIT_POINT = { x: 1055, y: 350 };

export const L2_LANE_A_SLOTS = [
  { id: 'LA-1', x: 80, y: 215 },
  { id: 'LA-2', x: 205, y: 215 },
  { id: 'LA-3', x: 80, y: 285 },
  { id: 'LA-4', x: 205, y: 285 },
];

export const L2_LANE_B_SLOTS = [
  { id: 'LB-1', x: 80, y: 560 },
  { id: 'LB-2', x: 205, y: 560 },
  { id: 'LB-3', x: 80, y: 635 },
  { id: 'LB-4', x: 205, y: 635 },
];

export const L2_BED_DEFINITIONS = [
  {
    id: 'L2-A1',
    label: 'Alpha 01',
    zoneId: 'zoneAlpha',
    acceptedCategories: ['BLUE', 'AMBER'],
    x: 410,
    y: 135,
    w: 140,
    h: 84,
  },
  {
    id: 'L2-A2',
    label: 'Alpha 02',
    zoneId: 'zoneAlpha',
    acceptedCategories: ['BLUE', 'AMBER'],
    x: 620,
    y: 135,
    w: 140,
    h: 84,
  },
  {
    id: 'L2-A3',
    label: 'Alpha 03',
    zoneId: 'zoneAlpha',
    acceptedCategories: ['BLUE', 'AMBER'],
    x: 830,
    y: 135,
    w: 140,
    h: 84,
  },
  {
    id: 'L2-B1',
    label: 'Beta 01',
    zoneId: 'zoneBeta',
    acceptedCategories: ['AMBER', 'VIOLET'],
    x: 410,
    y: 380,
    w: 140,
    h: 84,
  },
  {
    id: 'L2-B2',
    label: 'Beta 02',
    zoneId: 'zoneBeta',
    acceptedCategories: ['AMBER', 'VIOLET'],
    x: 620,
    y: 380,
    w: 140,
    h: 84,
  },
  {
    id: 'L2-B3',
    label: 'Beta 03',
    zoneId: 'zoneBeta',
    acceptedCategories: ['AMBER', 'VIOLET'],
    x: 830,
    y: 380,
    w: 140,
    h: 84,
  },
];

export const L2_STAFF_DEFINITIONS = [
  { id: 'L2-STF-1', name: 'Staff 01', role: 'Responder', x: 380, y: 595, color: '#34d399' },
  { id: 'L2-STF-2', name: 'Staff 02', role: 'Responder', x: 540, y: 595, color: '#22d3ee' },
  { id: 'L2-STF-3', name: 'Staff 03', role: 'Responder', x: 700, y: 595, color: '#a78bfa' },
  { id: 'L2-STF-4', name: 'Staff 04', role: 'Responder', x: 860, y: 595, color: '#f472b6' },
];

export const HAZARD_TYPES = {
  LANE_CONGESTION: 'LANE_CONGESTION',
  RESOURCE_SHORTAGE: 'RESOURCE_SHORTAGE',
  SURGE_WAVE: 'SURGE_WAVE',
  ZONE_CLOSURE: 'ZONE_CLOSURE',
};

export const LEVEL2_SETTINGS = {
  durationSec: 150,
  targetAllocations: 12,
  maxMistakes: 3,
  baseLaneAInterval: 5.2,
  baseLaneBInterval: 5.6,
  minLaneInterval: 3.0,
  hazardCooldownSec: 8.5,
  hazardWarningSec: 2.5,
  hazardDurationSec: 7.0,
};
