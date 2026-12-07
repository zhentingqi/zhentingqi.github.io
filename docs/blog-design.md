# Blog design spec (direction B2, "Reading Room")

Blog posts live at `/blogs/<slug>/` inside the personal site, under the site's top bar. It is English-only, text-first, and
serif-led. The feel is a quiet university press page: cream paper, one dark crimson, hairline
rules, no cards, no shadows, no decorative motion.

## Principles

1. Reading comes first. One 620px column of serif text; everything else serves it.
2. Crimson is a signal, not a surface. It marks the kicker, note numbers, links, the progress
   line, and the one series in a chart that matters. Nothing is filled with it.
3. Media is part of the argument. Figures, video, and interactive figures sit in the flow with
   a numbered caption, and may span the text and margin columns when they need the width.
4. No ornament. 1px rules, no drop caps, no gradients, no entrance animation. Images and
   videos have 12px rounded corners; rules, code blocks and controls stay square.

## Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#FAF7F0` | `#171411` | Page background |
| `--surface` | `#F1ECE1` | `#211D19` | Code blocks, thumbnails, figure controls |
| `--ink` | `#1C1A17` | `#EAE4D9` | Body text, titles |
| `--muted` | `#6A645C` | `#A69E92` | Metadata, captions, margin notes |
| `--rule` | `#E0D9CC` | `#37312A` | Hairlines |
| `--crimson` | `#8E1B2B` | `#DD8A90` | Accent (see principle 2) |

Charts use ink for axes, muted for secondary series, and crimson for the series being discussed.
Raster figures keep a white plate in dark mode so plots from papers stay legible.

## Type

| Role | Font | Desktop | Phone |
|---|---|---|---|
| Body | Goeist Serif 400 | 17px / 1.6 | 16.5px / 1.6 |
| Post title | Newsreader 500 | 44px / 1.04 | 31px / 1.08 |
| Section heading (h2) | Newsreader 500 | 26px / 1.15 | 23px / 1.2 |
| Subheading (h3) | Newsreader 500 italic | 21px / 1.25 | 19px / 1.3 |
| UI, metadata, captions, notes | Instrument Sans 400/600 | 13px / 1.5 | 13px / 1.5 |
| Code | JetBrains Mono 400 | 13.5px / 1.6 | 13px / 1.6 |

The whole site, home page included, uses the same three faces by role: Newsreader for titles
and headings, Goeist Serif for running text, Instrument Sans for small UI text (the top bar,
dates and labels, badges, buttons, captions, tables, the byline, footers). JetBrains Mono appears
only where there is code. The root layout loads the three; on the home page they are the Tailwind
classes `font-serif`, the default body face, and `font-sans`. The one exception is the name at the
top of the home page, which is set in Goeist Serif at display size.

Goeist Serif (npm `goeist`) is a rounded take on Geist Serif. It has one weight and no italic, so
bold and italic in the running text are synthesized by the browser; keep small bold labels in
Instrument Sans, which has real weights. Its letters are large for their point size, so the body
is set smaller than the titles' scale would suggest. Chinese names and stray CJK fall back to
the system Songti / Noto Serif CJK.

## Layout

- Page container: 880px, made of a 620px text column, a 40px gap, and a 220px margin column.
- From 1020px up, notes and citations sit in the margin column beside the sentence they
  belong to. Below that, the margin column disappears and a note opens in place when its
  number is tapped.
- A post with no notes or citations has nothing for the margin column, so its text is centered
  instead: a 730px column in the middle of the page, set in 17.5px type on wide screens.
- Figures and videos are set at the width of the text. `wide` is available for one that needs
  all 880px, but posts do not use it by default.
- Phone gutters are 20px. Display math, tables, and code scroll horizontally inside their own
  box; the page itself never scrolls sideways.

## Navigation

- The whole site has one top bar, pinned above every page: About, Publications, Blogs, and
  the theme toggle. It is rendered by the root layout, so it never changes or reloads.
- The home page holds three views under that bar and switches between them in place. About
  has the bio, research, news, and selected publications. Publications lists every paper.
  Blogs is a gallery of every post: cards two to a row, each with the post's preview picture
  (its card, see "Link previews" below), date, title and description, two to a row with
  no lead card. The view is kept in the URL hash (`/#publications`, `/#blogs`).
  Switching is animated: the underline in the bar slides to the new tab and the view fades up.
  Moving between pages (into a post from the gallery, or back) fades the new page in the same
  way. Nothing animates when a page first loads.
