# Keyboard Shortcuts

One page for every key and mouse gesture. Single-key shortcuts are ignored while focus sits inside a text field, so typing a note never flips the view mid-sentence.

## What this page solves

Shortcuts are scattered across the library, the workbench, the compare reader and the notes editor. Rather than hunting through each chapter, keep this page open while you learn the workflow, or print it and tape it next to the monitor.

## Global

| Key | Action |
| --- | --- |
| `[` | Previous page (crosses chapter boundaries). |
| `]` | Next page (crosses chapter boundaries). |
| `←` / `→` | Previous / next page following the reading direction; vertical reading uses `↑` / `↓`. |
| `P` | Switch to the panel workbench. |
| `C` | Switch to the compare reader. |
| `O` | Switch to the original-page view. |
| `S` | Show or hide the library sidebar. |
| `N` | Show or hide the notes column. |
| `B` | Toggle the bookmark on the selected panel or the panel open in detail. With no selection or in Original view, bookmark the whole page. |
| `Shift+B` | Open [Bookmarks and review](/guide/compare#bookmarks-and-review) outside panel detail. |
| `E` | Open the export dialog (when a page is open). |
| `R` | Enter or leave focus mode. |
| `Esc` | Leave focus mode (when no dialog is open). |
| `?` | Open the keyboard and actions help. |
| `Ctrl+Z` | Undo the last panel change. |
| `Ctrl+Shift+Z` | Redo. |
| `Ctrl+Y` | Redo (alternative). |

In read mode the editing shortcuts (`Ctrl+Z`, `Ctrl+Y`, save, panel and annotation keys) do nothing; page turning and the view switches still work.

## Focus mode

Press `R` or click `⛶` in the top bar to enter: the top bar, stage toolbar, panel section rail and status bar fold away so the page fills the window. It does not change the edit/read mode. Leave with `Esc` (when no dialog is open), `R` again, or by double-clicking empty space on touch devices. The state is remembered across sessions. A short tip names the exit gesture on entry, then fades out and never covers the artwork.

## File

| Key | Action |
| --- | --- |
| `Ctrl+O` | Open a project file (`.mnproj`). |
| `Ctrl+S` | Save the current page. |
| `Ctrl+Shift+S` | Save to the linked project file — writes the whole library back into the opened `.mnproj`. |

These file shortcuts work even while typing, matching desktop apps. In read-only mode, and when no project is linked, saving is refused with an explanation instead of writing.

There is no shortcut for **File → Save as…**: it always asks for a destination, so it stays a deliberate menu action.

## Panel workbench

| Key / gesture | Action |
| --- | --- |
| Drag a box | Move the panel. |
| Drag a corner or edge handle | Resize in eight directions. |
| Double-click empty space | Add a default panel. |
| Drag on empty space | Draw a panel. |
| `Shift` + drag | Constrain the new panel to a square. |
| `Alt` + drag | Disable snapping. |
| `Ctrl`-click / `Shift`-click | Add or remove a panel from the selection. |
| Arrow keys | Nudge the selection by 0.2% of the page. |
| `Shift` + arrow keys | Nudge by 1%. |
| `Delete` / `Backspace` | Delete the selected panels (or the selected annotation). |
| `Enter` | Save (Confirm mode). |
| `Esc` | Discard changes (Confirm mode); otherwise leave the annotation tool or deselect a mark. |

The annotation toolbar has no letter shortcuts; it is mouse-only. `Esc` always backs out one level: selected annotation → current tool → dirty page.

## Compare reader

| Key / gesture | Action |
| --- | --- |
| `H` | Mask everything (turn the mask master switch on). |
| `Shift+H` | Reveal everything (turn the mask master switch off). |
| Drag a pane | Pan that language. |
| Wheel over a pane | Zoom that language. |
| `Alt` + drag / wheel | Apply the gesture to the current panel only. |
| Click a masked pane | Reveal it temporarily; click again to mask it. |

Panel navigation uses the **Previous panel** / **Next panel** buttons; they are not bound to keys because `[` and `]` already change pages.

## Notes editor

| Key | Action |
| --- | --- |
| `Ctrl+B` | Bold. |
| `Ctrl+I` | Italic. |
| `Ctrl+K` | Insert a link. |
| `Ctrl+Enter` | Save the note (or save the scratchpad). |
| `Enter` in the tag field | Add the tag. |
| `Tab` | Indent inside the editor. |

## Mouse-only actions

Some controls have no keyboard equivalent by design:

- Pane splitters and the detail-view divider: drag to resize; the divider also moves with the arrow keys when focused.
- Language chip reordering in the compare reader: drag a chip.
- Zoom buttons: `−` / `＋` in the panel toolbar.
- Panel template and alignment preset pickers.
- Right-click menus: a mark, a compare pane, or a panel in the detail view. The pane menu holds the enlarged viewer, masking, single-panel PNG, panel number and link commands.
- Dragging the artwork in the detail view to align it, and the **Sync move** switch.
- Clicking the save indicator to open the write-back status panel.

## Common pitfalls

- **A shortcut types a letter instead.** Focus is in an input, textarea or contenteditable element. Click the stage first.
- **`H` does not mask.** The focus is in a note or toolbar field; the compare shortcut is ignored while typing.
- **`E` does nothing.** No page is open, so the export dialog is unavailable.
- **`Ctrl+Z` undoes a note instead.** Inside a text field the browser's native undo applies; page-level undo only works on the stage.

## Related

- [Panel Workbench](/guide/panels) — the controls these keys drive.
- [Compare Reader](/guide/compare) — masking and alignment.
- [Notes](/guide/notes) — editor behaviour.
