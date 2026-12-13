# Fullscreen Clock

A full-screen clock web page for an iPad, phone, laptop or TV. It is plain HTML, CSS and JavaScript, with no build step and no dependencies.

## Features

- **5 clock styles:** Digital, Flip, Analog, Stacked, LED (seven-segment)
- **23 fonts:** 19 Google Fonts plus 4 system fonts, with weight and letter-spacing controls
- **Colours:** 10 preset themes, plus custom text, background, accent and flip-card colours, and an adjustable glow
- **Time options:** 12/24-hour, AM/PM, leading zero, seconds (small or same size), blinking separator, choice of separator
- **Date:** 7 formats, uppercase option, adjustable size
- **Region:** 40+ languages for the date and AM/PM text (including Tamil and other Indian languages), any time zone, and up to 6 extra world clocks
- **Screen:**
  - Full-screen button and double-tap for full screen
  - Keeps the screen awake: Screen Wake Lock, with a silent-video fallback for iPad and iPhone
  - Brightness slider, and swipe up or down on the clock to change brightness
  - Night mode: dims automatically between set times, with an optional red tint
  - Pixel shift to protect OLED screens from burn-in
- **Works offline** once loaded, and can be installed to the Home Screen
- **Settings are saved** on each device (localStorage)

## Controls

| Action | Touch | Keyboard |
| --- | --- | --- |
| Show buttons | Tap | Move mouse |
| Full screen | Double-tap | `F` |
| Settings | ⚙ button | `S` |
| Brightness | Swipe up / down | `↑` `↓` |
| Clock size | Pinch | `+` `−`, or Ctrl + scroll / trackpad pinch |
| Move clock | Drag left / right | `←` `→` (Shift + `↑` `↓` for up / down), `C` to centre |
| Next clock style | — | `T` |

## Use it on an iPad

1. Open the site in Safari.
2. Tap **Share → Add to Home Screen**, then open **Clock** from the Home Screen. It opens without Safari's address bar and tabs.
3. Recommended iPad settings:
   - **Settings → Display & Brightness → Auto-Lock → Never.** This backs up the page's keep-awake feature.
   - **Settings → Accessibility → Guided Access → On.** Triple-click the top button to lock the iPad to the clock.
   - For a darker night screen: **Settings → Accessibility → Display & Text Size → Reduce White Point.**
   - Leave it on the charger. If your iPad has a battery charge-limit option (Settings → Battery), turn it on.

## Run locally

```sh
cd fullscreen-clock
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

1. Push this folder to the root of a GitHub repository.
2. On GitHub, go to **Settings → Pages**. Set **Source: Deploy from a branch**, **Branch: `main`**, folder **`/ (root)`**.
3. The site appears at `https://<username>.github.io/<repo>/`.

Every path is relative, so it works from a sub-folder URL like that.

After you change any file, bump `APP_CACHE` in `sw.js` (for example `clock-app-v2`). Devices that are already installed will then pick up the update.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure and settings panel |
| `styles.css` | Clock styles and settings UI |
| `app.js` | Clock logic, settings, keep-awake, full screen |
| `sw.js` | Offline cache (service worker) |
| `manifest.webmanifest` | Install-to-Home-Screen details |
| `assets/` | App icons and the tiny keep-awake video |
