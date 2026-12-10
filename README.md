# Sűrűség 15 °C – v1.0.0

Kőolajtermékek sűrűségének és térfogatának átszámítása 15 °C-ra (MSZ 3259), valamint tartályszint → térfogat számítás a tartályok kalibrálási táblázatai alapján. Webes (PWA) és natív Android/iOS változat, teljesen offline.

## Használat

- **Főképernyő:** mért sűrűség (kg/dm³), térfogat (dm³) és hőfok (°C) → 15 °C-ra korrigált sűrűség és térfogat. A *Mérés mentése* az *Előzmények* fülbe ment.
- **Termék fül:** termék választása; a sűrűség a termék tipikus értékére áll.
- **Előzmények fül:** a fő számoló mentett mérései dátummal, egyenként vagy együtt törölhetők.
- **Tartály:** teljes képernyős nézet. Telephely (Hetény, Várpalota, FLF BG) és tartály választása, a szint (cm, a mérőcső tetejétől, tizedessel is), a sűrűség és a hőfok megadása → táblázat szerinti térfogat, 15 °C-os sűrűség és térfogat. A sűrűség és a hőfok közös a főképernyővel. A mentés tartályonként, dátummal történik, és csak az adott tartály mentései látszanak. *Átvétel ↩*: a táblázat szerinti térfogat a főképernyő térfogat mezőjébe kerül. Bezárás: ← gomb, a telefon vissza gombja vagy Esc.
- **Elrendezés:** a blokkok hosszú nyomással áthúzhatók; az alsó sávba engedve elrejthetők; a ↺ gomb mindent visszaállít.

Minden adat (értékek, mentések, elrendezés) a készüléken marad (localStorage).

## Tartályok

| Telephely | Tartály | Szám | cm-tartomány |
| --- | --- | --- | --- |
| Hetény | Hetény RHD10 | 01304 | 56–217 |
| Hetény | HT 21-00 10m³ | 219464 | 20–145 |
| Várpalota | 25m³Gázolaj | 2/go | 168–381 |
| Várpalota | 50m³Gázolaj | 3/0251509 | 165–389 |
| Várpalota | 25m³Benzin | 1 | 167–388 |
| FLF BG | HT 53-84 10m³ | 329530 | 20–141 |
| FLF BG | HT 21-00 10m³ | 219464 | 20–145 |

Új tartály: `src/lib/tank.ts` – a táblázat (`descending(kezdő cm, "literek…")`) és egy `makeTank(id, telephely, név, szám, táblázat, termék)` sor a `TANKS` listában. Új telephely névvel új fül jön létre.

## Build és kiadás

Minden `main`-re érkező commit után két független GitHub Actions munkafolyamat indul (kézzel is: Actions → Run workflow):

- **„Sűrűség 15 °C build”** (`.github/workflows/mobile.yml`): aláírt Android APK, kiadás `v<verzió>-<build>` címkével a **Releases** oldalon (`suruseg-15c-v<verzió>.apk`, pl. `suruseg-15c-v1.0.0.apk`).
- **„Sűrűség 15 °C iOS build”** (`.github/workflows/ios.yml`): aláíratlan `suruseg-15c-v<verzió>.ipa` a gördülő `ios-latest` előzetes kiadásban (saját aláírással telepíthető, pl. AltStore/Sideloadly).

**Verzió:** a `package.json` `version` mezője (most 1.0.0) kerül az APK/IPA verziónevébe; az appban a `src/lib/version.ts` értéke látszik. Verzióváltáskor mindkettőt írd át. A frissítés-ellenőrzés a build-számot (versionCode) hasonlítja, ezt a munkafolyamat magától növeli.

**Frissítés az appon belül (Android):** induláskor és előtérbe lépéskor (legfeljebb 10 percenként) az app megnézi a legújabb kiadást, és ha újabb van, felajánlja (*Később* / *Letöltés*). Ehhez a tárolónak nyilvánosnak kell lennie.

Helyi fejlesztés: `npm i`, majd `npm run dev` (webes) vagy `npm run build:native` (natív webes csomag a `dist/client` mappába).

## Fájlok

| Fájl | Mire való |
| --- | --- |
| `src/routes/index.tsx` | Főképernyő: számoló, fülek, Tartály nézet, mentések |
| `src/routes/__root.tsx` | Közös keret: fejléc-metaadatok, 404 és hibaoldal, frissítés-ablak |
| `src/routes/telepites.tsx` | Telepítési útmutató (csak webes változatban) |
| `src/routeTree.gen.ts` | Útvonalfa – automatikusan generált, ne szerkeszd |
| `src/components/SortableBoard.tsx` | Áthúzható blokkos tábla, kuka, elrendezés mentése |
| `src/components/TabPanel.tsx` | Lenyíló fül (Termék, Előzmények) képernyőn belüli elhelyezéssel |
| `src/components/UpdateDialog.tsx` | Appon belüli frissítés felugró ablaka (Android) |
| `src/components/AmbientParticles.tsx` | Díszítő háttérrészecskék |
| `src/components/ui/button.tsx` | Gomb alapelem |
| `src/lib/density.ts` | MSZ 3259 táblázat és a 15 °C-os átszámítás |
| `src/lib/tank.ts` | Tartályok és kalibrálási táblázataik, szint → térfogat |
| `src/lib/panel-placement.ts` | Lenyíló fül helyének kiszámítása |
| `src/lib/drag-placement.ts`, `src/lib/trash-reveal.ts` | Húzás: célzóna és kuka-megjelenítés |
| `src/lib/version.ts` | Az appban látható verziószám |
| `src/lib/register-sw.ts` | Service worker (webes offline mód) |
| `src/lib/utils.ts` | Segédfüggvények |
| `src/router.tsx`, `src/start.ts`, `src/server.ts`, `src/lib/error-*.ts` | Útválasztó és webes szerveroldali hibakezelés |
| `src/styles.css` | Teljes megjelenés (téma, üveg, neon, húzás) |
| `native/MainActivity.java` | Android héj: teljes képernyő, vissza gomb, frissítő |
| `.github/workflows/mobile.yml`, `ios.yml` | APK és IPA build, kiadás |
| `vite.config.ts` / `vite.native.config.ts` | Webes / natív build beállításai |
| `package.json` | Név, verzió, parancsok, függőségek |
| `capacitor.config.json` | Natív héj: azonosító (hu.msz3259.suruseg), név, nyitókép |
| `public/manifest.webmanifest` | Webes telepíthető app (PWA) adatai, ikonok |
| `resources/` | Ikon, nyitókép, aláíró kulcs (az APK-k ugyanazzal a kulccsal frissülnek) |
| `tsconfig.json`, `eslint.config.js`, `.prettierrc`, `components.json`, `bunfig.toml` | Fejlesztői beállítások (TypeScript, ellenőrzés, formázás, shadcn/ui, bun) |
| `AGENTS.md`, `roadmap.md` | Fejlesztési jegyzetek |
