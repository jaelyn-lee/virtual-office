// 음원 파일 없이 소리를 합성한다 (저작권 걱정 없음). 장소 설정의 ambient·sounds 이름으로 고른다.
export function createSound() {
  let ctx = null, master = null, ambient = null, on = false, musicActive = false;

  function ensure() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  function updateGain() {
    if (master) master.gain.setTargetAtTime(on && !musicActive ? 0.8 : 0, ctx.currentTime, 0.08);
  }

  // 배경 소리: birds(새 지저귐) — 음악을 듣는 동안에는 자동으로 음소거.
  const AMBIENT = {
    birds() {
      function chirp() {
        if (on && !musicActive && ctx.state === 'running') {
          const t = ctx.currentTime;
          const base = 1800 + Math.random() * 1400;
          for (let i = 0; i < 3; i++) {
            const oscillator = ctx.createOscillator(), gain = ctx.createGain();
            const start = t + i * 0.18;
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(base, start);
            oscillator.frequency.exponentialRampToValueAtTime(base * 1.5, start + 0.06);
            oscillator.frequency.exponentialRampToValueAtTime(base * 0.85, start + 0.14);
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.045, start + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
            oscillator.connect(gain).connect(master);
            oscillator.start(start); oscillator.stop(start + 0.16);
            oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
          }
        }
        setTimeout(chirp, 2200 + Math.random() * 3800);
      }
      chirp();
    },
  };

  // 짧은 효과음
  const FX = {
    moktak() { // 목탁: 짧게 떨어지는 나무 소리
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.12);
      g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
    },
    bell() { // 풍경·종: 배음 여러 개가 길게 남는다
      const t = ctx.currentTime;
      for (const [hz, a] of [[523, 0.25], [1046, 0.12], [1569, 0.07], [2637, 0.04]]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = hz; g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
        o.connect(g).connect(master); o.start(t); o.stop(t + 3.6);
      }
    },
    bead() { // 염주알 딸깍
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = 'triangle'; o.frequency.value = 1800;
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g).connect(master); o.start(t); o.stop(t + 0.06);
    },
    chime() { // 맑은 두 음
      const t = ctx.currentTime;
      [784, 1175].forEach((hz, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.18;
        o.frequency.value = hz; g.gain.setValueAtTime(0.18, s); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
        o.connect(g).connect(master); o.start(s); o.stop(s + 1.7);
      });
    },
  };

  return {
    get on() { return on; },
    setMusicActive(active) { musicActive = Boolean(active); updateGain(); },
    toggle(ambientName) {
      ensure();
      on = !on;
      if (ctx.state === 'suspended') ctx.resume();
      if (on && !ambient) { ambient = ambientName; (AMBIENT[ambientName] || AMBIENT.birds)(); }
      updateGain();
      return on;
    },
    play(name) { if (on && FX[name]) FX[name](); },
  };
}
