# mealplan. V2.1

Discover 525 recipes with swipe previews. Swipe right to save, left to skip, or tap Undo to go back. Tap **Eat today** to add a serving. Open **Groceries → Today’s meals** to adjust servings, remove meals or start cooking. Swipe previews do not count as viewed recipes.

## Local testing
Extract the entire ZIP. Open index.html for ordinary local use. To test offline installation, run `python -m http.server 8000` in this folder and visit http://localhost:8000. Service workers require HTTPS or localhost.

## GitHub Pages
Use the main branch and root folder as the Pages source. Open the published HTTPS URL. Keep index.html, mealplan.css, mealplan.js, sw.js, the manifest and assets together.

## iPhone
Open the published URL in Safari, tap Share > Add to Home Screen > Add. Load once online before testing offline. Local storage is device/browser specific; no account or sync. Remote photos need internet; only bundled photos are cached. Missing photos use a fallback. Browser storage may be cleared by the OS or user.

## Sources
See SOURCE-README.md, LICENSE-RECIPE-DATA.txt and photo_credits.json. Recipe data CC BY-SA 4.0; individual photo licenses apply. Photo review toolkit retained.

