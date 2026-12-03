# Grattis Beata 🎂

The finish line of Beata's birthday crossword. She solves the crossword, gets a
3-digit code, opens this site and types the code in. If it's right, the
birthday message appears.

## How it works

- `site/` is a static site that GitHub Pages hosts. There's no build step and no server.
- The birthday message is **encrypted with the 3-digit code** (PBKDF2 + AES-GCM),
  and only the encrypted version (`site/payload.js`) is committed. Neither the
  message nor the code shows up in the page source or the repo, so looking at
  the source doesn't give anything away.
- Entering the code tries to decrypt the message in the browser. A wrong code
  fails to decrypt and the page asks her to try again.

> Only 1000 codes are possible, so someone determined could still script a brute
> force. Each guess costs about 1 second of key stretching, which makes guessing
> by hand pointless. That's plenty for a birthday surprise.

## Layout

```
site/                       # what gets published
  index.html                # code prompt + hidden reveal section
  style.css
  app.js                    # digit input handling, decryption, confetti
  payload.js                # GENERATED encrypted message
scripts/encrypt-message.mjs # encrypts the message with the code
message/message.example.html# template for the message
message/message.html        # your real message (git-ignored, create it)
.github/workflows/pages.yml # deploys site/ to GitHub Pages on push to main
```

## Setting the real message and code

```bash
cp message/message.example.html message/message.html
# edit message/message.html — any HTML works (images go in site/, referenced relatively)
node scripts/encrypt-message.mjs 472   # <- the real code from the crossword
git add site/payload.js && git commit -m "Update birthday message" && git push
```

The placeholder currently committed is unlocked with code **123**.

## Previewing locally

```bash
cd site && python3 -m http.server 8000
# open http://localhost:8000
```

## Publishing (one-time)

1. Merge to `main`.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow deploys on every push to `main`. The site will be at
   `https://<owner>.github.io/grattis_beata/`.

GitHub Pages for a *private* repository requires a paid GitHub plan. On a free
plan, make the repo public. That's safe because the message is only committed in
encrypted form.