- A post opens under the same bar, with Blogs marked. It has a kicker, title, standfirst,
  metadata, then an inline two-column contents block. A 4px crimson line along the bottom of the
  viewport shows reading progress. A Contents button fixed at the left (bottom-left on
  phones) opens the table of contents with the current section marked. Button and panel are one
  piece: the panel slides in from the left edge and carries the button with it, and the same
  button closes it. The panel is only as tall as its list; a long list fills the window
  with the same gap under the top bar as above the bottom edge, and scrolls inside. From 1440px up (1560px for a post with margin notes) the pair fits in
  the margin and stays open across jumps. A click anywhere outside the panel closes it at
  every width.
- Footer of a post: references, tags, previous and next. Tag pages live at `/blogs/tags/`.
  There is no separate blog home: `/blogs/` forwards to the Blogs view. Old `/blog/...` addresses forward
  to their `/blogs/...` equivalents.

## Components available in posts

| Component | What it does |
|---|---|
| `<Sidenote>` | Numbered margin note |
| `<Cite k="key" />` | Numbered margin citation; also listed under References. Entries are read from `content/blog/references.bib` (BibTeX), which you create when the first post needs it |
| `<Figure src caption wide />` | Image with a numbered caption; size is read at build time so the page never shifts. Clicking it opens it enlarged |
| `<Video src caption loop />` | Video with controls; `loop` plays it muted like a GIF, with a pause button. Add `controls` for a progress bar, or `ambient` for no controls at all |
| `<FigureTabs>` | Several images in one numbered figure, switched by tabs |
| `<PostLinks paper arxiv code cite />` | The row of buttons at the top of a post about a paper, each with its icon; a button is left out when its address is not given |
| `<PostRef slug="EoM" />` | A pointer to another post, set between two paragraphs: a tinted block with that post's picture, title and standfirst |
| `<Embed src title height />` | A self-contained page of the post (a demo kept under `public/blogs/<slug>/`), framed and captioned like a figure. `fit` lets the page report its own height; `minWidth` makes a narrow screen scroll it sideways |
| `<Callout label>` | A light grey, slightly smaller block. All callouts look the same; the small label (Definition, Takeaway, Comment) says which kind it is |
| Interactive figures | None yet. Put a client component in `src/components/blog/interactive/`, wrap it in `FigureShell`, and register it in `src/app/blogs/[slug]/page.tsx` |
| Fenced code, `$math$`, `$$math$$`, tables | Shiki, KaTeX, GFM |

## Writing a post

Add `content/blog/<slug>.mdx` and put its media in `public/blogs/<slug>/`.

```yaml
---
title: Why an auction can replace an orchestrator
description: One or two sentences, used as the standfirst, in lists, and in RSS.
date: 2026-11-12
type: paper          # note | paper | essay | project
tags: [multi-agent, mechanism design]
authors: [Zhenting Qi, Yilun Du]  # optional; names from content/people.toml
thumb: /blogs/<slug>/thumb.png    # optional: shown in the gallery while the post has no card
---
```

Authors come from the profile library, `content/people.toml`: one entry per person with
`name`, `affiliation`, `avatar` (a square photo in `public/people/`, 256px or larger) and `url`
(their homepage; `/` for this site). A post lists names only; under the title each author gets
a 26px round photo beside the name, or their initials on a grey disc while the library has no
photo for them, followed by the numbered affiliations. Photo and name are one link to the
homepage: other sites open in a new tab, and the name turns crimson on hover. An entry written
as `{ name, affiliation, avatar, url }` covers a one-off guest or a different affiliation on a
single post.

Link previews: every post has one preview picture, `public/blogs/<slug>/card.jpg` (1200x630),
with its title and authors on it. It is the picture X, Slack and iMessage show for the post's
URL, and the post's card in the Blogs gallery. `python3 scripts/make_social_card.py <slug>
--art picture.jpg` draws it over a background picture; without `--art` it draws the blog's own
paper look. The background picture is not kept on the site, only the finished card. The title
is on the picture because X shows the picture alone. Run the script again when the title or
the authors change.

Headings are numbered automatically: `##` gets 1, 2, 3, `###` gets 1.1, and `####` gets 1.1.1.
Acknowledgements, Citation, References and appendices are left unnumbered. The contents block
lists the `##` headings, and the side panel lists all three levels. RSS is served at `/blogs/rss.xml`.
