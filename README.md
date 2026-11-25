# Tree Rings · Time

A small static website: one tree ring for every day. There is no build step and no server code.

## Publish it

Upload this whole folder to any static host (Netlify, GitHub Pages, Cloudflare Pages, Vercel, an S3 bucket, a school or company web server).
`index.html` is at the top level and every path is relative, so the site works at the root of a domain and inside a sub-folder alike.

## Look at it on your computer

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## What is in the folder

```
index.html              the page
manifest.webmanifest    name and icons for "Add to Home Screen"
css/style.css           all styles
js/app.js               all logic
assets/icons/           favicon and app icons
```

## Screens

Made for phones, tablets and computers, upright or sideways, from small phones to very wide monitors. Everything fits on one screen with the bottom bar always in view.
It keeps clear of notches and the home bar, follows the browser's text-size setting and respects "reduce motion".
On a very small window, or with a very large text size, the page scrolls instead of cutting anything off.

## Good to know

- The only thing loaded from outside is the Cormorant Garamond font (Google Fonts). If it cannot load, the page uses Georgia and still works.
- Notes, moments and reflections are saved in the visitor's own browser (localStorage). They stay on that device and are not sent anywhere.
