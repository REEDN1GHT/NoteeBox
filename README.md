# <img src="brand/fold/NoteeBox-fold-light.svg" alt="" width="34"> NoteeBox

[Download for Windows x64](https://github.com/REEDN1GHT/NoteeBox/releases/latest) · [Русская версия](#установка)

Run `NoteeBox-Setup-win-x64.exe` to install for the current Windows user or extract the portable ZIP. Both versions use the same local Documents profile. Exit an earlier copy from the tray before launching an update.

Desktop notes and reminders with a radial menu at the pointer. Press **Ctrl+Alt+N** and choose **Add space** to create your first space. Pick a space to write a note. Open **Calendar** from the ring or tray to see the same notes in the browser. The calendar server listens on the loopback address while the application is open.

Open **Boards** in the web sidebar and choose **New board**. Give the board a name and optionally select a calendar date. Use the pencil beside the title to rename the board, change or remove its date, or delete it. You can also create a board from the calendar. Multiple boards can share a date.

Double-click empty space to add a sticky note, drag its top bar to move it, and choose **Connect** followed by another sticky note to draw a line. Repeat to remove the line. Drag the background to pan and use Ctrl + mouse wheel to zoom. The app saves boards automatically.

Record, clear or restore the global shortcut in **Settings**. Keep the application running in the tray for reminders. Pending reminders appear when it starts again.

The envelope marks a note read or unread. The bell sets a reminder or mutes it without clearing its time. Notes stay sorted by creation date. To remove a space, select it, click the pencil and choose **Delete**. You can move its notes into another space, create a destination, or permanently delete them. The default is to keep the notes.

## Установка

Скачайте [последний выпуск](https://github.com/REEDN1GHT/NoteeBox/releases/latest). Для установки запустите `NoteeBox-Setup-win-x64.exe`. Для запуска без установки распакуйте ZIP и откройте `NoteeBox.exe`. Перед обновлением закройте предыдущую версию через трей.

Нажмите **Ctrl+Alt+N**, создайте спейс и выберите его в кольце. Горячую клавишу можно поменять в настройках. Календарь, заметки и доски открываются через пункт «Календарь». Для получения напоминаний оставьте приложение в трее.

Конверт меняет отметку о прочтении, колокольчик управляет напоминанием. В начале списка остаются новые заметки. Чтобы удалить спейс, выберите его и нажмите на карандаш. Перед удалением можно перенести все записи с датами и напоминаниями в существующий или новый спейс.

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

On upgrade, exit the previous app before starting NoteeBox. An existing `Documents\NoteeBox` profile always wins. On first launch NoteeBox can copy an earlier `Documents\Notee` profile, including empty spaces. Older `%APPDATA%\Notee` profiles are used only when both Documents folders are missing. That fallback imports settings, boards, and the notes file if it contains notes. New profiles start without sample spaces or Filee imports.

For an isolated development or test profile, set `NOTEEBOX_DATA_DIR` to a separate absolute path for that process. This skips migration. The old `NOTEE_DATA_DIR` variable remains a fallback.

See the [brand kit](brand/README.md) for the folded N logo, colors and source assets. Desktop branding lives in [`Product.cs`](src/NoteeBox.Desktop/Product.cs) and [`Assets/Brand`](src/NoteeBox.Desktop/Assets/Brand). The web dashboard embeds the two SVG variants in the executable.

## License

Copyright © 2026 REEDN1GHT and NoteeBox contributors. NoteeBox is distributed under the [GNU Affero General Public License version 3 only](LICENSE) (`AGPL-3.0-only`), without warranty. The portions adapted from Filee retain their [MIT notice](LICENSES/Filee-MIT.txt). See [third-party notices](THIRD-PARTY-NOTICES.md) for bundled components.
