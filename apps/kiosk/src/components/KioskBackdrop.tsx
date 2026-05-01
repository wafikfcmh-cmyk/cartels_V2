const BUBBLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${6 + ((i * 7) % 88)}%`,
  delay: `${(i % 6) * 0.9}s`,
  duration: `${9 + (i % 5) * 2}s`,
  size: `${14 + (i % 4) * 10}px`,
}));

const FISH = [
  { id: 1, left: "-10%", top: "22%", delay: "0s", duration: "34s", scale: 1.1, depth: "is-near" },
  { id: 2, left: "-16%", top: "38%", delay: "9s", duration: "42s", scale: 0.82, depth: "is-far" },
  { id: 3, left: "-12%", top: "58%", delay: "18s", duration: "39s", scale: 0.94, depth: "is-mid" },
  { id: 4, left: "-14%", top: "70%", delay: "6s", duration: "46s", scale: 0.76, depth: "is-far" },
];

const PLANKTON = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${4 + ((i * 5) % 92)}%`,
  top: `${10 + ((i * 11) % 78)}%`,
  delay: `${(i % 7) * 0.7}s`,
  duration: `${12 + (i % 6) * 3}s`,
  size: `${2 + (i % 3) * 2}px`,
}));

export default function KioskBackdrop() {
  return (
    <div aria-hidden="true" className="kiosk-backdrop">
      <div className="kiosk-backdrop__curtain kiosk-backdrop__curtain--one" />
      <div className="kiosk-backdrop__curtain kiosk-backdrop__curtain--two" />
      <div className="kiosk-backdrop__glow kiosk-backdrop__glow--left" />
      <div className="kiosk-backdrop__glow kiosk-backdrop__glow--right" />
      <div className="kiosk-backdrop__sunbeam" />
      <div className="kiosk-backdrop__caustics" />
      <div className="kiosk-backdrop__mist" />
      <div className="kiosk-backdrop__surface" />
      <div className="kiosk-backdrop__school">
        {FISH.map((fish) => (
          <span
            key={fish.id}
            className={`kiosk-backdrop__fish ${fish.depth}`}
            style={
              {
                left: fish.left,
                top: fish.top,
                animationDelay: fish.delay,
                animationDuration: fish.duration,
                ["--fish-scale" as string]: fish.scale,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="kiosk-backdrop__plankton">
        {PLANKTON.map((particle) => (
          <span
            key={particle.id}
            className="kiosk-backdrop__particle"
            style={
              {
                left: particle.left,
                top: particle.top,
                width: particle.size,
                height: particle.size,
                animationDelay: particle.delay,
                animationDuration: particle.duration,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="kiosk-backdrop__wave kiosk-backdrop__wave--one" />
      <div className="kiosk-backdrop__wave kiosk-backdrop__wave--two" />
      <div className="kiosk-backdrop__reef" />
      <div className="kiosk-backdrop__bubbles">
        {BUBBLES.map((bubble) => (
          <span
            key={bubble.id}
            className="kiosk-backdrop__bubble"
            style={
              {
                left: bubble.left,
                animationDelay: bubble.delay,
                animationDuration: bubble.duration,
                width: bubble.size,
                height: bubble.size,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
