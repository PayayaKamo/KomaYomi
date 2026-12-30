---
layout: home
titleTemplate: false
description: Choose a KomaYomi reader for your computer, browser, phone or tablet. Learn to share projects, present panels with Slide and browse the Files catalog.
title: KomaYomi（格读）— local-first manga intensive reading

hero:
  name: KomaYomi（格读）
  text: Read manga panel by panel
  tagline: Japanese, Chinese and English on one page — notes and marks pinned to the drawing. Local-first, no account.
  image:
    src: /assets/screenshots/hero-real-library.webp
    alt: Compare reader with three language panes from a real library; the manga artwork is blurred
  actions:
    - theme: brand
      text: Get started
      link: /guide/introduction
    - theme: alt
      text: Compare editions
      link: /guide/editions
    - theme: alt
      text: Slide user guide
      link: https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=en

features:
  - title: Desktop
    details: Scan image folders, detect panels and align translations. Save your notes and artwork in a portable project.
    link: /guide/installation
    linkText: Install and get started
  - title: Mobile
    details: Take a chapter offline on Android, iOS or HarmonyOS NEXT. Check which app and project format your device needs.
    link: /guide/mobile
    linkText: Set up your phone or tablet
  - title: Online
    details: Open a project in a browser, compare languages and download a copy with your edits.
    link: /guide/online
    linkText: Read in a browser
  - title: Slide
    details: Turn panels into a presentation with camera moves and captions. Choose a file for playback, editing or video.
    link: /guide/slide
    linkText: Move between Slide and the reader
  - title: Files
    details: Browse the catalog by title or author. Check which chapters a project covers and whether it is available.
    link: /guide/files
    linkText: Browse the project catalog
  - title: Project files
    details: Decide when to include images, how to move a project and what stays on each device.
    link: /guide/project-files
    linkText: Understand .mnproj files
---

## Why KomaYomi exists

Studying a manga in a second language usually means three windows — the original, a translation, and a dictionary — plus a notes app that never lines up with the page. KomaYomi（格读） puts the same page in Japanese, Chinese and English in one window, cuts it into panels, and lets you pin Markdown notes and marks to the exact drawing. The unit of work is the panel, not the page.

Desktop keeps images in `raw/` and stores panels, notes, tags and annotations as JSON in `data/`. [Online](/guide/online) uses browser storage. [Mobile](/guide/mobile) keeps an imported copy on your device. Before switching devices, [check what travels with a project](/guide/editions).

Author homepages: [X · @payayakamo](https://x.com/payayakamo) · [note · @payayakamo](https://note.com/payayakamo). These are the author's personal pages, not a product site.

## Get started on Desktop

1. **Install or run.** Download a build from [GitHub Releases](https://github.com/PayayaKamo/KomaYomi/releases), or run `npm install && npm run dev` and open `http://127.0.0.1:5173`.
2. **Point it at pages.** Put images under `raw/<volume>/<language>/<chapter>/001.jpg`, or use **File → Open library folder…**.
3. **Open a chapter.** Panels are detected on first open as a draft; read in the compare view, write notes, export.

Full install options, first-run folder layout and panel correction are in [Install & Run](/guide/installation) and [Introduction](/guide/introduction).

## Desktop features

KomaYomi（格读） is at **1.2.0**. The development build also includes [vocabulary CSV export](/guide/notes#vocabulary).

<div class="status-list">
  <div><strong>Reading</strong> — library scanning including multi-work roots; three sidebar page-list layouts; panel detection and manual editing; splitting and renumbering; layout templates; compare reader with per-language masks; an original-page view; the enlarged 1:1 image viewer; previous/next panel across page and chapter boundaries with auto-centring; focus mode and read-only mode.</div>
  <div><strong>Notes and marks</strong> — Markdown notes at page or panel scope; typed notes (Background, Vocabulary, Reaction, one type per enabled language, plus custom types and colours); pins on the artwork with grouped popovers; notes search; a single editor; vector annotations with anchor leaders, isolated per language, with a right-click menu; operation history wired to the undo stack.</div>
  <div><strong>Projects and output</strong> — `.mnproj` projects that save back into the opened file; **Save as…** copies in the desktop app (download fallback in the browser); HTML, PNG, PDF (print) and Word export with annotations baked by default; Xiaohongshu-ready share images; backup ZIP and scheduled backups; cache management; WebDAV sources with an offline write queue; atomic page saves with schema validation, `.bak` rotation and a concurrent-write lock; CLI batch tools.</div>
  <div><strong>Built-in demo</strong> — the desktop installer bundles a demo project (about 65 MB of the installer); open it from the welcome screen to explore a real Japanese/Chinese/English volume, and leave the demo to remove its pages and restore the state you had before.</div>
  <div><strong>Planned</strong> — an in-app image format converter (renaming and splitting live in preprocessing) and broader integration tests.</div>
</div>

Anything marked <Badge type="warning" text="Planned" /> in this site is **not implemented yet**. If a page describes behavior that is not in the code, treat this note as authoritative and the feature as unavailable.

## KomaYomi on GitHub

- Readers · [Desktop](https://github.com/PayayaKamo/KomaYomi) · [Online](https://github.com/PayayaKamo/KomaYomi-online) · [Mobile](https://github.com/PayayaKamo/KomaYomi-mobile)
- Tools · [Slide](https://github.com/PayayaKamo/KomaYomi-slide) · [Files](https://github.com/PayayaKamo/KomaYomi-files)
- To improve this site, edit the [documentation source](https://github.com/PayayaKamo/KomaYomi/tree/main/docs). CI publishes the [generated pages](https://github.com/PayayaKamo/KomaYomi-docs).

## Where to go next

- New here? Read [Introduction](/guide/introduction), then [Install & Run](/guide/installation).
- Want the mental model? Start with [Core Concepts](/concepts).
- Building on the JSON or writing a plugin? Go to [Data Formats](/data-format) and [Layout Templates & Plugins](/extending).
- Stuck on a missing page or a broken export? See [FAQ & Troubleshooting](/faq).

::: tip Documentation languages
English is the primary language. A Chinese translation lives under `/zh/` and a Japanese one under `/ja/`. Each page states its status separately.
:::
