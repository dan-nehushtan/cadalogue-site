<div align="center">

<img src="assets/icon-512.png" width="84" alt="CADalogue logo">

# CADalogue

### Every CAD model. One search.

Search **Printables, MakerWorld, Thingiverse, GrabCAD, Thangs, Cults3D, MyMiniFactory and Sketchfab** at once. Every model gets a 3D preview and filters built for 3D printing.

**[Open CADalogue →](https://dan-nehushtan.github.io/cadalogue-site/)**

[![Live site](https://img.shields.io/badge/live-open%20the%20site-ff3d7f?style=for-the-badge)](https://dan-nehushtan.github.io/cadalogue-site/)
[![GitHub stars](https://img.shields.io/github/stars/dan-nehushtan/cadalogue-site?style=for-the-badge&color=ffb703&label=stars)](https://github.com/dan-nehushtan/cadalogue-site/stargazers)
[![Discussions](https://img.shields.io/github/discussions/dan-nehushtan/cadalogue-site?style=for-the-badge&color=7b61ff)](https://github.com/dan-nehushtan/cadalogue-site/discussions)

<img src="assets/og.png" alt="CADalogue: every CAD model, one search" width="820">

</div>

## Why

Finding one printable file today means opening eight tabs. One site has the STL, another has the print-ready 3MF, a third has the STEP you need to edit it, and a fourth charges £4 for something free elsewhere. The big libraries also feel dated: slow pages, cluttered grids, and no way to filter by "prints without supports" or "fits my bed".

CADalogue is the front door to all of them.

## Features

- **One search, every library.** Results from the catalogue, plus one-click searches on all 8 major sites.
- **Filters for printing.** Free or paid, no supports needed, print time, difficulty, and file format (STL, 3MF, STEP).
- **3D preview of every model.** Rotate, zoom, change filament colour, show layer lines, and watch a simulated print.
- **Compare sources.** See where each model lives, its licence and its formats, side by side.
- **Collections.** Hand-picked shortlists, from "your first week with a printer" to "game night".
- **Fast and private.** No account, no tracking cookies. Press `Ctrl K` anywhere to search.

## Screenshots

| Home | Explore |
| --- | --- |
| <img src="assets/screens/home.jpg" alt="Home page"> | <img src="assets/screens/explore.jpg" alt="Explore with filters"> |
| **Model page with 3D viewer** | **Collections** |
| <img src="assets/screens/model.jpg" alt="Model page"> | <img src="assets/screens/collections.jpg" alt="Collections"> |

## ⭐ Like it?

If CADalogue saved you a few tabs, **[star this repo](https://github.com/dan-nehushtan/cadalogue-site)**. It helps other makers find it.

## Get in touch

| | |
| --- | --- |
| 💬 Ideas, questions, feedback | [Start a discussion](https://github.com/dan-nehushtan/cadalogue-site/discussions) |
| 📚 A library we should add | [Suggest a library](https://github.com/dan-nehushtan/cadalogue-site/issues/new?template=suggest-library.yml) |
| 🎨 Creators: add, fix or remove a listing | [Creator request](https://github.com/dan-nehushtan/cadalogue-site/issues/new?template=creator-request.yml) |
| 🐛 Something's broken | [Report a bug](https://github.com/dan-nehushtan/cadalogue-site/issues/new?template=bug.yml) |

## Roadmap

- [x] **v0: the front door.** Catalogue UI, filters, 3D previews, collections, cross-library search
- [ ] **v1: the live index.** Real listings pulled from each platform, de-duplicated across sites
- [ ] **Creators: upload once.** One upload, found by everyone searching every library
- [ ] **Connect Claude.** Send Claude-made parts to CADalogue, or start from a similar parametric model and tweak it instead of designing from scratch
- [ ] **v2: print-readiness scores.** Overhang, wall-thickness and bed-fit checks as exact filters
- [ ] **v3: design → print.** Can't find it? Describe it, and CADalogue designs it for you

## A note on the catalogue

This preview uses **sample entries** to show the experience. Their creators, stats and print settings are placeholders. The "Search on …" links are live and open real results on each library. CADalogue never re-hosts files: every click goes back to the creator's original page.

## Run it locally

Plain HTML, CSS and JavaScript with no build step. The 3D previews are drawn procedurally with [three.js](https://threejs.org).

```bash
python -m http.server 8000   # then open http://localhost:8000
```

---

<div align="center"><sub>© 2026 CADalogue. All rights reserved. Model names and files belong to their creators and platforms.</sub></div>
