# AstroCam Star Fixer: PC (.exe)

1. Create a new GitHub repository and upload **everything in this folder** (keep the hidden `.github` folder).
2. Open the **Actions** tab. **Build Windows EXE** runs automatically (about 3 minutes). You can also press **Run workflow**.
3. Open the finished run, download **AstroCam-StarFixer-windows** under *Artifacts*, unzip it. The `.exe` is portable, no install needed.

Publish a release with the exe attached: `git tag v1.1.0 && git push --tags`.

Local use: `npm install`, then `npm start` (run), `npm run dist` (build), `npm test` (stress test). `index.html` also works in any browser.
