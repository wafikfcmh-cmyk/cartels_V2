let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!audioCtx) audioCtx = new AudioContext();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Short pleasant / dull tones — autoplay policies may block until user gesture. */
export function playQuizFeedback(kind: "success" | "error") {
  const c = getCtx();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = kind === "success" ? "sine" : "triangle";
  o.frequency.value = kind === "success" ? 784 : 185;
  g.gain.setValueAtTime(0.055, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.008, c.currentTime + (kind === "success" ? 0.35 : 0.22));
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + (kind === "success" ? 0.38 : 0.25));
}

/** Extra « applause » burst on perfect score */
export function playQuizCelebration() {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;
  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, now + i * 0.06);
    g.gain.linearRampToValueAtTime(0.06, now + i * 0.06 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.06 + 0.28);
    o.connect(g);
    g.connect(c.destination);
    o.start(now + i * 0.06);
    o.stop(now + i * 0.06 + 0.3);
  });
}
