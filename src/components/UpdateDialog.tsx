// ============================================================================
// UpdateDialog.tsx – Appon belüli frissítés (csak Android APK)
// ----------------------------------------------------------------------------
// Induláskor és előtérbe lépéskor (max. 10 percenként) megnézi a GitHub legújabb
// kiadását; ha az APK build-száma nagyobb a telepítettnél, felajánlja a frissítést.
// A letöltést és telepítést a natív héj végzi (native/MainActivity.java).
// Részek: típusok · pickUpdate (kiadás kiválasztása) · describe (állapotszöveg)
//         · UpdateDialog (keresés, felugró ablak).
// ============================================================================
import { useEffect, useRef, useState } from "react";

/** A natív héj (native/MainActivity.java) által adott híd: window.AndroidUpdater */
type Native = { currentBuild: () => number; repo: () => string; download: (url: string) => void };
type UpdateState = "PROGRESS" | "PERMISSION" | "INSTALLING" | "ERROR";
type Release = { tag_name?: string; name?: string; assets?: { name: string; browser_download_url: string }[] };
type Update = { build: number; name: string; url: string };

// --- Beállítások és segédfüggvények -------------------------------------------
const LOOK_EVERY = 10 * 60 * 1000;
const native = () => (window as unknown as { AndroidUpdater?: Native }).AndroidUpdater;

/** A címke végén lévő szám az APK versionCode-ja (v1.0.0-42 → 42; a régi build-…-42 formát is érti). */
function pickUpdate(rel: Release, current: number, repo: string): Update | null {
  const build = Number(/-(\d+)$/.exec(rel.tag_name ?? "")?.[1]);
  const apk = (rel.assets ?? []).find((a) => a.name.toLowerCase().endsWith(".apk"));
  if (!Number.isFinite(build) || !apk || build <= current) return null;
  if (!apk.browser_download_url.startsWith(`https://github.com/${repo}/releases/download/`)) return null;
  return { build, name: rel.name ?? rel.tag_name ?? "", url: apk.browser_download_url };
}

function describe(state: UpdateState, percent: number, message: string) {
  switch (state) {
    case "PROGRESS": return `Letöltés… ${percent}%`;
    case "PERMISSION": return "Engedélyezd a telepítést ennél az appnál, majd lépj vissza.";
    case "INSTALLING": return "Letöltve. Hagyd jóvá a telepítést.";
    default: return "A frissítés nem sikerült" + (message ? `: ${message}` : ".");
  }
}

// --- Felugró ablak -----------------------------------------------------------------
/** Appon belüli frissítés (csak az Android APK-ban): induláskor és előtérbe lépéskor, legfeljebb 10 percenként keres. */
export function UpdateDialog() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [status, setStatus] = useState("");
  const [pct, setPct] = useState(0);
  const lastLook = useRef(0);

  useEffect(() => {
    const bridge = native();
    if (!bridge) return;
    const repo = bridge.repo();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return;
    const look = () => {
      if (!navigator.onLine || Date.now() - lastLook.current < LOOK_EVERY) return;
      lastLook.current = Date.now();
      fetch(`https://api.github.com/repos/${repo}/releases/latest`)
        .then((r) => (r.ok ? r.json() : null))
        .then((rel: Release | null) => { const u = rel && pickUpdate(rel, bridge.currentBuild(), repo); if (u) setUpdate(u); })
        .catch(() => {});
    };
    (window as unknown as { __onUpdateEvent?: (s: UpdateState, p: number, m: string) => void }).__onUpdateEvent = (s, p, m) => {
      setPct(p);
      setStatus(describe(s, p, m));
    };
    look();
    const onVisible = () => { if (document.visibilityState === "visible") look(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (!update) return null;
  const busy = status.startsWith("Letöltés");
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-6" role="dialog" aria-modal="true" aria-labelledby="update-title">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#16121f] p-5 text-card-foreground shadow-2xl">
        <h2 id="update-title" className="text-lg font-semibold">Új frissítés elérhető</h2>
        <p className="mt-1 text-sm text-muted-foreground">{status || update.name}</p>
        {busy && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct}%` }} />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => { setUpdate(null); setStatus(""); }} disabled={busy} className="rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground disabled:opacity-50">
            Később
          </button>
          <button
            disabled={busy}
            onClick={() => { setPct(0); setStatus("Letöltés… 0%"); native()?.download(update.url); }}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {status && !busy ? "Újra" : "Letöltés"}
          </button>
        </div>
      </div>
    </div>
  );
}
