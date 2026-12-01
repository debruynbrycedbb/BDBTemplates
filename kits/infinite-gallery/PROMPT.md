# Prompts for the Infinite Gallery kit

Two ways to use your AI assistant (Claude, ChatGPT, Gemini or any other that can read files):

- **Prompt 1** makes this kit yours. Give your AI the files in this folder (upload them, or open the folder in an AI coding tool) and paste the prompt.
- **Prompt 2** asks your AI to build the same kind of site from nothing, if you'd rather start fresh.

Fill in everything in [square brackets] first.

---

## Prompt 1: make this kit mine

```
I have a starter website called "Infinite Gallery". It's plain HTML, CSS and JavaScript with three.js, no build step. The files are attached (or in this folder):

index.html        the page and its text
css/style.css     colours, fonts, the buttons and the photo viewer
js/gallery.js     the endless 3D space (three.js) and the controls
photos.json       your photos
photos/           placeholder images: swap these for your own

Please help me make it my own, one step at a time. Explain each change in plain words and tell me exactly which file to change and what to click.

1. My name: [YOUR NAME]. Replace "Your Name" and the "Y/N" mark everywhere, including the page title.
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
Build me an "infinite canvas" photo gallery website, using plain HTML, CSS and JavaScript with three.js from a CDN (no frameworks, no build step), ready to host free on GitHub Pages.

- A pure black 3D space filled with my photos as floating cards with rounded corners, scattered at different depths and sizes.
- The space never ends: split it into cubes, and give each cube the same couple of photos every time from a seeded random generator, so it stays the same when you come back. Only draw the cubes inside the camera's view.
- Photos far away are dim and fade in as you approach; they fade out as they pass the camera.
- Drag (mouse or one finger) to look around, with a little glide after letting go; scroll or pinch to fly deeper; arrow keys and W/S also work. Start with a short fly-in.
- Hovering a photo lifts it slightly; clicking it (without dragging) opens it large with its title and place; Escape or × closes it.
- A soft dark band along the top with two square glass buttons on the left (full screen, fly back to the start) and my initials on the right.
- All photos are listed in one photos.json file.
- It must work on phones and computers, with keyboard access, and skip the fly-in for people who turn on "reduce motion".

My name is [YOUR NAME] and the site is for [WHAT IT'S FOR]. My look: [MOOD, COLOURS, FONTS].
Explain each step in plain words, give me every file in full, and tell me how to see it on my computer and put it online.
```
