---
description: Move projects between KomaYomi readers and Slide, choose between .mnproj, .kys and video, and open the official presentation guide.
---

# KomaYomi Slide

**[Open the official Slide guide](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=en)** · [Editor](https://payayakamo.github.io/KomaYomi-slide/?lang=en) · [Web player](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=en)

Slide turns a sequence of panels into a presentation or a silent video. Use the **editor** to frame shots, set timing and add captions. Use the **player** to present a `.kys` or a packaged `.mnproj` in a browser. Opening a file in the player leaves the editor draft untouched until you confirm a switch to editing.

## Bring panels and translations into Slide {#import}

1. On Desktop or [Online](https://payayakamo.github.io/KomaYomi-online/), save a [packaged project](/guide/project-files) with the images inside. For a reference project, link the missing images in the reader first.
2. In Slide, choose **Open project**, select the `.mnproj` and set **Image language**. Slide skips hidden chapters, excluded pages and pages without that edition.
3. Check **Include translation notes as text layers** to make captions editable. To include a custom note, add the `translation` tag in the reader before packaging.

Each panel becomes a shot in reading order. A page without valid panels gets one full-page shot. If you only have images, a ZIP or a CBZ, start with **New project** → **Import pages** in the editor.

## Which file should I send? {#share}

| Goal | Choose under **Export** | What the file contains |
| --- | --- | --- |
| Present or keep editing | **Slide project** · `.kys` | Original images, editable captions, camera paths and timing. Send the file with the [player link](https://payayakamo.github.io/KomaYomi-slide/?view=player&lang=en). The link carries no project data. |
| Read in KomaYomi | **KomaYomi Reader** · `.mnproj` | One volume, one chapter and one image language. Shots become numbered panels and captions become translation notes. Keep the `.kys` for animation. |
| Show only the framed result | **Video** · MP4 or WebM | A silent sequence. The browser chooses the format. Keep the tab visible until the download starts. |

::: tip Keep both source files
Keep the original reader project for other languages, drawings and notes outside the conversion. Slide keeps one local draft per site and browser profile. Choose **Save .kys** before switching projects, changing devices or clearing site data. Both project formats include the full original artwork, even outside the camera frame.
:::

[Compare editions](/guide/editions) · [Slide import limits and recovery](https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=en#format) · [Source code](https://github.com/PayayaKamo/KomaYomi-slide)
