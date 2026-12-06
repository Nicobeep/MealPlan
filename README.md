# mealplan. V2.0 — Release candidate

525 recipes, seven modules, swipe discovery, pantry and grocery intelligence, cooking mode. Based on V1.8; application logic unchanged.

## Local testing
Extract the entire ZIP. Open index.html for ordinary local use. To test offline installation, run `python -m http.server 8000` in this folder and visit http://localhost:8000. Service workers require HTTPS or localhost.

## GitHub Pages
Create a repository, upload the extracted contents to its root, then Settings > Pages > Deploy from a branch > main > / (root). Open the published HTTPS URL. No repository has been created by this release.

## iPhone
Open the published URL in Safari, tap Share > Add to Home Screen > Add. Load once online before testing offline. Local storage is device/browser specific; no account or sync. Remote photos need internet; only bundled photos are cached. Missing photos remain placeholders. Browser storage may be cleared by the OS or user.

## Sources
See SOURCE-README.md, LICENSE-RECIPE-DATA.txt and photo_credits.json. Recipe data CC BY-SA 4.0; individual photo licenses apply. Photo review toolkit retained.

## Validation
Manifest and JavaScript syntax checked; actual installation, offline browser behavior and physical iPhone testing pending.
