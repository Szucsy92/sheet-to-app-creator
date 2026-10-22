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

## Android APK és iOS IPA készítése

1. Töltsd fel a projektet a saját GitHub tárolódba.
2. Actions fül → „APK és IPA készítés” → Run workflow.
3. A lefutás végén automatikusan létrejön egy nyilvánosan letölthető kiadás a **Releases** oldalon:
   - `suruseg-15c-alairt.apk` – aláírt, közvetlenül telepíthető Android telepítő
   - `suruseg-15c.ipa` – aláíratlan IPA (iPhone-ra csak saját aláírással, pl. AltStore/Sideloadly segítségével telepíthető)
4. Ha a tároló nyilvános (Settings → General → Danger Zone → Change visibility → Make public), a Releases oldalról bárki letöltheti a telepítőt.

Az app teljesen offline működik: a MSZ 3259 táblázat az appba van építve, a mérések a készüléken tárolódnak. Különleges engedély nem szükséges.
