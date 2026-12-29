# Notes

Notes are the reason the panels and alignment exist. A note can hang off a whole page or a single panel; it is written in Markdown and can carry tags, a source and attached screenshots.

<figure class="shot">
  <img src="/assets/screenshots/notes-markdown.webp" alt="Notes panel with Markdown editor, live preview, tags and the overview tab">
  <figcaption>The notes column sits to the right of the stage and can be collapsed. The toolbar above the editor inserts Markdown; the tab bar switches between this page and the global overview.</figcaption>
</figure>

## The problem it solves

A remark like “this translation drops the honorific” stops meaning anything the moment it leaves the balloon it refers to. Notes here stay attached to a page or a panel id, so they survive page reordering, template changes and export. The second problem is retrieval: fifty pages later you need every note tagged `tone`, or everything you learned from one article.

## Page notes and panel notes

| Scope | When to use | Stored as |
| --- | --- | --- |
| **Page** | Overall observations, proofreading remarks, questions about a page. | `scope: "page"`, `panelId: null` |
| **Panel** | Wording, tone, a specific balloon, a translation difference. | `scope: "panel"`, `panelId: "<panel id>"` |

Selecting a panel in the workbench or in the compare reader scopes the next note to that panel. With nothing selected, the note is page-scoped. The editor placeholder tells you which scope is active: *Capture this panel's original text…* versus *Capture observations… for the whole page*.

## Note types

A page or a panel can hold any number of notes, and every note has a type. The built-in types are **Background** (blue), **Vocabulary** (amber) and **Reaction** (red). When a project enables several languages, each enabled language also gets its own type (for example **Japanese** or **Chinese**); disabled languages do not appear.

Every note card uses the same visual grammar everywhere it appears — the notes column, the panel detail view and the in-panel blocks in the compare reader:

- the type colour as a variable, with an 8% tint of it as the card surface;
- a 3 px left bar in the full type colour;
- a small type badge with the type name.

Both light and dark themes keep the tint readable, and a custom colour applies to all three parts at once. Because the type is carried by colour *and* a label, the cards are still distinguishable without colour vision.

The notes column is ordered as filter → list → editor. Notes are grouped by type, and the **All** filter shows every group. Choosing a type chip, or **Add note**, starts a note of that type and moves focus into the editor below the list; clicking a type while a draft is open only retags that draft.

Custom types can be added, renamed, recolored and deleted from the type row; the picker offers a fixed palette plus the current colour. They are stored in `noteTypes` in `data/library.json`, so they travel with the library rather than a browser profile. Notes that still reference a deleted type fall back to Background.

Notes saved before types existed are migrated to Background. When note types were introduced, page documents moved to `schemaVersion: 2`, and the original version-1 file was kept next to it as `<file>.v1.bak` (for example `3.json.v1.bak`). Current page documents are at `schemaVersion: 4`; older files are migrated on read.

The panel detail view embeds the same editor, so a panel note can be written without leaving the page. Switching panels, paging or going back flushes the draft first.

## Pins on the artwork

A note can also point at a spot inside the drawing — the balloon that made you stop, a sign in the background, an onomatopoeia.

1. Write the note text first; a pin without text is refused.
2. Click **Pin on artwork**, then click the artwork. The pin belongs to the note's language, and the status line confirms it: *Pinned in Japanese*.
3. **Remove pin** clears it. While placing, `Esc` cancels.

A pin renders as a small dot in the compare reader and in the panel detail view, coloured by note type. Several notes at the same spot do not stack into an unreadable pile: they collapse into one dot with a count, and clicking it opens a popover listing every note there. Pins are stored in the page JSON with the note, so they survive export and import.

<figure class="shot">
  <img src="/assets/screenshots/note-anchors.webp" alt="Pins on the artwork in the compare reader: small dots inside a panel and an expanded note popover">
  <figcaption>Notes pinned to the artwork show as small dots coloured by note type; clicking one opens a popover listing every note at that spot.</figcaption>
</figure>

## Writing a note

<figure class="shot">
  <img src="/assets/screenshots/notes-editor.webp" alt="Notes editor with Markdown toolbar, Edit / Split / Preview toggle, source and tag fields and the scratchpad">
  <figcaption>The note editor: Markdown toolbar, Edit / Split / Preview, the source and tag fields, and the scratchpad underneath. The scope chip above the editor says whether the next note belongs to the page or a panel.</figcaption>
</figure>

1. Choose a type chip above the list, or click **Add note**. The editor below the list receives focus; if a draft already has content, clicking a type only changes that draft's type.
2. Type Markdown. The toolbar inserts the common syntax:

| Button | Inserts |
| --- | --- |
| **B** | Bold (`Ctrl+B`) |
| *I* | Italic (`Ctrl+I`) |
| • List | Bullet list |
| ❝ Quote | Block quote |
| `</>` | Inline code |
| ↗ Link | Link (`Ctrl+K`) |
| H | Heading |
| S | Strikethrough |
| 1. | Ordered list |
| — | Horizontal rule |

3. Choose the mode: **Edit**, **Split** (editor + preview) or **Preview**.
4. Press `Ctrl+Enter` or click **Add note**.

Rendered output escapes raw HTML; HTML is never executed. Notes written before Markdown support still render as plain text with line breaks.

## Tags

- Type a tag and press `Enter` to add it.
- Tags are stored as an array on the note.
- Usage is aggregated across all pages and offered as suggestions, and the **Filter** row can filter the current page by tag.

Tags are the cheapest way to build a personal taxonomy: `tone`, `mistranslation`, `culture`, `unsure`, `onomatopoeia`.

## Attached images

