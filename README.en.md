# <img src="brand/fold/NoteeBox-fold-light.svg" alt="" width="34"> NoteeBox

[Download for Windows x64](https://github.com/REEDN1GHT/NoteeBox/releases/latest) · [Русская версия](README.md)

Run `NoteeBox-Setup-win-x64.exe` to install for the current Windows user or extract the portable ZIP. Both versions use the same local Documents profile. Exit an earlier copy from the tray before launching an update.

Desktop notes and reminders with a radial menu at the pointer. Press **Ctrl+Alt+N** and choose **Add space** to create your first space. Pick a space to write a note. Open **Calendar** from the ring or tray to see the same notes in the browser. The calendar server listens on the loopback address while the application is open.

Choose **Start NoteeBox when I sign in** in Settings to start quietly in the tray or menu bar. Windows Setup selects this by default and remembers your choice on upgrade. Portable builds skip registration. On macOS, move NoteeBox to Applications first, enable the option and approve it in System Settings if prompted.

Use the formatting toolbar above the editor to style text, add headings, lists, tasks, quotes, links and code. Ctrl+K (Command+K on Mac) opens the link field. Use **Preview** to read Markdown and **Edit** to return to the source. Open **Graph** in the local dashboard to see all spaces. Select a space to zoom in or a note to edit it. Connect notes across spaces with shared #tags or a link such as `[[Budget]]` to a unique first line.

**macOS 14+ preview** · [Apple Silicon](https://github.com/REEDN1GHT/NoteeBox/releases/latest/download/NoteeBox-macos-arm64.dmg) · [Intel](https://github.com/REEDN1GHT/NoteeBox/releases/latest/download/NoteeBox-macos-x64.dmg). Drag NoteeBox to Applications. Use Control+Option+N for the ring and Command+Enter to save. Updates are manual. The app is ad hoc signed without Developer ID or Apple notarization.

To upgrade from 1.0.2 or earlier, run the [installer](https://github.com/REEDN1GHT/NoteeBox/releases/latest/download/NoteeBox-Setup-win-x64.exe) once. Installed versions starting with 1.0.3 verify signed updates and offer to download the next release. Installation requires confirmation. Portable users can download the latest ZIP.

[Code signing policy](docs/CODE-SIGNING.md) · [Privacy](docs/CODE-SIGNING.md#privacy)

![Local calendar and reminders](docs/images/calendar.png)

Open **Boards** in the web sidebar and choose **New board**. Give the board a name and optionally select a calendar date. Use the pencil beside the title to rename the board, change or remove its date, or delete it. You can also create a board from the calendar. Multiple boards can share a date.

Hover over a tool on the left to open its menu. Items with arrows reveal submenus. For example, hover over **+**, then **Planning**, and choose **Kanban**. On a touchscreen, tap to open each menu.

Kanban, the task table and Gantt share a task list on the canvas. Click **+** in a column, type a task and press **Enter**. Drag a card to another column to change its status. Closing a view keeps the tasks.

Use **+ → Tables → New table** to add independent grids. Double-click a cell to edit it. **Tab** moves to the next cell and **Esc** cancels the edit. Drag each object by its header and resize it from the bottom right corner.

Double-click empty space to add a sticky note. The app saves boards automatically. Select a sticky note or shape and hover over a blue dot to preview a connected card. Click the dot to create it or drag the dot to an existing object to connect it. Press **Ctrl+Z** to undo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/board-dark.png">
  <img src="docs/images/board.png" width="100%" alt="A board with two frames and a preview of a new connected card below a sticky note.">
</picture>

- Drag anywhere on a card to move it. Double-click or press **Enter** to edit text. Press **Esc** to return to the canvas.
- Hold **Alt** while dragging to copy the selection. **Alt + arrow** places a copy beside it.
- Right-drag to pan and use the mouse wheel to zoom. **Alt+1** fits the board, **Alt+2** zooms to the selection, and **F1** shows the shortcuts.

Record, clear or restore the global shortcut in **Settings**. Keep the application running in the tray for reminders. Pending reminders appear when it starts again.

The envelope marks a note read or unread. The bell sets a reminder or mutes it without clearing its time. Notes stay sorted by creation date. To remove a space, select it, click the pencil and choose **Delete**. You can move its notes into another space, create a destination, or permanently delete them. The default is to keep the notes.

## Build

Build and run with the .NET 10 SDK.

```powershell
dotnet build NoteeBox.slnx
dotnet run --project tests/NotesStore.Tests
dotnet run --project src/NoteeBox.Desktop
```

Run `./publish.ps1` in PowerShell to build a standalone Windows x64 executable in `artifacts/NoteeBox` and package it with the license files in `artifacts/NoteeBox-win-x64.zip`.

To build the bilingual installer as well, install Inno Setup 6.7.4 with Russian language support and run the following command from PowerShell.

```powershell
./publish.ps1 -Iscc 'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
```

## Data

The default profile is in the Windows **Documents** known folder under `NoteeBox`. This follows folder redirection. `notes.json` holds spaces, notes and reminders, `settings.json` holds the global shortcut, and `boards/` holds one JSON file per board. New boards use stable IDs. Existing date-named boards open in place and keep their calendar links until you change them. Back up the entire folder to keep all three.

On upgrade, exit the previous app before starting NoteeBox. An existing `Documents\NoteeBox` profile always wins. On first launch NoteeBox can copy an earlier `Documents\Notee` profile, including empty spaces. Older `%APPDATA%\Notee` profiles are used only when both Documents folders are missing. That fallback imports settings, boards, and the notes file if it contains notes. New profiles start without sample spaces.

For an isolated development or test profile, set `NOTEEBOX_DATA_DIR` to a separate absolute path for that process. This skips migration. The old `NOTEE_DATA_DIR` variable remains a fallback.

See the [brand kit](brand/README.md) for the folded N logo, colors and source assets. Desktop branding lives in [`Product.cs`](src/NoteeBox.Desktop/Product.cs) and [`Assets/Brand`](src/NoteeBox.Desktop/Assets/Brand). The web dashboard embeds the two SVG variants in the executable.

## License

Copyright © 2026 REEDN1GHT and NoteeBox contributors. NoteeBox is distributed under the [GNU Affero General Public License version 3 only](LICENSE) (`AGPL-3.0-only`), without warranty. See [third-party notices](THIRD-PARTY-NOTICES.md) for bundled components.
