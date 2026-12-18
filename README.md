# webFillLight

**[Open webFillLight](https://peterkuo.github.io/webFillLight/)**

Use the screen of an iPhone, iPad, Android phone, Android tablet or computer as a soft light for video calls, portraits or small objects. Point the screen toward your subject. No camera, flash, account or network connection is needed for the light.

## Using the light

- Start with **Natural** (5000 K). Choose **Warm** (3000 K) for amber light or **Cool** (7000 K) for a blue tint. For pure white, set **6500 K** and **100%**.
- Adjust brightness and color temperature with the sliders. Swipe up or down on the light to change brightness with one hand.
- Tap the lit area to hide the controls. Tap again or press Escape to bring them back. The full-screen button hides browser controls where supported.
- Tap the power symbol to show a black screen. Tap anywhere to restore your light. The device remains on.

The sliders change pixel colors. For stronger light, turn up your device’s display brightness. Kelvin values are approximate. Display settings and ambient light affect the result. Keep the app visible. With controls hidden, it requests a screen wake lock. Your browser or power settings may still let the display sleep.

## Home screen and offline use

Open [webFillLight](https://peterkuo.github.io/webFillLight/) in your browser and follow the steps for your device.

- On **iPhone and iPad**, open Safari, tap **Share → Add to Home Screen → Add**.
- On **Android phones and tablets**, open the Chrome **⋮** menu, choose **Install** or **Add to Home screen** and follow the prompts.

Open the home screen icon once while online to let the browser cache the files. Browser storage can be cleared. To keep a separate copy, press **Ctrl+S** or **⌘S** with the page focused, or choose **? → Download offline HTML**. Open the saved `webFillLight.html` in a browser with JavaScript enabled. Some mobile file viewers disable scripts. The single file includes all 18 languages and the license. Download it again for updates.

## Language and privacy

The globe menu lets you choose a language or return to **Automatic**. Automatic follows only your browser’s first language, falling back to English. A URL such as `?lang=zh-TW` overrides your choice for that visit.

When local storage is available, the app saves the selected language, light level and color temperature on this device. Downloads include no saved settings. The app uses no analytics, third-party scripts or remote fonts. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) logs visitor IP addresses for security.

## Development

Use Node.js 22.15+ or 24+ and Git. From the project root, run

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4178
```

Open [the local preview](http://127.0.0.1:4178/). Use a fresh port to avoid an older service worker during development. Run `node tools/icons.mjs` to regenerate the three PNG icons after changes to their drawing code. Rebuild and commit `offline.html` whenever the interface, scripts, translations, license or version change.

GitHub Pages serves the root of `main` in [peterkuo/webFillLight](https://github.com/peterkuo/webFillLight). Keep the [sitemap](https://peterkuo.github.io/webFillLight/sitemap.xml) and alternate links in sync with the 18 languages and the automatic entry.

For an authorized release, run `node tools/publish.mjs` from a clean `main` branch. It determines the next version, rebuilds, tests, commits release files if needed, pushes and checks the remote commit. Verify Pages and the live download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Sources](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)
