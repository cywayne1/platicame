# Platícame

A free, open source Spanish coach that has you speaking from the first minute. No account, ads or subscription.

## Put it on your phone

The app must be served from an `https://` address. Phones block the microphone when you open a file directly. GitHub Pages hosts it free:

1. Unzip this folder. On an iPhone, tap the zip in the Files app.
2. On github.com, create a new **public** repository named `platicame` and turn on **Add a README file**.
3. Open `https://github.com/YOUR-USERNAME/platicame/upload/main`, add every file and the `human` folder, then commit. A computer is easiest, because phones can't upload folders.
4. Open `https://github.com/YOUR-USERNAME/platicame/settings/pages`. Under **Deploy from a branch**, choose **main** and **/ (root)**, then save.
5. After a few minutes, open `https://YOUR-USERNAME.github.io/platicame/` on your phone.
   - iPhone: in Safari, tap **Share > Add to Home Screen** and turn **Open as Web App** off, so the icon opens in Safari where speech checking works best.
   - Android: in Chrome, tap **⋮ > Add to Home screen** or **Install app**.

Older iPhones may not show that switch. If the microphone fails from the icon, open the address in Safari. Safari can clear a site's saved data after a week without use, so copy your progress code from the Progress tab now and then.

## Listening on iPhone

Recent iOS versions have a Safari bug (WebKit 321436) where the browser's speech service hears nothing. On iPhone the app records your voice itself and recognizes it on the phone with Whisper (`ear.js`). The first use downloads about 80 MB. After that it works offline, and your voice never leaves the phone. The keyboard's own microphone also works in every exercise.

## What works where

- Lessons, role-plays, review and progress work offline after the first visit.
- On Android and computers, Chrome's recognizer needs a connection and may send audio to Google. iPhone and Firefox use the on-device listener.
- Voices come from your phone. Add more Spanish voices in its text-to-speech settings.
- Open conversation appears only in the version published on Claude. The role-plays here follow written scripts.
- The score says which words the recognizer understood. It doesn't grade your accent.

## Change it

- `lessons.js`: units, phrases and role-plays. Each line is `Spanish|English`. The `SPAIN` list at the end holds the Spain version of any line that differs.
- `avatar.js`: the instructors, their looks, default voices and rooms.
- `human.js` and `cast/`: the 3D characters, their hair, gestures and lip-sync.
- `app.js`: lessons, scoring, review schedule and screens.
- `sw.js`: raise the cache number after any edit so phones pick it up.

There is no build step. To try it on a computer, run `python3 -m http.server` here and open `http://localhost:8000`.

## Credits

- App code: MIT licence.
- 3D human: made with MPFB and MakeHuman assets, CC0, restyled for this app. The rigged model comes from the TalkingHead project's `mpfb.glb`, CC0.
- three.js: MIT licence.
- Speech: OpenAI Whisper, MIT licence, through Hugging Face Transformers.js, Apache 2.0.
