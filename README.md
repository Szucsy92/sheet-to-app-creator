# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Tartálymérés

A felső sávban a **Tartály** fülön megadható a folyadékszint cm-ben (a mérőcső felső síkjától mérve, tizedessel is). Az app a 01304-es tartály űrtartalom-táblázatából (56–217 cm) kiszámolja a térfogatot, és a megadott sűrűséggel és hőfokkal 15 °C-ra is átszámolja. Az *Átvétel a mért térfogatba* gomb a főképernyő térfogat mezőjébe írja az értéket. A Tartály fül telephelyenként (Hetény, Várpalota, …) van szétválasztva: a telephely-fülre kattintva a hozzá tartozó tartályok lenyíló listában jelennek meg, a kiválasztott tartály az ablakban látszik. A kiválasztott telephely/tartály, telephelyenként az utoljára használt tartály és tartályonként a megadott szint (cm) a készüléken (localStorage) megmarad. Új tartály hozzáadása: a táblázatot [cm, liter] párokként add hozzá a `src/lib/tank.ts`-hez, és vedd fel a `TANKS` listába `makeTank(id, telephely, név, szám, táblázat, termék)` sorral; új telephely nevével új fül jön létre. Ha a tartályhoz termék is tartozik (gázolaj/benzin), kiválasztásakor a Termék is átáll.

## Android APK és iOS IPA készítése

1. Töltsd fel a projektet a saját GitHub tárolódba.
2. Minden `main`-re érkező commit után két, egymástól független munkafolyamat indul (kézzel: Actions → Run workflow):
   - **„Sűrűség 15 °C build”** (`mobile.yml`): aláírt Android APK és kiadás a **Releases** oldalon (`suruseg-15c-alairt.apk`). Nem vár az iOS-re.
   - **„Sűrűség 15 °C iOS build”** (`ios.yml`): aláíratlan `suruseg-15c.ipa` a gördülő `ios-latest` előzetes kiadásban (iPhone-ra csak saját aláírással, pl. AltStore/Sideloadly segítségével telepíthető). Ha a macOS futtató 1 percen belül nem indul el (sorban áll), a figyelő automatikusan megszakítja ezt a futást, az Android build ettől független marad.
3. Ha a tároló nyilvános (Settings → General → Danger Zone → Change visibility → Make public), a Releases oldalról bárki letöltheti a telepítőt.

Az app teljesen offline működik: a MSZ 3259 táblázat az appba van építve, a mérések a készüléken tárolódnak. Különleges engedély csak a frissítés telepítéséhez kell (a rendszer egyszer rákérdez).

**Frissítés az appon belül (Android):** induláskor és előtérbe lépéskor (legfeljebb 10 percenként) az app megnézi a legújabb kiadást; ha újabb van, felugró ablakban felajánlja (*Később* / *Letöltés*), letölti és elindítja a telepítést. Ehhez a tárolónak nyilvánosnak kell lennie (az app hitelesítés nélkül olvassa a kiadásokat). A héj és a frissítő: `native/MainActivity.java`, a felugró ablak: `src/components/UpdateDialog.tsx`.
