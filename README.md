# A Little Christmas Magic ✨

A tiny interactive Christmas wish you can send as a link. When it opens, a magic seed falls
from the sky, a snowy fir tree grows to music, the star lands in a burst of glitter, and a
present under the tree hides a personal letter.

Made with HTML, CSS, JavaScript and a little Python. No database, and no sound files: the
music is played live by the browser.

## Send it to someone

Add their name (and yours) to the link:

```
https://YOUR-SITE/index.html?to=Amina&from=Oliver
```

Or open the page with no name and use the link maker that appears.

To make links for many people at once, put one name per line in `names.txt`, then run:

```
python make_links.py https://YOUR-SITE/index.html --from "Oliver"
```

## Updating the live site

After changing `style.css`, `music.js` or `script.js`, raise its `?v=` number in `index.html`
(for example `script.js?v=2` to `script.js?v=3`), then commit and push. This makes phones load
the new file instead of an old saved copy.

## Run it on your computer

```
python serve.py
```

Then open http://localhost:8000.
