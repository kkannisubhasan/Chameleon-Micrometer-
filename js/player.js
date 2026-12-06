// Player progression, localStorage persistence, settings, and active control state

const STORAGE_KEY = 'pigment_shift_chromatic_jungle_v1';

const DEFAULT_SAVE = {
  unlockedLevel: 1,
  completedLevels: {}, // { [levelId]: { bestScore, bestTime } }
  settings: {
    soundEnabled: true,
    sensitivity: 1.0,
    showGuides: true
  }
};

export class PlayerProfile {
  constructor() {
    this.data = this.load();
    this.selectedDialIndex = 0;
    this.keys = {
      a: false,
      d: false,
      left: false,
      right: false,
      up: false,
      down: false
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
        completedLevels: parsed.completedLevels || {},
        settings: {
          soundEnabled: parsed.settings?.soundEnabled !== undefined ? Boolean(parsed.settings.soundEnabled) : true,
          sensitivity: Number(parsed.settings?.sensitivity) || 1.0,
          showGuides: parsed.settings?.showGuides !== undefined ? Boolean(parsed.settings.showGuides) : true
        }
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully
    }
  }

  resetProgress() {
    const keepSettings = { ...this.data.settings };
    this.data = structuredClone(DEFAULT_SAVE);
    this.data.settings = keepSettings;
    this.save();
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.data.unlockedLevel;
  }

  recordLevelCompletion(levelId, score, timeTakenSec, totalLevels) {
    const prev = this.data.completedLevels[levelId];
    const bestScore = prev ? Math.max(prev.bestScore, score) : score;
    const bestTime = prev ? Math.min(prev.bestTime, timeTakenSec) : timeTakenSec;

    this.data.completedLevels[levelId] = { bestScore, bestTime };
    if (levelId >= this.data.unlockedLevel && levelId < totalLevels) {
      this.data.unlockedLevel = levelId + 1;
    }
    this.save();
  }

  getClearedCount() {
    return Object.keys(this.data.completedLevels).length;
  }

  getTotalBestScore() {
    return Object.values(this.data.completedLevels).reduce((acc, item) => acc + (item.bestScore || 0), 0);
  }
}
