<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Verzió: 1.0.0 (`package.json` version → APK versionName / iOS CFBundleShortVersionString; `src/lib/version.ts` → fejléc). Kiadási címke: `v<verzió>-<versionCode>`, a frissítő a végén lévő számot hasonlítja.
- Minden forrásfájl elején magyar fejléc (mire való, részek), a fájlokon belül `// --- … ---` szakaszjelölők.
- A natív héj (`native/MainActivity.java`) a vissza gombot a WebView előzményeire irányítja: a Tartály nézet `history.pushState`-tel nyílik, így a vissza gomb bezárja.

- Every tab popup is a `TabPanel` (src/components/TabPanel.tsx): the trigger stays on the board, the panel is portaled to body as `fixed`, board-wide, placed by `placePanel` inside the safe visual viewport (lower-half tabs open upward, upper-half downward, flip only if the other side fits, otherwise cap height and scroll). Only one tab is open at a time; tabs close on drag start, and the DragOverlay copy renders inside `PreviewContext` so it never opens a panel or steals refs. Panel events stop propagation so they never start a block drag.

- Keep each calculator field and control as its own SortableBoard block with no forced column spans; this allows independent placement in either column. Migrate legacy saved block IDs when the block list changes.
- Use compatible row-based live drag placement; DragOverlay follows the destination width and preserves the pointer anchor, while translation-only layout animations avoid stretching content. Focus only scales fields (no column spans).
- Retarget layout animations from current visual rectangles and apply immediate placement with side-zone hysteresis using settled rectangles; this keeps row movement dynamic without boundary flicker.
- Animate neighboring surfaces' real width and height with the same timing as the drag overlay, capturing in-flight dimensions before retargeting; this synchronizes resizing without scaling text.
- Hidden blocks (dropped on the bottom trash zone) persist in localStorage; the reset block is undeletable and restores everything.
- Keep deletion-zone eligibility and dwell cancellation in a browser-safe gate shared with tests; disabled deletion zones must not participate in drag collisions.
- Render blocks as stable keyed siblings in a six-track grid with row-derived placement; regrouping must never remount the touch sensor's source node or interrupt a held drag.
- Share paired drag-resize timing and easing across surfaces and overlay, and render ambient lighting on a fixed noninteractive layer; resizing must not move the glass background.
- Render decorative particles in a fixed, pointer-transparent backdrop with deterministic positions and reduced-motion support so they never interfere with calculator interaction or hydration.
- Native APK/IPA builds use vite.native.config.ts (static offline SPA, no Lovable packages) and the manual GitHub Actions workflow in .github/workflows/mobile.yml; the web preview keeps vite.config.ts.
- Native Android draws edge-to-edge with transparent system bars; the workflow-patched MainActivity pushes real bar insets into --native-* CSS vars that feed .app-shell safe-area padding, so content stays below the bars while the background shows through. Release APKs are signed with the committed resources/signing key so updates install over the existing app.
- A „Tartály” blokk (`tank`) a felsősáv kompakt füle a termék és az előzmények mellett (egy sorban max. 3 kompakt blokk). Az adatok a `src/lib/tank.ts` `TANKS` listájában vannak (jelenleg Hetény RHD10 (01304), Várpalota: 25m³Gázolaj (2/go), 50m³Gázolaj (3/0251509), 25m³Benzin (1); FLF BG: HT 53-84 10m³ (329530) és HT 21-00 10m³ (219464) tartálygépjárművek; a HT 21-00 Hetényben is szerepel (külön id, közös táblázat); a várpalotai lenyíló listában csak a tartálynevek látszanak; a `product` mező a tartály kiválasztásakor átállítja a Termék blokkot; új tartály egy `makeTank(...)` sorral és a táblázatával vehető fel, a Tartály panel a `site` mező szerint telephely-fülekre (`SITES`) oszlik, a telephely tartályai lenyíló listában vannak; a mentés (`suruseg-atszamito-last`) `tankId`, `siteTank` (telephelyenként utoljára használt tartály) és `tankCms` (tartályonként a szint cm-ben); a régi `tankCm` mentést betöltéskor átveszi); a mérőcső tetejétől mért távolságból (cm, tizedessel is) lineáris interpolációval ad térfogatot, majd a meglévő `calculate` számolja át 15 °C-ra a fő mezők sűrűségével és hőfokával. A régi mentett elrendezésekben a hiányzó `tank` a `normalizeRows`-ban a termék/előzmények sorába kerül.
- A „Tartály” blokk nem lenyíló fül: koppintásra teljes képernyős nézetet nyit (`tankView` az index.tsx-ben; Esc, a ← gomb és a telefon „vissza” gombja zárja, a megnyitás egy history-bejegyzést tesz le). Itt a szint mellett a sűrűség és a hőfok is állítható; ezek közösek a fő számolóval. A mentés tartályonként történik a `suruseg-atszamito-tank-history` kulcsra (`tankId`, dátum, cm, sűrűség, hőfok, táblázat szerinti és 15 °C-os értékek), és a nézet csak az aktuális tartály előzményeit mutatja.
