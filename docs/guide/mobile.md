# KomaYomi Mobile on phones and tablets

To take a book with you, save a **packaged project** (`.mnproj`) with the images included. Once imported, it opens offline without a connection to your computer. If you need to edit on several devices, [compare the editions](/guide/editions) first.

## Choose a build {#install}

The table covers [Mobile v0.3.0](https://github.com/PayayaKamo/KomaYomi-mobile/releases/tag/v0.3.0). The new page layouts, bookmarks, review and Android / iOS project export require a [build from the main branch](https://github.com/PayayaKamo/KomaYomi-mobile/blob/main/CHANGELOG.md). The v0.3.0 downloads predate these features. See [all releases](https://github.com/PayayaKamo/KomaYomi-mobile/releases) for other versions.

| Device | How to install |
| --- | --- |
| Android 7.0 or later | Download and install the **Universal APK** from the release page. For a 64-bit ARM device, the **arm64-v8a APK** is a smaller download. Android cannot install the `.aab` directly. |
| iPhone / iPad | The release has no iOS installer. Use Xcode and CocoaPods on a Mac to [build and sign the app from source](https://github.com/PayayaKamo/KomaYomi-mobile#ios). |
| HarmonyOS NEXT, API 12 or later | The separate reader has a Simplified Chinese interface. The preview HAP is unsigned. [Set up signing in DevEco Studio](https://github.com/PayayaKamo/KomaYomi-mobile/tree/main/harmony) before running it on a device. |

::: warning Before upgrading or changing devices
Notes and reading progress belong to the imported copy on this device. The original file stays unchanged. On Android and iOS, [export a copy](#export) from a source build. If you use v0.3.0, keep a separate record of important notes. On Android, install updates over the existing app. Uninstalling the app or removing a project deletes the corresponding local data.
:::

## Move a project to your device {#import}

1. Finish and save the [panel layout](/guide/panels) on Desktop. Mobile reads existing panels but cannot detect or redraw them.
2. Save a [packaged project](/guide/project-files) on Desktop or Online. Copy the `.mnproj` to your device and leave it zipped.
3. In the library, tap **Open project…** and pick the file. Choose a volume, chapter and page. If import is disabled on Android or iOS, switch back to **Edit**.

**Only have a reference project?** Android and iOS also prompt for the image folder. For an image at `raw/Vol1/ja/1/001.png`, select `raw`, the folder containing `Vol1`. The app copies matching images to the device. Skipping the folder leaves placeholders. HarmonyOS NEXT requires a packaged project.

**Want to try a sample?** In an empty library on Android or iOS, tap **Open sample project**. The first download is about 65 MB. Later visits can use the cached archive offline. Removing the sample deletes its notes but keeps the downloaded archive.

## Choose a page in a source build {#pages}

Android and iOS remember your choice of **Grid**, **Compact** or **List**. HarmonyOS NEXT has the same options under **网格**, **紧凑** and **列表**. The grids adapt to screen width. The list shows which languages are available on each page. Tap **With notes** (**笔记** and a count on HarmonyOS) to filter without changing page numbers. Tap again to show all pages.

## Compare pages on Android and iOS {#read}

1. Tap the artwork to show the controls, then **⋯** to open **Display settings**. In **Compare**, choose **Side by side** or **Overlay**. To practise a line, enable **Mask**, tap a language to hide the translation and tap again to check it.
2. Set **Navigation unit** to **One panel**. **Prev panel** and **Next panel** continue across page boundaries. Double-tap a panel to enlarge the same crop in each language. Switch to **Original** for the uncropped page.
3. Tap **Notes**, choose the full page or a panel, then tap **Add note**. Enter the text and tags. To mark a line of dialogue, tap **Pin to image**, choose the language and tap the artwork. Tap **Save**.
4. Next time you open the project, tap **Continue reading** to restore your page, panel, layout and language settings.

## Export a copy from an Android or iOS source build {#export}

1. Save your notes, return to the chapter list and tap **Export a copy**. You can also export in read-only mode.
2. Choose **With images** to take the artwork, pages, panels and notes to another device. For a smaller file, choose **References** and bring the original image folder separately. This also works if some images are missing or the archive is too large.
3. Tap **Save a copy…** and choose a new filename in the system picker. After **Project copy saved** appears, transfer the new `.mnproj` to your computer and check the notes in Desktop or Online.

Both formats omit reading history, bookmarks, review progress, desktop templates and edit history. HarmonyOS NEXT cannot export a project.

## Read on HarmonyOS NEXT {#harmony}

Switch between **并排对照** (side by side) and a single language. Tap **下一格** for the next panel or the panel count in the middle to return to the full page. Pinch to zoom, drag to pan and double-tap to reset. Tap **笔记** or a pin to read imported notes. The preview is read-only and has no overlay or sample downloader.

If a large project fails to import, split it on the computer. The archive and its expanded contents each have a 1 GiB limit, with up to 16,000 files and folders in total. The manifest, library configuration and page JSON share a 32 MiB limit.

## Bookmarks and review {#review}

These features are in the [development source](https://github.com/PayayaKamo/KomaYomi-mobile/blob/main/CHANGELOG.md). **The v0.3.0 downloads do not include them.**

- **Android / iOS** — Tap **☆** on a page or panel. Open **Bookmarks & review**, then choose **Review due** or **Practice all**. Pick a language, try to recall the meaning and tap **Show answer**. Choose **Remembered** to schedule another review or **Again** to retry at the end of the round.
- **HarmonyOS NEXT** — Tap **+ 书签** on a page or panel. Open **我的书签** from the chapter list and choose **复习到期项** (due) or **复习全部** (all). Tap **查看笔记和译文** to reveal the answer or **收起** to return to the original prompt. Wide landscape screens show the artwork beside the notes. Grade the card with **记住了** (remembered) or **再练一次** (again). This build also adds **上下对照** for stacked comparison in portrait orientation.

Correct answers schedule reviews after 1, 3, 7, 14 and then 30 days. An early correct answer keeps the original date. Missed cards remain due today and can be retried at the end of the round. Skipping a card leaves its schedule unchanged. Practice preserves your reading position.
