# SWE 47 C — Editorial Magazine Website

An editorial keepsake website for **SWE 47 C**, showcasing landmark student achievements, iconic Section C dialogs, and academic topper results.

## Pages
- **`index.html`** — **Dashboard**: Full-screen looping video cover (`assets/media/cccccc.mp4`), quick navigation CTAs, and auto-rotating Section C famous dialogs.
- **`achievements.html`** — **Landmark Achievements**: Editorial feature spread for AI Dev Fest 2026 (Team Hermes), NASA Space Apps Challenge 2026 (Team Delta Detective), Community & Club Showcase, and Noman's AI Missile System—with category filters and click-to-zoom lightbox.
- **`topper-results.html`** — **Section Topper Results**: Academic distinction cards for Saiika Sharif and Noman with an interactive **Final Boards '26 / Mid-Term Honors** toggle and portrait lightbox.

## Run Locally (Windows)
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Then open `http://localhost:8080/`.

## Deploy on GitHub Pages
1. Open your repository **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
