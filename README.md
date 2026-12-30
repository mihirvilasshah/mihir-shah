# Mihir Shah — portfolio

A static single-page site: no framework, no build step, no runtime dependencies.

## Deploy to Vercel

**From this folder (quickest)**

```powershell
npx vercel          # first run: sign in and accept the defaults, creates a preview
npx vercel --prod   # publishes the permanent URL
```

Use a lowercase project name when asked, for example `mihir-shah`.

**Or through GitHub (redeploys on every push)**

1. Push this folder to a new GitHub repository.
2. Import it at <https://vercel.com/new>, choose the **Other** preset, leave the build command empty and deploy.

**After the first deploy:** social previews need an absolute image address. In `index.html`, change
`content="/og.png"` to `content="https://YOUR-DOMAIN/og.png"` and deploy again.

## Preview locally

```powershell
python -m http.server 4173
```

Open <http://localhost:4173>.

## Editing

| What | Where |
|---|---|
| Text, projects, links | `index.html` |
| Colours, type, spacing | top of `assets/styles.css` |
| Sky and liquid-metal shaders | `assets/gl.js` |
| Particle name, flashlight, dialogs, filters | `assets/main.js` |
| Résumé | replace `assets/Mihir-Shah-Resume.pdf` |

Years of experience, the Bengaluru clock and each side project's "Updated" date refresh by themselves.
`vercel.json` sets a strict Content-Security-Policy, so inline scripts and `style` attributes are blocked.
If you add an outside resource (analytics, images, fonts), allow its domain there.

Client names are deliberately left out of the case studies and résumé.
