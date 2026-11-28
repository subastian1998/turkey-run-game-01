// The DOM HUD and screens. The 3D scene is the world; every word the
// player reads — score, distance, lives, farmer gap, banners, title and end
// screens — is crisp DOM text, so it stays readable when a screenshot is
// shrunk to a contact sheet.
export function createHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    hud: $('hud'),
    score: $('hud-score'),
    best: $('hud-best'),
    stage: $('hud-stage'),
    distanceFill: $('hud-distance-fill'),
    distanceText: $('hud-distance-text'),
    lives: $('hud-lives'),
    farmerGap: $('hud-farmer-gap'),
    farmerBar: $('hud-farmer-bar'),
    banner: $('hud-banner'),
    combo: $('hud-combo'),
    flash: $('hud-flash'),
    title: $('screen-title'),
    titleBest: $('title-best'),
    end: $('screen-end'),
    endTitle: $('end-title'),
    endStory: $('end-story'),
    endStats: $('end-stats'),
    pause: $('screen-pause'),
    muteBtn: $('btn-mute'),
  };
  let bannerTimer = 0;

  function show(element) {
    element.classList.remove('hidden');
  }
  function hide(element) {
    element.classList.add('hidden');
  }

  return {
    showTitle(best) {
      hide(els.hud);
      hide(els.end);
      hide(els.pause);
      show(els.title);
      els.titleBest.textContent = best > 0 ? `Best score: ${best}` : 'First run — good luck, turkey!';
    },
    showPlay() {
      hide(els.title);
      hide(els.end);
      hide(els.pause);
      show(els.hud);
    },
    showPause() {
      show(els.pause);
    },
    hidePause() {
      hide(els.pause);
    },
    hideScreens() {
      hide(els.title);
      hide(els.end);
      hide(els.pause);
    },
    showEnd({ escaped, score, distance, corn, goldCorn, best }) {
      hide(els.title);
      hide(els.pause);
      hide(els.hud);
      show(els.end);
      els.endTitle.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
      els.endTitle.className = escaped ? 'escaped' : 'caught';
      els.endStory.textContent = escaped
        ? 'You slipped through the forest gate — no Thanksgiving dinner today!'
        : 'The farmer got you… but every turkey deserves a second run.';
      els.endStats.innerHTML =
        `<div><span>Score</span><b>${score}</b></div>` +
        `<div><span>Distance</span><b>${Math.floor(distance)} m</b></div>` +
        `<div><span>Corn</span><b>${corn} (+${goldCorn} golden)</b></div>` +
        `<div><span>Best</span><b>${best}</b></div>`;
    },
    setScore(score, best) {
      els.score.textContent = String(score);
      els.best.textContent = `BEST ${best}`;
    },
    setStage(name) {
      els.stage.textContent = name;
    },
    /** Combo chain badge: shows from x2 up, pops on each pickup. */
    setCombo(combo) {
      if (combo >= 2) {
        els.combo.textContent = `🔥 COMBO x${combo}`;
        show(els.combo);
        els.combo.classList.remove('pop');
        void els.combo.offsetWidth; // restart the CSS pop animation
        els.combo.classList.add('pop');
      } else {
        hide(els.combo);
      }
    },
    setDistance(distance, goal) {
      const pct = Math.max(0, Math.min(100, (distance / goal) * 100));
      els.distanceFill.style.width = `${pct}%`;
      els.distanceText.textContent = `${Math.floor(distance)} / ${goal} m to freedom`;
    },
    setLives(lives) {
      els.lives.textContent = '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(Math.max(0, 3 - lives));
      els.lives.classList.toggle('low', lives === 1);
    },
    setFarmerGap(gap, maxGap) {
      els.farmerGap.textContent = gap <= 0.01 ? 'CAUGHT!' : `FARMER ${gap.toFixed(1)} m`;
      els.farmerBar.style.width = `${Math.max(0, Math.min(100, (gap / maxGap) * 100))}%`;
      els.farmerBar.classList.toggle('danger', gap <= 5);
    },
    banner(text, ms = 1400) {
      els.banner.textContent = text;
      show(els.banner);
      window.clearTimeout(bannerTimer);
      bannerTimer = window.setTimeout(() => hide(els.banner), ms);
    },
    clearMessage() {
      hide(els.banner);
    },
    flash() {
      els.flash.classList.remove('go');
      void els.flash.offsetWidth; // restart the CSS animation
      els.flash.classList.add('go');
    },
    setMuted(muted) {
      els.muteBtn.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
    },
    onMuteClick(fn) { els.muteBtn.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); },
    onStartClick(fn) {
      document.querySelectorAll('[data-start]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }));
    },
    onRestartClick(fn) {
      document.querySelectorAll('[data-restart]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }));
    },
    onLaneClick(fn) {
      document.querySelectorAll('[data-lane]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(Number(b.dataset.lane)); }));
    },
    onJumpClick(fn) {
      document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }));
    },
    onHideClick(fn) {
      document.querySelectorAll('[data-hide]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }));
    },
  };
}
