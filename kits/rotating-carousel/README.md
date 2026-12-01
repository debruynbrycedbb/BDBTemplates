# Rotating Carousel: starter kit

A curved wall of photos, seen from just behind its centre, that turns slowly in front of a mountain backdrop. Visitors drag or scroll to spin it and click a photo to see it large.

This is a clean starter kit: the working code with placeholder images and placeholder text. There are no personal photos, no analytics and no tracking in it. Make it yours with your own photos, words and colours, by hand or with any AI assistant (see `PROMPT.md`).

## What's in the folder

```
index.html          the page and its text
css/style.css       colours, fonts, the label and the buttons
js/carousel.js      the curved wall (three.js) and the controls
photos.json         your photos, in the order they hang on the wall
assets/background.svg  the backdrop: swap it for your own photo
photos/             placeholder images: swap these for your own
README.md         this file
PROMPT.md         ready-made prompts to paste into your AI
```

## See it on your computer

The page loads `photos.json`, so it needs a small local web server (double-clicking `index.html` won't load the photos).

1. Open the Terminal (Mac) or PowerShell (Windows) in this folder.
2. Type `python3 -m http.server 8000` and press Enter (on Windows: `python -m http.server 8000`).
3. Open http://localhost:8000 in your browser.

Using VS Code? The "Live Server" extension does the same with one click.

## Swap in your photos

1. Put your photos in `photos/`. JPG works best: about 2000px on the long side, and remove the location data (GPS) first if you don't want to share where you live.
2. List them in `photos.json`.
3. Change "Your Name" and the "Y·N" mark in `index.html` to your own name.

Each photo in `photos.json` looks like this:

```json
{ "src": "photos/my-photo.jpg", "title": "Snow on the harbour", "place": "Oslo, Norway", "alt": "Boats under fresh snow", "link": "" }
```

- `title` and `place` show on the wall label; `alt` describes the photo for screen readers.
- `link` is optional: fill it in to show a "Read more" link under the photo when it's opened.
- `w` and `h` (width and height) are optional; the kit measures photos that don't have them.
- **Backdrop:** put your own photo in `assets/` (for example `assets/background.jpg`, about 2000px wide) and change `background.svg` to its name in `css/style.css`.

After changing photos on a live site, bump the `V` number at the top of the JavaScript file and the `?v=` numbers in `index.html`, so visitors' browsers fetch the new files.

## Settings you can change

At the top of `js/carousel.js`: `R` (how curved the wall is), `FOV`, `CAM_BACK` (how far behind the centre you stand), `GAP`, `AUTO_SPEED`, `RESUME_AFTER`.

## Put it online for free (GitHub Pages)

1. Make a free account at github.com and create a new **public** repository.
2. Upload everything in this folder (Add file → Upload files), then Commit.
3. Go to Settings → Pages → "Deploy from a branch" → `main` and `/ (root)` → Save.
4. After a minute or two your site is live at `https://<your-username>.github.io/<repository-name>/`.

## Credits

- [three.js](https://threejs.org) (MIT licence), loaded from jsDelivr.
- Fonts: Instrument Serif and IBM Plex Mono from Google Fonts (SIL Open Font Licence).
- Backdrop and placeholder images: simple drawings made for this kit. Replace them.

## Licence

[Licence for this kit — to be decided]
