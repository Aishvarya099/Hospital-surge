const STORAGE_KEY = 'g0995_hospital_surge_highscores_v1';

/**
 * Safe localStorage wrapper for persisting high scores per level.
 */
export class ScoreStorage {
  constructor(storage = typeof window !== 'undefined' ? window.localStorage : null) {
    this.storage = storage;
  }

  getAll() {
    if (!this.storage) return { level1: 0, level2: 0, level3: 0 };
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return { level1: 0, level2: 0, level3: 0 };
      const parsed = JSON.parse(raw);
      return {
        level1: Number(parsed.level1) || 0,
        level2: Number(parsed.level2) || 0,
        level3: Number(parsed.level3) || 0,
      };
    } catch {
      return { level1: 0, level2: 0, level3: 0 };
    }
  }

  getBest(levelKey) {
    return this.getAll()[levelKey] || 0;
  }

  saveIfBest(levelKey, score) {
    const all = this.getAll();
    const current = all[levelKey] || 0;
    if (score > current) {
      all[levelKey] = score;
      if (this.storage) {
        try {
          this.storage.setItem(STORAGE_KEY, JSON.stringify(all));
        } catch {
          // Ignore storage quota errors
        }
      }
      return { isNewBest: true, best: score };
    }
    return { isNewBest: false, best: current };
  }
}
