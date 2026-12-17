# SETREC website

One-page website for **SETREC**, a DJ GEAR LK product: features, compatibility, FAQ and the free
Android download. Plain static HTML/CSS/JS, served by GitHub Pages. No build step.

## How the download stays current

- The download button links to `releases/latest/download/SETREC.apk` in this repo, so it always
  serves the newest release.
- Version, size, date, SHA-256 and "What's new" are read from this repo's latest GitHub release by
  `assets/js/site.js` when the page loads.
- New releases arrive automatically: when a release is published in the private SETREC app repo,
  its "Publish APK to website" GitHub Action copies the APK here as a release with the same tag.

## Edit

- Page: `index.html`, styles: `assets/css/site.css`, script: `assets/js/site.js`.
- Privacy policy: `privacy/index.html`.
- Preview: `python3 -m http.server 4174` and open http://127.0.0.1:4174

## Custom domain (later)

Add a `CNAME` file with the subdomain (e.g. `setrec.djgearlk.com`), point a DNS CNAME record at
`inatristudios-cpu.github.io`, then set the domain in the repo's Pages settings.

© 2026 DJ GEAR LK. All rights reserved.
