# webFillLight

**[Open webFillLight](https://peterkuo.github.io/webFillLight/)** · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

Use the screen of an iPhone, iPad, Android phone, Android tablet or computer as a soft light for video calls, portraits or small objects. Point the screen toward your subject. The light works without camera access. Turn on the optional selfie mirror to see yourself as you adjust the light.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webFillLight/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Using the light

- **Palette** has eight colors. Pick one to change the current light without changing brightness. Start with Natural (5000 K) or use White at 100% for full white.
- **Scenes** sets the whole light, including brightness. Try Selfie for soft peach, Sunset for a warm top and bottom split, or Neon for lilac and blue side by side.
- **Adjust** lets you pick a color, type six hex digits or choose 2500–7500 K. Selecting a temperature replaces the custom color. A dash means the current color has no Kelvin value.
- Tap the divided rectangle for **two colors**. Select A (left or top) or B (right or bottom), then use Palette or Adjust. Drag the divider or use the percentage slider to change A’s share. Use the arrows to swap colors or rotate the split. Tap the divided rectangle again to keep A alone.
- Tap the **heart** to save the whole light on this device. Tap it again to remove that setup. Choose a swatch in **Favorites** to restore it.
- Swipe up or down on the light for brightness. Swipe sideways to move through the current collection. In Adjust, a sideways swipe cycles through the palette.
- Tap the lit area to hide the controls. Tap again or press Escape to bring them back. The full-screen button hides browser controls where supported.
- Tap the power symbol to show a black screen. Tap anywhere to restore your light. The device remains on.

The sliders change pixel colors. For stronger light, turn up your device’s display brightness. Kelvin values are approximate. Display settings and ambient light affect the result. Keep the app visible. With controls hidden, it requests a screen wake lock. Your browser or power settings may still let the display sleep.

## Selfie mirror and photos

Tap the camera icon to request a local video preview. The browser chooses the camera, with the front camera preferred. Drag the mirrored view, use its arrow button to cycle through sizes, or tap × to stop it. Hiding the controls leaves the mirror visible. Turning off the light or leaving the page stops the camera. If permission is denied, check browser permissions on the HTTPS site. Local files and in-app viewers may restrict camera access.

Tap the white shutter for an immediate photo. Tap the timer beside it to cycle through **3 seconds**, **10 seconds** and **off**. Tap the shutter to start the countdown. Tap it again to cancel. Switching apps or turning the light off also cancels the countdown.

The camera stops when the photo is ready. The JPEG matches the mirrored framing without the controls or countdown. Resolution depends on the camera stream and crop. **Retake** reopens the mirror with the same timer. **×** discards the preview.

- On **iPhone and iPad**, tap **Save photo** and choose **Save Image** in the system share sheet if available. The down arrow downloads the JPEG directly. If file sharing is unavailable, **Save photo** downloads the file instead.
- On **Android phones and tablets** and computers, **Save photo** downloads the JPEG. Check Downloads if it does not appear in your gallery.
- Tap the **share icon** above the photo to send just the JPEG to an app you choose. It appears when the browser supports sharing the file. Canceling keeps the preview open. If sharing fails, tap **Save photo** to download the JPEG.
- On supported devices, press and hold the image for more options. Browsers and installed apps determine which actions are available. The website cannot verify that a photo reached your photo library.

## Home screen and offline use

Open [webFillLight](https://peterkuo.github.io/webFillLight/) in your browser and follow the steps for your device.

- On **iPhone and iPad**, open Safari, tap **Share → Add to Home Screen → Add**.
- On **Android phones and tablets**, open the Chrome **⋮** menu, choose **Install** or **Add to Home screen** and follow the prompts.

Open the home screen icon once while online to let the browser cache the files. Browser storage can be cleared. To keep a separate copy, press **Ctrl+S** or **⌘S** with the page focused, or choose **? → Download offline HTML**. Open the saved `webFillLight.html` in a browser with JavaScript enabled. Some mobile file viewers disable scripts. The single file includes all 18 languages and the license. Download it again for updates.

## Language and privacy

The globe menu lets you choose a language or return to **Automatic**. Automatic follows only your browser’s first language, falling back to English. A URL such as `?lang=zh-TW` overrides your choice for that visit.

The mirror never requests audio, records video or uploads images. Photos stay in memory for review until you close the preview or retake the photo. Saving or sharing passes the JPEG to your device or chosen app. Its own storage and backup settings apply. When local storage is available, the app saves language, lighting settings and favorites on this device. Without storage, favorites last only for the current page session. The offline HTML includes no saved settings or photos. The app uses no third-party scripts or remote fonts. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) logs visitor IP addresses for security.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. From the project root, run

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 4185
```

Open [the local preview](http://127.0.0.1:4185/). Use a fresh port to avoid an older service worker during development. Run `node tools/icons.mjs` to regenerate the three PNG icons after changes to their drawing code. Rebuild and commit `offline.html` whenever the interface, scripts, translations, license or version change.

GitHub Pages serves the root of `main` in [peterkuo/webFillLight](https://github.com/peterkuo/webFillLight). Keep the [sitemap](https://peterkuo.github.io/webFillLight/sitemap.xml) and alternate links in sync with the 18 languages and the automatic entry.

For an authorized release, run `node tools/publish.mjs` from a clean `main` branch. It determines the next version, rebuilds, tests, commits release files if needed, pushes and checks the remote commit. Verify Pages and the live download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

Copyright © 2026 TaiOne. [MIT License](LICENSE) · [Sources](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
