# Photo Globe: starter kit

A photography portfolio on a 3D Earth. Visitors spin the globe, pick a glowing place and the camera flies down into the photos taken there. Day and night on the globe follow where the Sun really is right now.

This is a clean starter kit: the working code with placeholder images and placeholder text. There are no personal photos, no analytics and no tracking in it. Make it yours with your own photos, words and colours, by hand or with any AI assistant (see `PROMPT.md`).

## What's in the folder

```
index.html        the page and its text
css/style.css     colours, fonts and layout
js/globe.js       the 3D globe (three.js), the flight and the galleries
locations.json    your places and the photos for each place
assets/           the Earth map textures (public domain)
photos/           placeholder images: swap these for your own
README.md         this file
PROMPT.md         ready-made prompts to paste into your AI
```

## See it on your computer

The page loads `locations.json`, so it needs a small local web server (double-clicking `index.html` won't load the photos).

1. Open the Terminal (Mac) or PowerShell (Windows) in this folder.
2. Type `python3 -m http.server 8000` and press Enter (on Windows: `python -m http.server 8000`).
3. Open http://localhost:8000 in your browser.

Using VS Code? The "Live Server" extension does the same with one click.

## Swap in your photos

1. Put your photos in `photos/`. JPG works best: about 2000px on the long side, and remove the location data (GPS) first if you don't want to share where you live.
2. List them in `locations.json`.
3. Change "Your Name" and the "Y/N" mark in `index.html` to your own name.

Each place in `locations.json` looks like this:

```json
{
  "id": "lisbon",
  "name": "Lisbon",
  "country": "Portugal",
  "lat": 38.72,
  "lng": -9.14,
  "description": "One or two lines about what you photographed here.",
  "photos": [
    { "src": "photos/lisbon-01.jpg", "title": "Tram at dusk", "alt": "A yellow tram on a steep street at dusk" }
  ]
}
```

- `id`: short name with no spaces; it becomes the web address of the gallery (`#lisbon`).
- `lat` / `lng`: latitude and longitude. Right-click a spot in Google Maps to copy them.
- `w` and `h` (width and height of each photo) are optional.
- The six example places are only there to show how it works. Replace them with your own.

After changing photos on a live site, bump the `V` number at the top of the JavaScript file and the `?v=` numbers in `index.html`, so visitors' browsers fetch the new files.

## Settings you can change

At the top of `js/globe.js`: `ACCENT` (marker colour), `SPIN_SPEED`, `RESUME_AFTER`, `FLY_TIME`. Colours and fonts for the text are at the top of `css/style.css`.

## Put it online for free (GitHub Pages)

1. Make a free account at github.com and create a new **public** repository.
2. Upload everything in this folder (Add file → Upload files), then Commit.
3. Go to Settings → Pages → "Deploy from a branch" → `main` and `/ (root)` → Save.
4. After a minute or two your site is live at `https://<your-username>.github.io/<repository-name>/`.

## Credits

- [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
- Earth textures in `assets/`: made from NASA Blue Marble and Black Marble imagery and [Natural Earth](https://www.naturalearthdata.com/) data, both public domain.
- Fonts: Archivo, Manrope and JetBrains Mono from Google Fonts (SIL Open Font Licence).
- Placeholder images in `photos/`: simple drawings made for this kit. Replace them.

## Licence

[Licence for this kit — to be decided]
