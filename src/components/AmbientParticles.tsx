// ============================================================================
// AmbientParticles.tsx – Díszítő háttérrészecskék
// ----------------------------------------------------------------------------
// Fix, kattintást át nem vevő réteg három mélységi szinttel; az egér/ döntés
// enyhe parallaxot ad. Csökkentett mozgás beállításnál nem animál.
// ============================================================================
import { useEffect, useRef, type CSSProperties } from "react";

// Deterministic positions keep the backdrop identical before and after hydration.
// Three depth layers: far (small, slow), mid, near (big, soft, faster parallax).
const LAYERS = [
  { count: 26, size: [3, 4], depth: 18, blur: 0 },
  { count: 18, size: [5, 7], depth: 40, blur: 0.5 },
  { count: 10, size: [8, 11], depth: 80, blur: 1.5 },
];

const layers = LAYERS.map((layer, li) =>
  Array.from({ length: layer.count }, (_, index) => {
    const n = index + li * 31;
    return {
      left: `${(n * 37 + 11) % 100}%`,
      top: `${(n * 61 + 7) % 100}%`,
      "--particle-size": `${layer.size[index % 2]}px`,
      "--particle-blur": `${layer.blur}px`,
      "--particle-duration": `${12 + (n % 9) * 2 - li * 2}s`,
      "--particle-delay": `${-n * 2.3}s`,
    } as CSSProperties;
  }),
);

export function AmbientParticles() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const tick = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      root.style.setProperty("--px", x.toFixed(3));
      root.style.setProperty("--py", (y - window.scrollY / 400).toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    const onPointer = (e: PointerEvent) => {
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 30)) * 0.5;
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 0.5;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, []);

  return (
    <div ref={ref} className="ambient-particles" aria-hidden="true">
      {layers.map((particles, li) => (
        <div
          key={li}
          className="ambient-layer"
          style={{ "--depth": `${LAYERS[li]?.depth ?? 0}px` } as CSSProperties}
        >
          {particles.map((style, index) => (
            <span key={index} className="ambient-particle" style={style} />
          ))}
        </div>
      ))}
    </div>
  );
}
