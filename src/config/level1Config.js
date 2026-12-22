/**
 * Level 1: Emergency Basics — Scene layout, zones, and fictional resource categories.
 * Purely fictional resource-management configuration (no real clinical triage rules).
 */

export const CANVAS_WIDTH = 1040;
export const CANVAS_HEIGHT = 640;

/**
 * Fictional resource requirement categories for Level 1.
 * Patients carry a category token; matching or general allocation is handled
 * purely as a game resource-matching mechanic.
 */
export const RESOURCE_CATEGORIES = {
  BLUE: {
    id: 'BLUE',
    label: 'Type-A',
    color: '#38bdf8',
    bg: '#0c4a6e',
    symbol: '●',
    processDuration: 4.5,
  },
  AMBER: {
    id: 'AMBER',
    label: 'Type-B',
    color: '#fbbf24',
    bg: '#78350f',
    symbol: '▲',
    processDuration: 5.5,
  },
  VIOLET: {
    id: 'VIOLET',
    label: 'Type-C',
    color: '#c084fc',
    bg: '#4c1d95',
    symbol: '◆',
    processDuration: 6.0,
  },
};

export const CATEGORY_KEYS = Object.keys(RESOURCE_CATEGORIES);

/**
 * 2D Top-Down Emergency Department Zones
 */
export const ZONES = {
  intake: {
    id: 'intake',
    label: 'EMERGENCY INTAKE',
    x: 20,
    y: 20,
    w: 170,
    h: 190,
    fill: '#132a3e',
    stroke: '#38bdf8',
  },
  reception: {
    id: 'reception',
    label: 'HOSPITAL RECEPTION',
    x: 20,
    y: 225,
    w: 170,
    h: 165,
    fill: '#172536',
    stroke: '#60a5fa',
  },
  waiting: {
    id: 'waiting',
    label: 'PATIENT WAITING AREA',
    x: 20,
    y: 405,
    w: 290,
    h: 215,
    fill: '#1a2234',
    stroke: '#818cf8',
  },
  allocation: {
    id: 'allocation',
    label: 'RESOURCE ALLOCATION AREA',
    x: 330,
    y: 20,
    w: 500,
    h: 385,
    fill: '#11262b',
    stroke: '#2dd4bf',
  },
  staffStation: {
    id: 'staffStation',
    label: 'STAFF STATIONS',
    x: 330,
    y: 420,
    w: 500,
    h: 200,
    fill: '#1d2432',
    stroke: '#a78bfa',
  },
  exit: {
    id: 'exit',
    label: 'EXIT / COMPLETION',
    x: 850,
    y: 20,
    w: 170,
    h: 600,
    fill: '#112921',
    stroke: '#34d399',
  },
};

export const INTAKE_SPAWN_POINT = { x: 105, y: 115 };
export const RECEPTION_WAYPOINT = { x: 105, y: 305 };
export const EXIT_TARGET_POINT = { x: 935, y: 320 };

/**
 * Waiting area slots (max 6 waiting patients in Level 1)
 */
export const WAITING_SLOTS = [
  { id: 'W-1', x: 75, y: 475 },
  { id: 'W-2', x: 165, y: 475 },
  { id: 'W-3', x: 255, y: 475 },
  { id: 'W-4', x: 75, y: 560 },
  { id: 'W-5', x: 165, y: 560 },
  { id: 'W-6', x: 255, y: 560 },
];

/**
 * Available hospital beds inside the Resource Allocation Area
 */
export const BED_DEFINITIONS = [
  { id: 'BED-1', label: 'Bed 01', x: 425, y: 130, w: 120, h: 78 },
  { id: 'BED-2', label: 'Bed 02', x: 580, y: 130, w: 120, h: 78 },
  { id: 'BED-3', label: 'Bed 03', x: 735, y: 130, w: 120, h: 78 },
  { id: 'BED-4', label: 'Bed 04', x: 425, y: 275, w: 120, h: 78 },
  { id: 'BED-5', label: 'Bed 05', x: 580, y: 275, w: 120, h: 78 },
  { id: 'BED-6', label: 'Bed 06', x: 735, y: 275, w: 120, h: 78 },
];

/**
 * Staff station slots
 */
export const STAFF_DEFINITIONS = [
  { id: 'STF-1', name: 'Staff A', role: 'Support', x: 410, y: 525, color: '#34d399' },
  { id: 'STF-2', name: 'Staff B', role: 'Support', x: 525, y: 525, color: '#22d3ee' },
  { id: 'STF-3', name: 'Staff C', role: 'Support', x: 640, y: 525, color: '#a78bfa' },
  { id: 'STF-4', name: 'Staff D', role: 'Support', x: 755, y: 525, color: '#f472b6' },
];

export const GAME_CONFIG = {
  spawnIntervalSec: 4.5,
  initialPatients: 2,
  maxWaitingPatients: WAITING_SLOTS.length,
  bedCooldownSec: 1.0,
};
