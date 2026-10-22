import type { CSSProperties } from "react";

// Deterministic positions keep the backdrop identical before and after hydration.
const particles = Array.from({ length: 48 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  top: `${(index * 61 + 7) % 100}%`,
  "--particle-size": `${index % 5 === 0 ? 3 : 2}px`,
  "--particle-duration": `${24 + (index % 9) * 3}s`,
  "--particle-delay": `${-index * 2.7}s`,
}) as CSSProperties);

export function AmbientParticles() {
  return (
    <div className="ambient-particles" aria-hidden="true">
      {particles.map((style, index) => (
        <span key={index} className="ambient-particle" style={style} />
      ))}
    </div>
  );
}