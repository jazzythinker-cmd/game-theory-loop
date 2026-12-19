# Game Theory Loop

An interactive tutor for game theory, chapters 1 to 16 of a textbook, taught through a nine-step loop:
select the theorem, decode the language, build concepts, return to the theorem, understand the proof,
branch when needed, rebuild the proof, apply it, connect it with reality. Wrong answers are corrected
with an explanation and collected in a mistake notebook. No build step: plain HTML, CSS and JavaScript in `app/`.

## Download the Android app

Open the [Releases page](../../releases/latest) and download `game-theory-loop.apk`.
On your phone, allow installs from your browser or file manager when asked, then open the file.
The APK is signed with a debug key (fine for sideloading, not for the Play Store).
It needs a network connection for the handwriting fonts only; without one it falls back to system fonts.

## Run in a browser

```
npm run serve
```

then open http://localhost:8765/.

## Build the APK

GitHub Actions builds it (`.github/workflows/android.yml`) with [Capacitor](https://capacitorjs.com/).
Every push to `main` produces an APK artifact. Pushing a tag such as `v1.0.1` also attaches it to a release.

## Content notes

Lessons were drafted from the textbook through NotebookLM. Examples marked "mine" in the app are my own
illustrations and may not match the book's numbers. Check theorem statements against the book.
