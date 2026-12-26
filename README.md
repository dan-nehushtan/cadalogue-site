<div align="center">

<img src="assets/icon-512.png" width="84" alt="CADalogue logo">

# CADalogue

### Every CAD model. One search.

Search **Printables, MakerWorld, Thingiverse, GrabCAD, Thangs, Cults3D, MyMiniFactory and Sketchfab** at once. See live results from several libraries on one page.

**[Open CADalogue →](https://cadalogue.co.uk/)**

[![Live site](https://img.shields.io/badge/live-open%20the%20site-ff3d7f?style=for-the-badge)](https://cadalogue.co.uk/)
[![GitHub stars](https://img.shields.io/github/stars/dan-nehushtan/cadalogue-site?style=for-the-badge&color=ffb703&label=stars)](https://github.com/dan-nehushtan/cadalogue-site/stargazers)
[![Discussions](https://img.shields.io/github/discussions/dan-nehushtan/cadalogue-site?style=for-the-badge&color=7b61ff)](https://github.com/dan-nehushtan/cadalogue-site/discussions)

<img src="assets/og.png" alt="CADalogue: every CAD model, one search" width="820">

</div>

## Why

Finding one printable file today means opening eight tabs. One site has the STL, another has the print-ready 3MF, a third has the STEP you need to edit it, and a fourth charges £4 for something free elsewhere. The big libraries also feel dated: slow pages, cluttered grids, and no way to filter by "prints without supports" or "fits my bed".

CADalogue is the front door to all of them.

## Features

- **Real models, live.** Thingiverse, MyMiniFactory and Sketchfab in one list, plus one-click searches on the rest.
- **Compare sources.** See where each model lives, who made it and whether it's free.
- **Today's picks and 50 topic pages,** each with a print tip.
- **STL and 3MF viewer.** Drop in your own file to see its real size inside your printer, check it fits, and drag through the print layer by layer. The file is never uploaded.
- **Fast and private.** No account, no tracking cookies. Press `Ctrl K` anywhere to search.

## Screenshots

| Home | 3D viewer |
| --- | --- |
| <img src="assets/screens/home.jpg" alt="Home page"> | <img src="assets/screens/model.jpg" alt="3D viewer"> |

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

- [x] **v0: the front door.** Live models from three libraries, topic pages, collections, 3D viewer
- [x] **v1: drop in your own file.** Any STL or 3MF inside your own printer, to scale, without uploading it
- [ ] **Creators: upload once.** One upload, found by everyone searching every library
- [ ] **Connect Claude.** Send Claude-made parts to CADalogue, or start from a similar parametric model and tweak it instead of designing from scratch
- [ ] **v2: print-readiness scores.** Overhang, wall-thickness and bed-fit checks as exact filters
- [ ] **v3: design → print.** Can't find it? Describe it, and CADalogue designs it for you

## A note on the models

Titles, pictures, creators and likes come live from each library, and every click goes back to the creator's original page. CADalogue never re-hosts files. Shapes marked **Demo** were drawn by us for the 3D viewer.

## Run it locally

Plain HTML, CSS and JavaScript with no build step. The 3D previews are drawn procedurally with [three.js](https://threejs.org).

```bash
python -m http.server 8000   # then open http://localhost:8000
```

---

<div align="center"><sub>© 2026 CADalogue. All rights reserved. Model names and files belong to their creators and platforms.</sub></div>
