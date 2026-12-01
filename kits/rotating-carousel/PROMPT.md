# Prompts for the Rotating Carousel kit

Two ways to use your AI assistant (Claude, ChatGPT, Gemini or any other that can read files):

- **Prompt 1** makes this kit yours. Give your AI the files in this folder (upload them, or open the folder in an AI coding tool) and paste the prompt.
- **Prompt 2** asks your AI to build the same kind of site from nothing, if you'd rather start fresh.

Fill in everything in [square brackets] first.

---

## Prompt 1: make this kit mine

```
I have a starter website called "Rotating Carousel". It's plain HTML, CSS and JavaScript with three.js, no build step. The files are attached (or in this folder):

index.html          the page and its text
css/style.css       colours, fonts, the label and the buttons
js/carousel.js      the curved wall (three.js) and the controls
photos.json         your photos, in the order they hang on the wall
assets/background.svg  the backdrop: swap it for your own photo
photos/             placeholder images: swap these for your own

Please help me make it my own, one step at a time. Explain each change in plain words and tell me exactly which file to change and what to click.

1. My name: [YOUR NAME]. Replace "Your Name" and the "Y·N" mark everywhere, including the page title.
2. My photos: [HOW MANY PHOTOS, AND WHERE THEY ARE FROM]. Update photos.json so it lists my photos in the photos/ folder, with a short title and a description (alt text) for each.
3. My look: [DESCRIBE THE MOOD, COLOURS OR FONTS YOU WANT]. Change the colours and fonts to match, and keep good contrast so the text is easy to read.
4. My words: [WHAT THE SITE IS FOR, IN ONE OR TWO LINES]. Rewrite the headline and short texts.
5. Check it works on a phone (375px wide) and on a computer, with no errors in the browser console.
6. Then walk me through putting it online for free with GitHub Pages.

Keep the code plain (no frameworks, no build step). Keep the keyboard controls and the "reduce motion" support.
```

---

## Prompt 2: build it from scratch

```
Build me a photo gallery website where my photos hang on a curved wall that slowly turns, using plain HTML, CSS and JavaScript with three.js from a CDN (no frameworks, no build step), ready to host free on GitHub Pages.

- The photos sit side by side on the inside of a big cylinder, all the same height, each keeping its own shape (portrait or landscape) with small rounded corners and a small gap between them.
- The camera stands a little behind the centre of the cylinder, so the photos at the sides swing in larger, like standing in a curved gallery.
- Behind the wall: a full-screen backdrop photo (black-and-white mountains), with a soft vignette.
- The wall turns slowly by itself and stops while someone drags, scrolls or uses the arrow keys; it starts again a few seconds later. After the last photo comes the first again (endless).
- Bottom left: a small frosted label like a museum wall label (number, title, place). Bottom right: round frosted buttons for previous, pause and next, and an "Open this photo" button.
- Clicking a photo opens it large with its title and place; Escape or × closes it.
- All photos are listed in one photos.json file.
- It must work on phones and computers, with keyboard access, and stand still for people who turn on "reduce motion".

My name is [YOUR NAME] and the site is for [WHAT IT'S FOR]. My look: [MOOD, COLOURS, FONTS].
Explain each step in plain words, give me every file in full, and tell me how to see it on my computer and put it online.
```
