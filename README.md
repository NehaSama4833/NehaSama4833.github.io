# pod/neha

My portfolio, built like an MLOps system. Live at **https://nehavoc.dev**

I didn't want a site that only lists what I built. So this one is a project too: the home page is one long line that is secretly a training loss curve, every project has a hand-drawn notebook, and there's a small robot called Nyx who answers questions about me. Feel free to poke around, and drag her out of the way if she gets annoying.

## What's inside

- **Home:** one lazy line. It's a loss curve, and it goes down eventually. Seven things lie around on it, and each one opens a page. It's also a string: pull it, and the number next to "loss" is the real mean squared error of the mess you made.
- **The things:** boxes for Projects, a flask for Research, a suitcase for the Résumé, a mailbox for Contact, a pencil for Writing, a fire for Community and a kite for Socials.
- **Projects:** the same line, only longer. Every project has its own drawing, and each one is a hint: fuuin scans pickle files, so it's a jar of pickles.
- **Research:** here the line draws the results. Every finished study is a small bar chart in one stroke, with the real numbers. Studies that are still running get dots until I trust them.
- **Contact, Writing, Community, Socials:** a mailbox, a pencil that writes the line, a whole crowd around one campfire, and six kites that Nyx has to hold.
- **Résumé:** the line is a staircase. Every step has its month and its drawing, and the last one is dotted, because it hasn't happened yet.
- **Security:** the threat model lives at [/security/](https://nehavoc.dev/security/), linked from the pod/neha notebook.
- **Nyx:** a robot who strolls along the line with an umbrella. She's a puppet: photos of a 3D model, cut into parts, so she's light enough for any laptop. Drag her anywhere, double-click and she goes back to her place. Click her and ask about me, or paste a job ad and she checks it line by line. Her brain is a tiny language model trained from scratch that runs in your browser. Watch her think in [her notebook](https://nehavoc.dev/projects/nyx/). How it works, and how a new version gets released: [`nyx/`](nyx/README.md).
- **Try it yourself:** the [plumbline](https://nehavoc.dev/projects/plumbline/) and [mihari](https://nehavoc.dev/projects/mihari/) notebooks have a slider that runs the experiment again in your browser. Tests check that it agrees with the real results.
- **Search:** press Ctrl K (or `/`) anywhere. If nothing fits, Nyx has a go at it.
- **Résumé:** a timeline with real dates (`src/career.ts`), and skills you can click to see where I used them.
- **Links:** every page, notebook and study has its own address, like [/projects/plumbline/](https://nehavoc.dev/projects/plumbline/) or [/research/osen/](https://nehavoc.dev/research/osen/). Each one is a real page with its own text and preview, so Google can read it and a shared link shows what it's about. The browser's Back button works everywhere, and old links with a `#` still open.
- **Notebooks:** one per project, with diagrams drawn using Rough.js. Every number in them comes from the project's own repo.
- **Night mode:** the darkness spreads out from the moon button.

## Run it locally

```bash
npm ci
npm run dev      # local dev server
npm run build    # typecheck + production build into dist/
```

Needs Node 22 or newer.

## How it goes live (and keeps itself updated)

The site has no server. Instead, a pipeline in GitHub Actions (`.github/workflows/deploy.yml`) runs on every push and **every night at 02:53 IST**:

1. **Ingest** (`scripts/ingest.ts`): pulls my public repos from the GitHub API, my posts from Medium's RSS feed, my talks from `content/talks.json`, and this pipeline's own run history. The Writing page draws those runs and shows the log of the last one, so nothing on that chart is made up.
2. **Validate** (`scripts/contract.ts`): a data contract. Repo counts and dates must make sense, links must match an allow-list, and text is cleaned. If anything fails, the run stops and the old site stays up.
3. **Check my own numbers** (`scripts/claims.ts`): every result on this site is compared with the results file in the repo it came from. 97 numbers, 19 repos. If one isn't true any more, nothing is deployed. `npm run claims` does the same check by hand.
4. **Nyx reads my newest article** (`src/newest.ts`): its title, date and link go onto her fact sheet by themselves. Then she gets asked about it (`scripts/nyx-reads.ts`). If she doesn't know it, nothing is deployed. She doesn't need new training for that, because she reads her facts instead of learning them by heart.
5. **Build + deploy**: typecheck, Vite build, GitHub Pages.

So new repos, new posts and the repo count update by themselves. To show a new project on the Projects page, add the `portfolio` topic to its GitHub repo. To add a talk, add one entry to `content/talks.json`.

The résumé people can download is made from my résumé doc: export the doc as HTML, then run `npm run resume -- "the file.html"`. My phone number is cut out before the PDF is made.

```bash
npm test                 # data contract, links, layout, résumé and Nyx's honesty tests
npm run exam             # grades Nyx on questions she never studied
npm run ingest:fixtures  # run the pipeline on sample data, offline
npm run claims           # is every number on this site still true in its repo?
npm run previews         # redraw the preview cards after changing a result
```

GitHub pauses scheduled runs if a repo has no activity for 60 days. If the nightly update stops, re-enable it from the Actions tab.

## Security

- No backend, no database, no login, no cookies, no analytics.
- Strict Content Security Policy: scripts only come from this site, and inline scripts are blocked.
- rough.js and the fonts are bundled at build time, so there's no CDN that could swap them.
- The contact chat and Nyx run entirely in your browser. Nothing you type gets sent anywhere.
- Nyx can only state what's on [her fact sheet](nyx/fact-sheet.md), and a test blocks the deploy if that breaks.
- Another test reads the résumé PDF and blocks the deploy if there's a phone number in it.

The full threat model, including what's still open, is on the site's [Security page](https://nehavoc.dev/security/). Found something? Email me at nehasharma.byte@gmail.com with "Security report" in the subject. I'll reply within a day.

## Where it's at

Most of the site's behaviour still lives in `src/app.js`, moved over from the original single-file version. The pipeline and its tests are TypeScript already, and so are the first pieces taken out of it: links (`route.ts`), where Nyx stands (`nyx-spot.ts`), the spacing of the project bubbles (`spread.ts`), and Nyx's brain and chat (`nyx-brain.ts`, `nyx-worker.ts`, `nyx-chat.ts`).
