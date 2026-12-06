import { CHARGE_TYPES } from './nodes.js';

export function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class UIManager {
  constructor(profile, sound, callbacks) {
    this.profile = profile;
    this.sound = sound;
    this.cb = callbacks;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      howto: document.getElementById('screen-howto'),
      settings: document.getElementById('screen-settings'),
      pause: document.getElementById('screen-pause'),
      victory: document.getElementById('screen-victory'),
      gameover: document.getElementById('screen-gameover')
    };

    this.hud = document.getElementById('hud');
    this.dock = document.getElementById('control-dock');
    this.statusBanner = document.getElementById('status-banner');
    this.tutorialToast = document.getElementById('tutorial-toast');

    this.hudLevel = document.getElementById('hud-level');
    this.hudScore = document.getElementById('hud-score');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudDangerPct = document.getElementById('hud-danger-pct');
    this.hudDangerFill = document.getElementById('hud-danger-fill');
    this.hudMarbles = document.getElementById('hud-marbles');
    this.hudShifts = document.getElementById('hud-shifts');
    this.hudShiftsVal = document.getElementById('hud-shifts-val');

    this.dockDialSelector = document.getElementById('dock-dial-selector');
    this.btnLaunch = document.getElementById('btn-launch');
    this.btnMuteHud = document.getElementById('btn-mute-hud');

    this.holdDir = 0; // -1 or +1 when holding dock rotate buttons
    this.bindEvents();
    this.syncSettingsUI();
  }

  bindEvents() {
    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          this.sound.playClick();
          fn();
        });
      }
    };

    click('btn-play', () => this.cb.onPlayCurrent());
    click('btn-levels', () => {
      this.renderLevelGrid();
      this.showScreen('levels');
    });
    click('btn-howto', () => this.showScreen('howto'));
    click('btn-settings', () => this.showScreen('settings'));

    click('btn-levels-back', () => this.showScreen('menu'));
    click('btn-howto-back', () => this.showScreen('menu'));
    click('btn-settings-back', () => this.showScreen('menu'));

    click('btn-pause-hud', () => this.cb.onTogglePause());
    click('btn-restart-hud', () => this.cb.onRestart());
    click('btn-mute-hud', () => this.toggleMute());

    click('btn-resume', () => this.cb.onTogglePause());
    click('btn-pause-restart', () => this.cb.onRestart());
    click('btn-pause-menu', () => this.cb.onGoMenu());

    click('btn-next-level', () => this.cb.onNextLevel());
    click('btn-victory-replay', () => this.cb.onRestart());
    click('btn-victory-menu', () => this.cb.onGoMenu());

    click('btn-retry', () => this.cb.onRestart());
    click('btn-gameover-menu', () => this.cb.onGoMenu());

    click('btn-launch', () => this.cb.onActionSpace());

    // Holdable rotate dock buttons for smooth mouse/touch rotation
    const bindHold = (id, dir) => {
      const el = document.getElementById(id);
      if (!el) return;
      const start = (e) => {
        e.preventDefault();
        this.sound.ensureContext();
        this.holdDir = dir;
      };
      const end = () => {
        if (this.holdDir === dir) this.holdDir = 0;
      };
      el.addEventListener('pointerdown', start);
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };
    bindHold('btn-dial-left', -1);
    bindHold('btn-dial-right', 1);

    // Settings inputs
    const optSound = document.getElementById('opt-sound');
    const optSens = document.getElementById('opt-sensitivity');
    const optGuides = document.getElementById('opt-guides');

    optSound?.addEventListener('change', (e) => {
      this.profile.data.settings.soundEnabled = e.target.checked;
      this.profile.save();
      this.sound.setMuted(!e.target.checked);
      this.updateMuteButton();
    });

    optSens?.addEventListener('input', (e) => {
      this.profile.data.settings.sensitivity = Number(e.target.value) || 1.0;
      this.profile.save();
    });

    optGuides?.addEventListener('change', (e) => {
      this.profile.data.settings.showGuides = e.target.checked;
      this.profile.save();
    });

    click('btn-reset-save', () => {
      this.profile.resetProgress();
      this.refreshMenuProgress();
      this.renderLevelGrid();
      this.showBanner('Saved progress reset.', true);
    });
  }

  toggleMute() {
    const next = !this.profile.data.settings.soundEnabled;
    this.profile.data.settings.soundEnabled = next;
    this.profile.save();
    this.sound.setMuted(!next);
    this.syncSettingsUI();
  }

  syncSettingsUI() {
    const { soundEnabled, sensitivity, showGuides } = this.profile.data.settings;
    const optSound = document.getElementById('opt-sound');
    const optSens = document.getElementById('opt-sensitivity');
    const optGuides = document.getElementById('opt-guides');
    if (optSound) optSound.checked = soundEnabled;
    if (optSens) optSens.value = String(sensitivity);
    if (optGuides) optGuides.checked = showGuides;
    this.sound.setMuted(!soundEnabled);
    this.updateMuteButton();
  }

  updateMuteButton() {
    if (this.btnMuteHud) {
      this.btnMuteHud.textContent = this.profile.data.settings.soundEnabled ? '🔊' : '🔇';
    }
  }

  showScreen(name) {
    Object.values(this.screens).forEach((el) => el?.classList.remove('active'));
    if (name && this.screens[name]) {
      this.screens[name].classList.add('active');
    }
    if (name === 'menu') {
      this.refreshMenuProgress();
    }
  }

  setGameplayVisible(visible) {
    this.hud.classList.toggle('hidden', !visible);
    this.dock.classList.toggle('hidden', !visible);
    if (!visible) {
      this.statusBanner.classList.add('hidden');
      this.tutorialToast.classList.add('hidden');
    }
  }

  refreshMenuProgress() {
    const pill = document.getElementById('menu-progress-pill');
    if (pill) {
      const cleared = this.profile.getClearedCount();
      const total = this.cb.getLevels().length;
      pill.textContent = `Progress: ${cleared} / ${total} Stages Cleared  •  Best Total: ${this.profile.getTotalBestScore()}`;
    }
  }

  renderLevelGrid() {
    const grid = document.getElementById('level-grid');
    if (!grid) return;
    const levels = this.cb.getLevels();
    grid.innerHTML = '';

    for (const lvl of levels) {
      const unlocked = this.profile.isLevelUnlocked(lvl.id);
      const record = this.profile.data.completedLevels[lvl.id];

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card${unlocked ? '' : ' locked'}${record ? ' completed' : ''}`;
      card.disabled = !unlocked;

      card.innerHTML = `
        <div>
          <div class="lvl-top">
            <span class="lvl-num">LEVEL ${lvl.id}</span>
            <span class="lvl-diff">${lvl.difficulty}</span>
          </div>
          <div class="lvl-name">${lvl.name}</div>
          <p class="lvl-desc">${lvl.subtitle}</p>
        </div>
        <div class="lvl-footer">
          <span>${record ? `✅ Best: ${record.bestScore}` : (unlocked ? '▶ Ready' : '🔒 Locked')}</span>
          <span>${record ? formatTime(record.bestTime) : `${lvl.marbles.length} Marble${lvl.marbles.length > 1 ? 's' : ''}`}</span>
        </div>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          this.sound.playClick();
          this.cb.onSelectLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    }
  }

  setupLevelHUD(level, dials, marbles) {
    this.hudLevel.textContent = `LVL ${level.id}`;
    this.hudScore.textContent = '0';
    this.hudTimer.textContent = formatTime(level.timeLimit);

    // Marble destination pips
    this.hudMarbles.innerHTML = '';
    for (const m of marbles) {
      const pip = document.createElement('span');
      pip.className = 'marble-pip';
      pip.dataset.marbleId = m.id;
      const ch = CHARGE_TYPES[m.charge] || CHARGE_TYPES.cyan;
      pip.style.background = ch.color;
      pip.style.boxShadow = `0 0 8px ${ch.glow}`;
      pip.title = `${ch.label} Marble`;
      this.hudMarbles.appendChild(pip);
    }

    // Safe shifts counter (Levels 3 & 4)
    if (level.safeShiftsLimit !== null && level.safeShiftsLimit !== undefined) {
      this.hudShifts.classList.remove('hidden');
      this.hudShiftsVal.textContent = String(level.safeShiftsLimit);
    } else {
      this.hudShifts.classList.add('hidden');
    }

    // Tutorial toast
    if (level.tutorial && level.tutorial.length > 0) {
      this.tutorialToast.innerHTML = level.tutorial.map((line) => `<div>${line}</div>`).join('');
      this.tutorialToast.classList.remove('hidden');
    } else {
      this.tutorialToast.classList.add('hidden');
    }

    this.renderDialSelector(dials, 0);
    this.updateLaunchButton(false);
  }

  renderDialSelector(dials, selectedIdx) {
    this.dockDialSelector.innerHTML = '';
    if (dials.length <= 1) return;
    dials.forEach((d, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dial-pill${idx === selectedIdx ? ' active' : ''}`;
      btn.textContent = d.label;
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.cb.onSelectDial(idx);
      });
      this.dockDialSelector.appendChild(btn);
    });
  }

  updateLaunchButton(released) {
    if (!this.btnLaunch) return;
    this.btnLaunch.textContent = released ? '⚡ Calibration Pulse (Space)' : '▶ Release Marbles (Space)';
  }

  updateHUD(score, timeRemaining, dangerPct, marbles, safeShiftsRemaining) {
    this.hudScore.textContent = String(Math.round(score));
    this.hudTimer.textContent = formatTime(timeRemaining);
    const pct = Math.min(100, Math.max(0, Math.round(dangerPct)));
    this.hudDangerPct.textContent = `${pct}%`;
    this.hudDangerFill.style.width = `${pct}%`;
    this.hudDangerPct.style.color = pct > 75 ? '#ff3b5c' : (pct > 45 ? '#ffb703' : '#00f5d4');

    if (safeShiftsRemaining !== null && safeShiftsRemaining !== undefined) {
      this.hudShiftsVal.textContent = String(Math.max(0, safeShiftsRemaining));
      this.hudShiftsVal.style.color = safeShiftsRemaining <= 2 ? '#ff3b5c' : '#ffe5a8';
    }

    for (const m of marbles) {
      const pip = this.hudMarbles.querySelector(`[data-marble-id="${m.id}"]`);
      if (pip) {
        pip.classList.toggle('done', m.reachedGoal);
      }
    }
  }

  showBanner(text, isInfo = false) {
    if (!text) {
      this.statusBanner.classList.add('hidden');
      return;
    }
    this.statusBanner.textContent = text;
    this.statusBanner.classList.toggle('info', isInfo);
    this.statusBanner.classList.remove('hidden');
  }

  showVictory(level, score, timeTaken, peakDanger, hasNextLevel) {
    const badge = document.getElementById('victory-badge');
    const title = document.getElementById('victory-title');
    const desc = document.getElementById('victory-desc');
    const nextBtn = document.getElementById('btn-next-level');
    const summary = document.getElementById('victory-campaign-summary');

    document.getElementById('victory-score').textContent = String(score);
    document.getElementById('victory-time').textContent = formatTime(timeTaken);
    document.getElementById('victory-danger').textContent = `${Math.round(peakDanger)}%`;

    if (!hasNextLevel) {
      badge.textContent = '🏆 CHROMATIC JUNGLE MASTERED';
      title.textContent = 'All 4 Stages Complete!';
      desc.textContent = 'You calibrated the entire Chromatic Jungle network and outsmarted every camouflage predator!';
      nextBtn.classList.add('hidden');
      summary.classList.remove('hidden');
      summary.innerHTML = `
        <strong>Campaign Complete!</strong><br/>
        Total Best Score Across All 4 Stages: <strong>${this.profile.getTotalBestScore()}</strong><br/>
        Cleared Stages: <strong>${this.profile.getClearedCount()} / ${this.cb.getLevels().length}</strong>
      `;
    } else {
      badge.textContent = `✨ LEVEL ${level.id} CALIBRATED`;
      title.textContent = `${level.name} Cleared!`;
      desc.textContent = 'All marbles safely reached their chromatic ports without triggering predator ambush.';
      nextBtn.classList.remove('hidden');
      summary.classList.add('hidden');
    }

    this.showScreen('victory');
  }

  showGameOver(reason) {
    document.getElementById('gameover-reason').textContent = reason;
    this.showScreen('gameover');
  }
}