A note can carry screenshots — useful for a reference page, an edition comparison, or a photo of the printed book you refuse to scan.

- **Paste** an image into the editor, or **drag and drop** it onto the note form.
- **Add images** opens a file picker; each attached image gets a thumbnail with a remove button.
- Images under 400 KB are stored as-is (data URL). Larger images are downscaled to a maximum edge of 1600 px and re-encoded as WebP at quality 0.85.
- Images are stored inside the note's `images` array in the page JSON, so they travel with the page in exports and project files. Very large collections make the JSON bigger; prefer a few cropped references over full pages.

## Sources

Each note can carry a source:

- **URL** — paste a link. The first URL in the note text is filled in automatically. **Fetch title** tries to read the page title with a 5-second timeout; if fetching is blocked, type the title yourself.
- **Free text** — e.g. `ChatGPT conversation 2026-05-12`, a book title or an interview name.

The source is displayed under the note and can be toggled with **Hide source**.

## Copy context for an LLM

**Copy page context** / **Copy context** assembles a prompt from the current page, the selected panel, the note text, tags and sources.

- The copy dialog has an editable **Template prefix**.
- Supported placeholders: `{volume}`, `{chapter}`, `{page}`, `{panel}`, `{notes}`, `{text}`, `{tags}`.
- Edits to the template are remembered automatically.
- **Preview** shows exactly what will be copied; **Copy** puts it on the clipboard.

The default template asks the model to explain language points, tone and cultural background, and to point out misunderstandings. Adjust it once for your preferred tutor style and every later copy follows it.

<figure class="shot">
  <img src="/assets/screenshots/notes-copy-context.webp" alt="Copy-context dialog with an editable template prefix and a preview containing the page, note text, tags and sources">
  <figcaption>The copy-context dialog: an editable template prefix on top, and a preview with the page, note text, tags and sources below.</figcaption>
</figure>

## Overview and search

Open any page and choose **Study notes → Overview / search** to search the whole library.

- Search text in notes, tags and sources.
- Filter by volume, chapter, page number (starting at 1), tag or source.
- Group results by page, panel or date.
- The result header reports how many notes were found across how many pages.
- Click a note to expand it. Click its page or panel number to jump to the original scene.

**Clear filters** resets the current query.

<figure class="shot">
  <img src="/assets/screenshots/notes-overview.webp" alt="Notes overview and search with filters for volume, chapter and tag, grouped results and a jump list">
  <figcaption>Group matches by page, panel or date. The number beside each note takes you back to the page or panel.</figcaption>
</figure>

## Export a vocabulary CSV {#vocabulary}

1. Save one **Vocabulary** note per term. Put the term on the first line and its definition or examples on the following lines. In **Confirm** mode, click **✓** to save the page first.
2. In **Overview / search**, narrow the results as needed. Turn on **Vocabulary only** to preview the entries.
3. Click **Export vocabulary CSV** to download all matching saved **Vocabulary** notes, including any beyond the first 800 shown. The preview filter is optional. Other note types and images are excluded.

`KomaYomi-vocabulary.csv` uses UTF-8 with a BOM and contains one row per note in reading order. The term and definition keep their Markdown. Each row also includes tags, volume, chapter, page, panel (blank for page notes), source title, URL and source text.

If a cell starts with `=`, `+`, `-` or `@`, the export adds a leading apostrophe so spreadsheet apps treat it as text. The original note stays unchanged.

## Scratchpad

The scratchpad is for thoughts that arrive before you know where they belong — the margin of your brain.

1. Type in **Scratchpad** and press `Ctrl+Enter` or **Save**.
2. Later, use **Move to page** or **Move to panel** to file it as a real note.

## Editing and deleting

Each saved note has **Edit**, **Copy context**, **Filter by tag** and delete actions. The **Rendered / Source** toggle on a note switches between the rendered Markdown and its raw text.

Deleting, merging or splitting a panel does not throw its notes away: panel notes become page notes, and annotations keep their position by converting the old panel rectangle into page coordinates. When a page is loaded, notes, annotations and alignment offsets that point at a panel that no longer exists are repaired the same way, so editing the layout never silently deletes work.

Editing reuses the single composer at the top of the notes panel; no second Markdown box opens inside the note card:

- A **Editing an existing note** banner with **Cancel** appears above the editor. Cancel clears the composer and leaves the original note untouched.
- The submit button changes from **Add note** to **Save changes**.
- The **Whole page / Panel** scope toggle is locked while editing, so saving cannot move the note to another scope.
- The note being edited is highlighted in the list; deleting it is the same as cancelling the edit.

## Common pitfalls

- **The note went to the wrong scope.** Check the sentence above the editor: it names the panel number or says *whole page*. Deselect the panel to write a page note.
- **`Ctrl+Enter` did nothing.** Focus must be inside the note editor; the shortcut does not fire from the search field.
- **A pasted screenshot is huge.** Images over the limit are downscaled automatically, but full-page screenshots are still heavy; crop first.
- **A tag filter hides notes.** The **Filter** row is per page and is not the same as the overview filters.
- **Text looks like code.** Fenced blocks need three backticks on their own lines.

<figure class="shot">
  <img src="/assets/screenshots/notes-toolbar-tags.webp" alt="Note editor with the page and panel scope switch, Markdown toolbar, live preview, an attached screenshot and the tag row">
  <figcaption>The note editor: page / panel scope, Markdown toolbar, live preview, an attached screenshot and the tag row.</figcaption>
</figure>

## Related

- [Compare Reader](/guide/compare) — where most notes are born.
- [Export](/guide/export) — how notes become a study document.
- [Keyboard Shortcuts](/guide/shortcuts) — editor and global keys.
