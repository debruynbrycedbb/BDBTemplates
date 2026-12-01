# Prompts for the Photo Globe kit

Two ways to use your AI assistant (Claude, ChatGPT, Gemini or any other that can read files):

- **Prompt 1** makes this kit yours. Give your AI the files in this folder (upload them, or open the folder in an AI coding tool) and paste the prompt.
- **Prompt 2** asks your AI to build the same kind of site from nothing, if you'd rather start fresh.

Fill in everything in [square brackets] first.

---

## Prompt 1: make this kit mine

```
I have a starter website called "Photo Globe". It's plain HTML, CSS and JavaScript with three.js, no build step. The files are attached (or in this folder):

index.html        the page and its text
css/style.css     colours, fonts and layout
js/globe.js       the 3D globe (three.js), the flight and the galleries
locations.json    your places and the photos for each place
assets/           the Earth map textures (public domain)
photos/           placeholder images: swap these for your own

Please help me make it my own, one step at a time. Explain each change in plain words and tell me exactly which file to change and what to click.

1. My name: [YOUR NAME]. Replace "Your Name" and the "Y/N" mark everywhere, including the page title.
2. My photos: [HOW MANY PHOTOS, AND WHERE THEY ARE FROM]. Update locations.json so it lists my photos in the photos/ folder, with a short title and a description (alt text) for each.
3. My look: [DESCRIBE THE MOOD, COLOURS OR FONTS YOU WANT]. Change the colours and fonts to match, and keep good contrast so the text is easy to read.
4. My words: [WHAT THE SITE IS FOR, IN ONE OR TWO LINES]. Rewrite the headline and short texts.
5. Check it works on a phone (375px wide) and on a computer, with no errors in the browser console.
6. Then walk me through putting it online for free with GitHub Pages.

Keep the code plain (no frameworks, no build step). Keep the keyboard controls and the "reduce motion" support.
```

---

## Prompt 2: build it from scratch

```
Build me a photography portfolio website on an interactive 3D globe, using plain HTML, CSS and JavaScript with three.js from a CDN (no frameworks, no build step), ready to host free on GitHub Pages.

- A dark Earth fills the right side of the screen (centred on phones): oceans almost black, land in deep green with soft relief shading, a thin glowing rim, and a starfield behind.
- Day and night follow the real position of the Sun right now; city lights glow on the night side.
- Each of my places is a small glowing marker. Drag to spin the globe (with a little glide after letting go), scroll or pinch to zoom, and the globe spins slowly by itself when nobody touches it (with a pause button).
- Hovering a marker shows its name. Clicking it selects the place; clicking again (or an "Open the gallery" button) flies the camera down to it and opens a full-screen gallery of its photos, with a "Back to Earth" button that flies back out.
- On the left: a big wide uppercase headline, a short intro, and a panel for the selected place (name, country, one line, button). Along the bottom: a row of buttons, one per place.
- Clicking a photo opens it large with previous and next buttons.
- All places and photos live in one locations.json file (name, country, latitude, longitude, description, photos).
- It must work on phones and computers, with keyboard access and a calm version for people who turn on "reduce motion".

My name is [YOUR NAME] and the site is for [WHAT IT'S FOR]. My look: [MOOD, COLOURS, FONTS].
Explain each step in plain words, give me every file in full, and tell me how to see it on my computer and put it online.
```
