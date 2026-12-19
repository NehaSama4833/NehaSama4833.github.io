# pod/neha

My portfolio, built like an MLOps system. Live at **https://nehasama4833.github.io**

I didn't want a site that only lists what I built. So this one is a project too: every section is a container in a "pod", every project has a hand-drawn notebook, and there's a small robot called Nyx who follows you around. Feel free to poke around, and drag her out of the way if she gets annoying.

## What's inside

- **Home:** about 1,500 words that swarm into shapes. Move your cursor through them.
- **The pod:** 8 containers (Projects, Socials, Research, Writing, Résumé, Contact, Community, Security). Each one opens as a pipeline stage.
- **Nyx:** a 3D robot made with Three.js. Drag her anywhere, double-click to let her roam again.
- **Notebooks:** one per project, with diagrams drawn using Rough.js. Every number in them comes from the project's own repo.
- **Night mode:** the darkness spreads out from the moon button.

## Run it locally

```bash
npm ci
npm run dev      # local dev server
npm run build    # typecheck + production build into dist/
```

Needs Node 22 or newer.

## How it goes live

Every push to `main` runs a GitHub Actions workflow (`.github/workflows/deploy.yml`) that installs exact dependency versions, typechecks, builds with Vite and deploys `dist/` to GitHub Pages. If the typecheck or the build fails, nothing goes live.

## Security

- No backend, no database, no login, no cookies, no analytics.
- Strict Content Security Policy: scripts only come from this site, and inline scripts are blocked.
- three.js, rough.js and the fonts are bundled at build time, so there's no CDN that could swap them.
- The contact chat runs entirely in your browser. Nothing you type gets sent anywhere.

The full threat model, including what's still open, is on the site's Security page. Found something? Email me at nehasharma.byte@gmail.com with "Security report" in the subject. I'll reply within a day.

## Where it's at

Most of the site's behaviour still lives in `src/app.js`, moved over from the original single-file version. Next up: splitting it into typed TypeScript modules (swarm, pod, views, notebooks, Nyx) and adding tests. After that, Nyx gets her own brain: a tiny language model I'm training from scratch.
