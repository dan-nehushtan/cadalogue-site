# CADalogue catalogue site (v0)

One hub for every printable CAD model. A fast, modern front door to Printables, MakerWorld, Thingiverse, GrabCAD, Thangs, Cults3D, MyMiniFactory and Sketchfab.

Plain HTML, CSS and JavaScript with no build step. Three.js (from a CDN) draws every model preview procedurally, so there are no image files.

## Run it

Either double-click `index.html`, or serve the folder (better, because it matches how it runs online):

```
cd site
python -m http.server 8000
```

Then open http://localhost:8000.

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Hero with a 3D "printing" animation, live search suggestions, source marquee, categories, trending rail, collections, new uploads |
| `explore.html` | The catalogue: search, filters (category, source, price, difficulty, supports, format), sort, grid/list view; the filters are kept in the URL. Includes "search this on every library" links |
| `model.html?id=…` | Interactive 3D viewer (rotate, zoom, layer lines, wireframe, filament colours, **print simulation**), where to get it, print settings, licence, related models |
| `collections.html` | Curated shortlists; `?c=<id>` opens one |
| `sources.html` | The 8 libraries, plus one box that searches all of them |
| `about.html` | Problem, comparison, roadmap, creators |

Everywhere: `Ctrl K` (or `/`) opens the command palette, the heart saves models to "Your shelf" (stored in the browser), and the sun/moon button switches the theme.

## Files

```
site/
  *.html                 pages
  assets/css/style.css   design system + all components
  assets/js/data.js      sources, categories, models, collections   ← edit the catalogue here
  assets/js/shapes.js    3D engine: procedural meshes, thumbnails, viewer, hero
  assets/js/ui.js        header/footer, palette, cards, saved, theme, animations
  assets/js/pages/*.js   one script per page
```

## What's real and what's sample data

- **Real:** every "Find on / Search on <library>" link opens that site's live search results.
- **Sample:** the 59 catalogue entries describe common model types, but their creators, stats and print settings are placeholders. The footer says this on every page.

## Next steps (v1: the live index)

1. **Indexer:** a scheduled job that pulls model metadata (title, creator, URL, licence, formats, thumbnails, stats) from each platform's public API or feed, where its terms allow. Store only metadata and link back; never re-host files.
2. **Search:** load the records into Meilisearch or Typesense; swap `CATALOG.MODELS` for an API call (same fields as `data.js`).
3. **De-duplication:** group the same model across platforms (title plus creator plus mesh hash) to fill "Available on".
4. **Print-readiness:** analyse meshes for overhangs and bed fit, which turns the supports and size filters into exact values.

## Live site

**https://dan-nehushtan.github.io/cadalogue-site/**

The main CADalogue repo is private, so GitHub Pages runs from a separate **public** repo, [`dan-nehushtan/cadalogue-site`](https://github.com/dan-nehushtan/cadalogue-site), that only ever contains this `site/` folder. Edit the site here, commit, then republish from the CADalogue repo root:

```
git remote add site-public https://github.com/dan-nehushtan/cadalogue-site.git   # first time only
git subtree split --prefix site -b site-publish
git push site-public site-publish:main
```

GitHub Pages updates about a minute later. Don't edit the public repo directly: the next publish will overwrite it.
