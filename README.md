# Bhargav V Portfolio

Bhargav V’s portfolio, built with Astro. About, Work, and Contact are public. The Work page renders Markdown case studies in a Svelte accordion, and Astro handles page transitions. The production site serves static files and needs no server, database, or credentials.

## Run locally

Use Node.js 24 LTS. Open a terminal in this folder:

```sh
npm ci
npm run dev
```

Open <http://localhost:4321/>.

## Edit the portfolio

| What to edit | File |
| --- | --- |
| Name, location, footer year, page labels, SEO descriptions, and social previews | [src/data/site.json](src/data/site.json) |
| Bio, portrait, experience, tools, education, and writing link | [src/data/about.json](src/data/about.json) |
| Work heading, repositories link, and GitHub profile used for project links | [src/data/work.json](src/data/work.json) |
| Contact copy, email address, details, and links | [src/data/contact.json](src/data/contact.json) |
| Game title, story panels, bosses, and ending | [src/data/game.json](src/data/game.json) |
| Gallery photos, captions, and credits | [src/data/gallery.json](src/data/gallery.json) |
| Project descriptions, links, and images | [src/content/projects/](src/content/projects/) |

### Add a project

Create a Markdown file such as `src/content/projects/my-project.md`:

```md
---
name: "My Project"
category: "Developer tools"
order: 120
stack: ["Astro", "TypeScript"]
live: "https://example.com/"
---

Describe what you built and why. Use Markdown for **emphasis**,
[links](https://example.com/), and lists.
```

- The filename becomes the project anchor, such as `/work/#my-project`. Use lowercase letters, numbers, and hyphens, and keep the filename stable to preserve shared links.
- Projects appear in ascending `order`. Leave it out to place the project after numbered entries. Ties use filename order.
- Optionally add `repo: "my-repo"` to link to a repository under the GitHub profile in `work.json`, or `source: "https://github.com/another-owner/my-repo"` to supply a full source URL.
- For a project thumbnail, place the image in `public/assets/` and add `image: { src: "/assets/my-project.webp", alt: "Screenshot of My Project" }` to the frontmatter.
- `tone` can be `lavender`, `plum`, `blue`, `gold`, or `rose`. Set `featured: true` to apply the featured styling.

### Add a contact link

Add another object to the `links` array in `src/data/contact.json`. Links appear in the order listed.

```json
{
  "label": "Mastodon",
  "href": "https://mastodon.social/@yourname",
  "description": "@yourname"
}
```

Keep commas between objects. To remove a contact link or project, delete its object or Markdown file.

## Portfolio extras

- **Gallery** unlocks when the photography symbol on each public page is clicked. The gallery uses responsive Unsplash images with photographer credits in the lightbox.
- **Chairman and the Storm** appears as a footer shortcut when the About Polaroid is fully scratched. Keyboard users can focus the portrait and press Enter or Space to reveal it. The three illustrated story panels advance by clicking, tapping, or pressing Enter while the artwork is focused.
- **Game controls** use A/D or the left/right arrows to move, Space/W/up to jump, and J/X to strike. On a touch screen, play in landscape and use the arrows to move, A to jump, and B to strike. The question mark opens the controls and rules.
- **Progress** stays in the browser. Gallery and game progress use local storage. The completed Polaroid reveal lasts for the current tab session, and a partial scratch survives navigation within the tab. The footer reset clears all three. Gallery access is a browser-side Easter egg, and its static files are publicly served.

## Verify the production output

```sh
npm run verify
npm run preview
```

`npm run verify` checks Astro and TypeScript, builds `dist/`, and checks the generated routes, internal links, local assets, project entries, and social preview metadata. `npm run preview` serves the built files locally.

The public pages use 1200 × 630 JPEG share cards from [public/assets/social/](public/assets/social/). Set each page’s image path and alt text in [src/data/site.json](src/data/site.json) when replacing a card. The game and Gallery keep their scripts and content out of the public pages’ main bundles.

## Install and use offline

Open the production site over HTTPS or use `npm run preview` on localhost. In a supported browser, use its install command. On iPhone or iPad, open the site in Safari and choose **Share → Add to Home Screen**.

After the first online visit finishes preparing the offline cache, all five routes, local assets, and the game work offline. The gallery page is available offline, while its Unsplash photos and external links need a connection. After a new build downloads, close all open portfolio tabs and app windows to let it take over on the next launch.

## Deploy to Netlify

1. Import the repository in Netlify and select the production branch. Use the repository root as the base directory.
2. Netlify reads [netlify.toml](netlify.toml) and uses Node.js 24, runs `npm run verify`, and publishes `dist`. The included [public/_headers](public/_headers) caches fingerprinted Astro assets for one year.
3. Netlify’s `URL` becomes the default origin for canonical links and share cards. If you want to override that origin, set the `SITE_URL` build variable to the full public URL, such as `https://portfolio.example.com`.
4. After the first deploy, open the live About, Work, and Contact pages, then try both unlocks and share a public link to check its preview.

For a manual deploy, run `SITE_URL=https://your-site.netlify.app npm run verify` and upload `dist/` to the existing Netlify site.

[Netlify’s Astro guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/astro/) · [Netlify build variables](https://docs.netlify.com/build/configure-builds/environment-variables/)
