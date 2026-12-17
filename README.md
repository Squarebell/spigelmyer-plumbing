# Spigelmyer Plumbing & Heating

## [View the live website on GitHub Pages →](https://squarebell.github.io/spigelmyer-plumbing/)

## [Manage gallery photos](https://squarebell.github.io/spigelmyer-plumbing/admin/)

1. Select a gallery before adding photos to assign the entire batch, or choose All photos to get suggestions from filenames.
2. Drag photos onto the page or choose Add photos. Check the selections and descriptions. Select multiple cards to move them together.
3. Choose Review changes. Connect with a fine-grained GitHub token scoped to this repository with Contents read and write. Enter it only in the manager. Never commit it.
4. Review the photos and choose Publish gallery. GitHub Pages rebuilds automatically. Disconnect when finished.

The editor and published photos are public. GitHub controls who can publish. Drafts are lost on reload. Published files remain in Git history after removal. Use JPEG if your browser cannot read HEIC.

## Project

Astro website with Tailwind CSS. Business content lives in src/data/content.ts, sections in src/components, and shared styles in src/styles/global.css.

## Development
Use Node.js 22.12 or newer. Install with npm ci.
Start with npm run dev -- --background.
Manage with npm run astro -- dev status, npm run astro -- dev logs, and npm run astro -- dev stop.

## Production
Run npm run build. Generated pages are in dist.
Copy .env.example to .env and set PUBLIC_WEB3FORMS_ACCESS_KEY to enable forms. Verify receipt of both contact and quote emails before launch.

## GitHub
Commit source, configuration, public assets, and package-lock.json. Environment files, dependencies, and generated output are ignored.
See DEPLOY.md and DOMAIN-TRANSFER.md for hosting and migration instructions.
