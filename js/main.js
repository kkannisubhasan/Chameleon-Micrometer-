import { LEVELS } from './levels.js';
import { SoundManager } from './audio.js';
import { PlayerProfile } from './player.js';
import { UIManager } from './ui.js';
import { PigmentShiftGame } from './game.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const profile = new PlayerProfile();
  const sound = new SoundManager();

  let game = null;

  const ui = new UIManager(profile, sound, {
    getLevels: () => LEVELS,
    onPlayCurrent: () => {
      const targetId = Math.min(profile.data.unlockedLevel, LEVELS.length);
      game.loadLevel(targetId);
    },
    onSelectLevel: (levelId) => game.loadLevel(levelId),
    onRestart: () => game.restartLevel(),
    onTogglePause: () => game.togglePause(),
    onGoMenu: () => game.goToMainMenu(),
    onNextLevel: () => game.playNextLevel(),
    onSelectDial: (idx) => game.selectDial(idx),
    onActionSpace: () => game.releaseOrPulse()
  });

  game = new PigmentShiftGame(canvas, profile, sound, ui);
  ui.refreshMenuProgress();
  ui.showScreen('menu');
  game.startLoop();
});
