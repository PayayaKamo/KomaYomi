# Compare editions

Use [Desktop](/guide/installation) to organize images and detect panels, or [Online](/guide/online) to work in the browser. For [phones and tablets](/guide/mobile), save a **packaged `.mnproj`**. All four readers below can open it.

## Presentations and the catalog {#tools}

- [KomaYomi Slide](/guide/slide) turns panels from a packaged project into shots. Keep the original `.mnproj` for reading and save a `.kys` for timing, camera moves and captions. [Open the Slide user guide](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=en).
- [KomaYomi Files](/guide/files) lists titles, chapters and package availability. Look for the download button on the title page. A listing can appear before a file is available.

## Choose a reader {#readers}

The tables cover the current source. Check [Mobile installation and release differences](/guide/mobile#install) before choosing a device. A browser connected to the local KomaYomi server has Desktop features. Online runs independently in the browser.

## Opening, saving and working offline

| Edition | What you can open | Where work is saved | Offline use |
| --- | --- | --- | --- |
| Desktop | Image folders, packaged and reference projects | Local files. The desktop app can write back to a linked project. | Local images work offline. Remote images must be cached first. |
| Online | Packaged or reference projects. You can link missing images from a folder. | One browser workspace. Download a new project file to keep a copy. | After the browser loads and caches the app, it can reopen offline while the cache and site data remain available. |
| Android / iOS | Packaged or reference projects. Pick the image folder for a reference project. | An imported copy on the device. The original file stays unchanged. | Imported files work offline. Download the sample once before using it offline. |
| HarmonyOS NEXT | Packaged projects only | A separate local copy for each import | Imported files work offline. No sample downloader. |

**Before switching devices**, save a [packaged project](/guide/project-files) on Desktop or Online. A reference project still needs its image folder. In Online, download your work before opening another project or clearing site data. Neither mobile app exports edits back to the computer.

## Reading and editing

| Edition | Page list and reading layout | Panels, notes and drawing | Export |
| --- | --- | --- | --- |
| Desktop | One or two thumbnail columns or a list. Original, side by side or overlay. | Automatic detection and manual panel editing. Edit notes, place pins and draw annotations. | Project, HTML, PNG, Word, print to PDF and [vocabulary CSV](/guide/notes#vocabulary). |
| Online | The same three page lists. Original, side by side or overlay, with language tabs on touch screens. | Draw panels manually. Edit notes, view imported pins and draw annotations. | Project, HTML, PNG and vocabulary CSV. |
| Android / iOS | Adaptive grid, compact grid or list. Filter to pages with notes. Compare side by side or overlay. Original shows one or two languages depending on width. | Read existing panels. Edit notes and pins on this device. No drawing tools. | None. |
| HarmonyOS NEXT | Thumbnail grid. One language, side by side or stacked. No overlay. | Read existing panels, notes and pins. No editing or drawing tools. | None. |

Only Desktop scans folders, runs panel detection plugins and supports scheduled backups and WebDAV. See [screen layouts](/guide/devices) for desktop window sizes and [mobile setup](/guide/mobile#install) for native apps.

## Returning to a page and reviewing it

All four readers can resume a chapter. On Mobile, [bookmarks and review](/guide/mobile#review) require a build from the main branch. The v0.3.0 downloads predate these features. **Reading position, bookmarks and review dates stay local** and are omitted from the project file.

| Edition | Open bookmarks | Practice |
| --- | --- | --- |
| Desktop | Press `B` to save the selection or page. Outside panel detail, `Shift+B` opens the list for this library. | Name and search bookmarks. Review due items or all matches. |
| Online | Use the same shortcuts. Importing a project again starts a fresh list in this browser. | Search and review due items or all matches. |
| Android / iOS | Tap **☆** in the reader. Open **Bookmarks & review** from the project library or **⋯**. | Choose a language, then reveal the other editions and notes. Review due items or practise all. |
| HarmonyOS NEXT | Tap **+ 书签** in the reader, then **我的书签** in the chapter list. | **看图复习** shows the artwork first. Reveal notes and switch languages at your own pace. There are no ratings or due dates. |

On Desktop, Online, Android and iOS, **Remembered** schedules reviews after 1, 3, 7, 14 and then 30 days. Practising early keeps the existing date. **Again** makes a card due today, and you can retry missed cards at the end of the round. See [Bookmarks and review](/guide/compare#bookmarks-and-review).
