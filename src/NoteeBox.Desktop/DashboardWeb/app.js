"use strict";

const translations = {
  en: {
    mdbold: "Bold",
    mditalic: "Italic",
    mdstrike: "Strikethrough",
    mdheading: "Heading",
    mdsubheading: "Subheading",
    mdlist: "Bullet list",
    mdnumbered: "Numbered list",
    mdtask: "Task list",
    mdquote: "Quote",
    mdcode: "Code",
    mdfence: "Code block",
    mdlink: "Insert link",
    mdinsert: "Insert",
    mdaddress: "Link address",
    mdinvalid: "Enter a URL starting with https:// or http://",
    mdlimit: "Formatting would exceed the 20,000 character limit.",
    mdtoolbar: "Formatting",
    graph: "Graph", findNode: "Find a space, note or tag", links: "Links",
    zoomOut: "Zoom out", zoomIn: "Zoom in", fit: "Fit all spaces",
    linkHint: "Connect notes with #tags or [[Note title]]",
    preview: "Preview", write: "Edit",
    version: "Version",
    updates: "Updates",
    updateDetails: "Update status",
    checkUpdates: "Check for updates",
    openUpdater: "Open installer options in NoteeBox",
    updateIdle: "Not checked yet.",
    updateChecking: "Checking…",
    updateCurrent: "You have the latest version.",
    updateError: "Could not check or verify the update. Try again later.",
    updateFound: "Version {0} is available.",
    updateOpened: "The updates window is open in NoteeBox.",
    source: "NoteeBox source code on GitHub",
    skip: "Skip to content", workspace: "Workspace", views: "Views", agenda: "Agenda",
    calendar: "Calendar", notes: "Notes", spaces: "Spaces", allSpaces: "All spaces",
    board: "Board", boards: "Boards", dayBoard: "Day board", backToCalendar: "Back to calendar",
    newBoard: "New board", addBoard: "Add board", editBoard: "Edit board", backToBoards: "All boards",
    boardName: "Board name", boardDay: "Calendar date (optional)", unlinkBoard: "Remove date",
    recentBoards: "Recent boards", searchBoards: "Search boards", emptyBoards: "No boards yet. Create a board to start adding sticky notes.",
    noBoardsFound: "No matching boards.", emptyBoard: "Empty board", boardsUnavailable: "Could not load boards.",
    boardNameRequired: "Enter a board name.", showInCalendar: "Show in calendar",
    boardConflict: "This board changed. Reopen it before editing its details.",
    confirmBoardDelete: name => `Delete “${name}” and all its sticky notes?`,
    stickerCount: count => count === 1 ? "1 object" : `${count} objects`,
    newSpace: "New space", manageSpace: "Edit space", spaceName: "Space name", space: "Space",
    newNote: "New note", editNote: "Edit note", noteText: "Note", addOnDay: "Add note for this day",
    unreadNotes: "Unread", readNotes: "Read", allNotes: "All notes", reminders: "Reminders",
    withReminder: "Active reminders", markRead: "Mark as read", markUnread: "Mark as unread",
    read: "Read", unread: "Unread", mute: "Turn notifications off", unmute: "Turn notifications on",
    reminderOff: "Notifications off", reminderOn: "Notifications on", delivered: "Reminder delivered",
    setReminder: "Set a reminder", futureReminder: "Choose a future date and time.",
    deleteNote: "Delete note", noteConflict: "This note has changed. Check the latest version and try again.",
    today: "Today", previousMonth: "Previous month", nextMonth: "Next month",
    scheduledAt: "Planned date and time", remindAt: "Remind at", status: "Status",
    searchNotes: "Search notes", create: "Create", save: "Save", cancel: "Cancel",
    close: "Close", delete: "Delete", retry: "Try again",
    emptyDay: "No notes scheduled for this day.", emptyReminders: "No upcoming reminders.",
    emptyNotes: "No notes yet.", emptySearch: "No matching notes.",
    unavailable: "Connection lost. Reopen the calendar from the desktop app.",
    failed: "The change could not be saved.", noteRequired: "Write a note first.",
    outOfDate: "This note changed. Close the editor and reopen the note to see the latest version.",
    spaceRequired: "Enter a space name.", invalidDate: "Choose a valid local date and time.",
    confirmDelete: "Delete this note?", confirmSpaceDelete: name => `Delete “${name}”?`,
    spaceWarning: count => `This space contains ${count}. Deleting it also deletes its notes and reminders unless you move them first.`,
    emptySpace: "This space is empty.", moveNotes: "Move notes to another space", destination: "Destination space",
    keepSchedule: "Dates and reminder settings will be preserved.", newDestination: "Create a new space…",
    deleteAll: "Delete notes and reminders permanently", deleteSpace: "Delete space",
    moveAndDelete: "Move notes and delete space", deleteTogether: "Delete space and notes",
    spaceConflict: "The notes or spaces changed. Please review the updated list before deleting.",
    duplicateSpace: "A space with this name already exists.", moved: name => `Space deleted. Notes moved to “${name}”.`,
    saved: "Note saved.", deleted: "Note deleted.", spaceSaved: "Space saved.", spaceDeleted: "Space deleted.",
    dayCount: count => count === 1 ? "1 note" : `${count} notes`,
  },
  ru: {
    mdbold: "Жирный",
    mditalic: "Курсив",
    mdstrike: "Зачёркнутый",
    mdheading: "Заголовок",
    mdsubheading: "Подзаголовок",
    mdlist: "Маркированный список",
    mdnumbered: "Нумерованный список",
    mdtask: "Список задач",
    mdquote: "Цитата",
    mdcode: "Код",
    mdfence: "Блок кода",
    mdlink: "Вставить ссылку",
    mdinsert: "Вставить",
    mdaddress: "Адрес ссылки",
    mdinvalid: "Введите адрес, начинающийся с https:// или http://",
    mdlimit: "После форматирования текст превысит 20 000 символов.",
    mdtoolbar: "Форматирование",
    graph: "Граф", findNode: "Найти спейс, заметку или тег", links: "Связи",
    zoomOut: "Отдалить", zoomIn: "Приблизить", fit: "Показать все спейсы",
    linkHint: "Связывайте заметки через #теги или [[Название заметки]]",
    preview: "Просмотр", write: "Править",
    version: "Версия",
    updates: "Обновления",
    updateDetails: "Статус обновлений",
    checkUpdates: "Проверить обновления",
    openUpdater: "Перейти к установке в NoteeBox",
    updateIdle: "Проверка ещё не выполнялась.",
    updateChecking: "Проверяем обновления…",
    updateCurrent: "Установлена последняя версия.",
    updateError: "Не удалось проверить обновление. Попробуйте позже.",
    updateFound: "Доступна версия {0}.",
    updateOpened: "Окно обновлений открыто в NoteeBox.",
    source: "Исходный код NoteeBox на GitHub",
    skip: "Перейти к содержимому", workspace: "Рабочая область", views: "Разделы", agenda: "План",
    calendar: "Календарь", notes: "Заметки", spaces: "Спейсы", allSpaces: "Все спейсы",
    board: "Доска", boards: "Доски", dayBoard: "Доска дня", backToCalendar: "К календарю",
    newBoard: "Новая доска", addBoard: "Добавить доску", editBoard: "Изменить доску", backToBoards: "Все доски",
    boardName: "Название доски", boardDay: "Дата в календаре (необязательно)", unlinkBoard: "Убрать дату",
    recentBoards: "Недавние доски", searchBoards: "Поиск досок", emptyBoards: "Досок пока нет. Создайте первую, чтобы добавить стикеры.",
    noBoardsFound: "Подходящих досок нет.", emptyBoard: "Пустая доска", boardsUnavailable: "Не удалось загрузить доски.",
    boardNameRequired: "Введите название доски.", showInCalendar: "Показать в календаре",
    boardConflict: "Доска изменилась. Откройте её заново перед изменением названия или даты.",
    confirmBoardDelete: name => `Удалить доску «${name}» со всеми стикерами?`,
    stickerCount: count => `${count} ${({one: "объект", few: "объекта", many: "объектов", other: "объекта"})[pluralRules.select(count)]}`,
    newSpace: "Новый спейс", manageSpace: "Изменить спейс", spaceName: "Название спейса", space: "Спейс",
    newNote: "Новая заметка", editNote: "Изменить заметку", noteText: "Текст заметки", addOnDay: "Добавить заметку на этот день",
    unreadNotes: "Непрочитанные", readNotes: "Прочитанные", allNotes: "Все заметки", reminders: "Напоминания",
    withReminder: "С напоминанием", markRead: "Отметить прочитанной", markUnread: "Отметить непрочитанной",
    read: "Прочитано", unread: "Не прочитано", mute: "Выключить уведомления", unmute: "Включить уведомления",
    reminderOff: "Уведомления выключены", reminderOn: "Уведомления включены", delivered: "Напоминание показано",
    setReminder: "Установить напоминание", futureReminder: "Выберите дату и время в будущем.",
    deleteNote: "Удалить заметку", noteConflict: "Заметка изменилась. Проверьте её и повторите действие.",
    today: "Сегодня", previousMonth: "Предыдущий месяц", nextMonth: "Следующий месяц",
    scheduledAt: "Дата и время", remindAt: "Напомнить", status: "Статус",
    searchNotes: "Поиск заметок", create: "Создать", save: "Сохранить", cancel: "Отмена",
    close: "Закрыть", delete: "Удалить", retry: "Повторить",
    emptyDay: "На этот день нет запланированных заметок.", emptyReminders: "Предстоящих напоминаний нет.",
    emptyNotes: "Заметок пока нет.", emptySearch: "Подходящих заметок нет.",
    unavailable: "Связь потеряна. Откройте календарь из приложения.",
    failed: "Не удалось сохранить изменение.", noteRequired: "Введите текст заметки.",
    outOfDate: "Заметка изменилась. Закройте редактор и откройте заметку снова, чтобы увидеть последнюю версию.",
    spaceRequired: "Введите название спейса.", invalidDate: "Выберите допустимые местные дату и время.",
    confirmDelete: "Удалить заметку?", confirmSpaceDelete: name => `Удалить спейс «${name}»?`,
    spaceWarning: count => `В спейсе ${count}. Без переноса все заметки и напоминания в этом спейсе будут удалены.`,
    emptySpace: "В этом спейсе нет заметок.", moveNotes: "Перенести заметки в другой спейс", destination: "Куда перенести",
    keepSchedule: "Даты и настройки напоминаний сохранятся.", newDestination: "Создать новый спейс…",
    deleteAll: "Удалить заметки и напоминания безвозвратно", deleteSpace: "Удалить спейс",
    moveAndDelete: "Перенести и удалить спейс", deleteTogether: "Удалить спейс и заметки",
    spaceConflict: "Список заметок или спейсов изменился. Проверьте его и повторите удаление.",
    duplicateSpace: "Спейс с таким названием уже есть.", moved: name => `Спейс удалён. Заметки перенесены в «${name}».`,
    saved: "Заметка сохранена.", deleted: "Заметка удалена.", spaceSaved: "Спейс сохранён.", spaceDeleted: "Спейс удалён.",
    dayCount: count => {
      const ending = pluralRules.select(count);
      return `${count} ${{one: "заметка", few: "заметки", many: "заметок", other: "заметки"}[ending]}`;
    },
  },
};

const appLanguage = new URLSearchParams(location.search).get("lang");
const language = appLanguage === "ru" || appLanguage === "en"
  ? appLanguage
  : (navigator.languages ?? [navigator.language]).some(value => value.toLowerCase().startsWith("ru")) ? "ru" : "en";
const t = translations[language];
const pluralRules = new Intl.PluralRules(language);
const monthFormat = new Intl.DateTimeFormat(language, { month: "long", year: "numeric" });
const todayFormat = new Intl.DateTimeFormat(language, { dateStyle: "full" });
const dayFormat = new Intl.DateTimeFormat(language, { weekday: "long", day: "numeric", month: "long" });
const boardDateFormat = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" });
const shortWeekdayFormat = new Intl.DateTimeFormat(language, { weekday: "short" });
const timeFormat = new Intl.DateTimeFormat(language, { hour: "numeric", minute: "2-digit" });
const noteDateFormat = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const noteYearFormat = new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const shapes = {
  refresh: '<path d="M19 11a7 7 0 1 0-1.6 5.5M19 5v6h-6"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M7.5 3.5v4m9-4v4m-13 3h17M8 15h2m4 0h2"/>',
  board: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M8 8h4v4H8zM15 11h2.5m-2.5 3h2.5M8 15.5h4"/>',
  notes: '<path d="M7 3.5h8l4 4v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Z"/><path d="M14.5 3.5v5h5m-11 4h7m-7 4h7"/>',
  bell: '<path d="M18 9a6 6 0 1 0-12 0c0 6-2 6.5-2 7.5h16c0-1-2-1.5-2-7.5ZM10 19.5a2.1 2.1 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  mdlist: '<path d="M9 5 H21 M9 12 H21 M9 19 H21 M3 5 H4 M3 12 H4 M3 19 H4"/>',
  mdnumbered: '<path d="M10 6 H21 M10 17 H21 M3 4 L5 3 V9 M3 14 Q6 11 6 15 L3 20 H7"/>',
  mdtask: '<path d="M3 4 H20 V21 H3 Z M7 12 L11 16 L17 9"/>',
  mdquote: '<path d="M4 13 H9 V19 H3 V13 Q3 7 9 5 M15 13 H20 V19 H14 V13 Q14 7 20 5"/>',
  mdlink: '<path d="M10 13 Q13 16 16 13 L20 9 Q23 6 20 3 Q17 0 14 3 L11 6 M14 11 Q11 8 8 11 L4 15 Q1 18 4 21 Q7 24 10 21 L13 18"/>',
  mdfence: '<path d="M2 8 V3 H7 M17 3 H22 V8 M2 16 V21 H7 M17 21 H22 V16 M9 9 L6 12 L9 15 M15 9 L18 12 L15 15"/>',
  mdcode: '<path d="M7 6 L1 12 L7 18 M17 6 L23 12 L17 18 M14 3 L10 21"/>',
  graph: '<circle cx="6" cy="7" r="3"/><circle cx="18" cy="5" r="2"/><circle cx="15" cy="18" r="3"/><path d="M9 7l7-2M7.8 9.5l5 6M18 7l-2 8"/>',
  fit: '<path d="M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>',
  spaces: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  edit: '<path d="m13.5 6.5 4 4M5 19l4.4-.8L20 7.6a1.5 1.5 0 0 0 0-2.1L18.5 4a1.5 1.5 0 0 0-2.1 0L5.8 14.6 5 19Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
  mailOpen: '<path d="m3 9 9-6 9 6v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 0 9 6 9-6M4 19l5.5-5.5M20 19l-5.5-5.5"/>',
  bellOff: '<path d="M3 3l18 18M6.5 7C5.4 10 7 13 4 16.5h12.5M10 19.5a2.1 2.1 0 0 0 4 0M9 4a6 6 0 0 1 9 5c0 2 .3 3.5 1 5"/>',
  bellAdd: '<path d="M13 3.6A6 6 0 0 0 6 9c0 6-2 6.5-2 7.5h16c0-1-2-2-2-5M10 19.5a2.1 2.1 0 0 0 4 0M18 3v6m-3-3h6"/>',
  trash: '<path d="M3.5 6.5h17M9 6.5v-2a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-9.5 0 .9 12a2 2 0 0 0 2 2h7.2a2 2 0 0 0 2-2l.9-12M10 10v7m4-7v7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
};

function icon(name) {
  const span = document.createElement("span");
  span.dataset.icon = name;
  decorateIcon(span);
  return span;
}

function decorateIcon(element) {
  element.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[element.dataset.icon]}</svg>`);
}

document.documentElement.lang = language;
document.querySelectorAll("[data-text]").forEach(element => { element.textContent = t[element.dataset.text]; });
document.querySelectorAll("[data-label]").forEach(element => element.setAttribute("aria-label", t[element.dataset.label]));
document.querySelectorAll("[data-label].icon-button").forEach(element => { element.title = t[element.dataset.label]; });
document.querySelectorAll(".update-footer [data-label], .navigation [data-label]").forEach(element => { element.title = t[element.dataset.label]; });
document.querySelector(".brand").title = t.source;
document.querySelectorAll("[data-placeholder]").forEach(element => { element.placeholder = t[element.dataset.placeholder]; });
document.querySelectorAll("[data-icon]").forEach(decorateIcon);

const byId = id => document.getElementById(id);
const dayMovement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
let snapshot = { spaces: [], notes: [] };
let boards = [];
let boardsLoaded = false;
let boardsUnavailable = false;
let currentBoard;
let editingBoard;
let boardOrigin = "boards";
let boardDays = new Set();
let fetched = false;
let refreshId = 0;
let writes = 0;
let selectedSpace = null;
let selectedDate = new Date();
let lastRenderedDate = "";
let month = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
let currentView = "calendar";
let editingNote;
let editingSpace;
let removingSpace;
let removingNote;

const monday = new Date(2024, 0, 1);
for (let index = 0; index < 7; index++) {
  const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
  const label = document.createElement("span");
  label.textContent = shortWeekdayFormat.format(date);
  byId("weekdays").append(label);
}

function numberPart(value) {
  return String(value).padStart(2, "0");
}

function dateKey(date) {
  return `${date.getFullYear()}-${numberPart(date.getMonth() + 1)}-${numberPart(date.getDate())}`;
}

function toLocalInput(timestamp) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return `${dateKey(date)}T${numberPart(date.getHours())}:${numberPart(date.getMinutes())}`;
}

function readInstant(input) {
  if (!input.value) return null;
  const local = new Date(input.value);
  if (Number.isNaN(local.getTime()) || toLocalInput(local) !== input.value) throw new Error(t.invalidDate);
  return local.toISOString();
}

function updateInstant(input, original) {
  return input.value === toLocalInput(original) ? original ?? null : readInstant(input);
}

function formatNoteDate(timestamp) {
  const date = new Date(timestamp);
  const formatter = date.getFullYear() === new Date().getFullYear() ? noteDateFormat : noteYearFormat;
  return formatter.format(date);
}

async function request(path, method = "GET", data) {
  const options = { method, cache: "no-store" };
  if (method !== "GET") options.headers = { "X-Notes-Request": "1" };
  if (data !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(data);
  }
  const response = await fetch(`api/${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (response.status === 409 && method === "PUT" && path.startsWith("notes/")) throw new Error(t.outOfDate);
    if ([404,409].includes(response.status) && path.startsWith("notes/")) throw new Error(t.noteConflict);
    if ([404,409].includes(response.status) && path.startsWith("spaces/"))
      throw new Error(method === "DELETE" ? t.spaceConflict : t.duplicateSpace);
    if ((response.status === 409 || response.status === 404) && path.startsWith("boards/")) throw new Error(t.boardConflict);
    throw Object.assign(new Error(language === "en" && body?.error ? body.error : t.failed), {status: response.status});
  }
  return response.status === 204 ? undefined : response.json();
}

function showBanner(message) {
  byId("error-banner").hidden = !message;
  byId("error-message").textContent = message;
}

async function refresh() {
  if (writes) return;
  const requestId = ++refreshId;
  void refreshBoards();
  try {
    const current = await request("notes");
    if (requestId !== refreshId) return;
    showBanner("");
    const newDay = lastRenderedDate !== dateKey(new Date());
    if (!fetched || newDay || JSON.stringify(current) !== JSON.stringify(snapshot)) {
      snapshot = current;
      fetched = true;
      if (!snapshot.spaces.some(space => space.id === selectedSpace)) selectedSpace = null;
      render();
    }
  } catch {
    if (requestId === refreshId) showBanner(t.unavailable);
  }
}

let boardRequest = 0;
async function refreshBoards() {
  const id = ++boardRequest;
  try {
    const updated = await request("boards");
    if (id !== boardRequest) return;
    if (currentView === "board" && currentBoard && window.NoteeBoxBoard?.canRefresh?.()) {
      const current = updated.find(board => board.id === currentBoard.id);
      if (current) window.NoteeBoxBoard.refreshRevision(current);
      else if (boards.some(board => board.id === currentBoard.id)) leaveBoard();
    }
    if (boardsLoaded && !boardsUnavailable && boards.length === updated.length &&
        updated.every((board, i) => boards[i].id === board.id && boards[i].revision === board.revision)) return;
    replaceBoards(updated);
  } catch {
    if (id !== boardRequest) return;
    boardsUnavailable = true;
    renderBoards();
  }
}

function replaceBoards(updated) {
  ++boardRequest;
  boards = updated;
  boardsLoaded = true;
  boardsUnavailable = false;
  boardDays = new Set(boards.map(board => board.day).filter(Boolean));
  renderBoards();
  if (currentView === "calendar") renderCalendar(visibleNotes());
}

function formattedDay(day) {
  return boardDateFormat.format(new Date(day + "T12:00:00"));
}

function boardName(board) {
  return board.name || (board.day ? `${t.dayBoard} · ${formattedDay(board.day)}` : t.board);
}

function renderBoards() {
  const list = byId("boards-list");
  byId("boards-section").hidden = currentView !== "board" || !boards.length;
  list.replaceChildren();
  if (currentView === "boards") renderLibrary();
  if (currentView !== "board") return;
  for (const board of boards.slice(0, 10)) {
    const active = currentBoard?.id === board.id;
    const item = button(active ? "space-button selected" : "space-button");
    if (active) item.setAttribute("aria-current", "page");
    const name = document.createElement("span");
    name.className = "space-name";
    name.textContent = item.title = boardName(board);
    item.append(icon("board"), name);
    item.addEventListener("click", () => { if (!active) openBoard(board, "boards"); });
    list.append(item);
  }
}

function boardPreview(board) {
  const frame = document.createElement("span");
  frame.className = "board-preview";
  frame.setAttribute("aria-hidden", "true");
  const cards = board.preview;
  const ink = board.strokePreview ?? [];
  if (!cards.length && !ink.length) {
    frame.append(icon("board"));
    return frame;
  }
  const draw = (tag, attrs) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const dots = ink.flatMap(s=>s.points);
  const geometry = window.NoteeBoxGeometry;
  const boxes = cards.map(geometry.bounds);
  const x = [...dots.map(p=>p.x),...boxes.flatMap(box=>[box.x,box.right])];
  const y = [...dots.map(p=>p.y),...boxes.flatMap(box=>[box.y,box.bottom])];
  const left = Math.min(...x), top = Math.min(...y);
  const width = Math.max(...x)-left, height = Math.max(...y)-top;
  const pad = Math.max(50, Math.max(width, height) * .09);
  const svg = draw("svg", { viewBox: `${left-pad} ${top-pad} ${width+pad*2} ${height+pad*2}` });
  const nodes = new Map(cards.map(card => [card.id, card]));
  for (const edge of board.connections) {
    const a = nodes.get(edge.from), b = nodes.get(edge.to);
    if (!a || !b) continue;
    const route = geometry.route(a,b,edge.elbow);
    if (!route) continue;
    if (route.d) svg.append(draw("path",{d:route.d, fill:"none", stroke:"var(--muted)", "stroke-width":3}));
    else svg.append(draw("line",{x1:route.x1, y1:route.y1, x2:route.x2, y2:route.y2}));
  }
  for (const card of cards) {
    const box = geometry.box(card);
    const group = draw("g", { transform: "translate("+box.x+" "+box.y+") rotate("+box.rotation+" "+box.width/2+" "+box.height/2+")", "data-color": card.color });
    const face = geometry.shapeFace(card.shape);
    if (face) {
      face.setAttribute("class","board-preview-face");
      face.setAttribute("width",box.width); face.setAttribute("height",box.height);
      for (const path of face.children) path.removeAttribute("vector-effect");
      group.append(face);
    } else if (card.shape !== "text") group.append(draw("rect", { width:box.width, height:box.height, rx:7 }));
    const columns = Math.max(4, Math.min(42, Math.floor((box.width - 22) / 8)));
    const lines = card.text.trim().split(/\s+/).reduce((rows, word) => {
      if (rows.length && rows.at(-1).length + word.length < columns) rows[rows.length-1] += " " + word;
      else rows.push(word.slice(0, columns));
      return rows;
    }, []);
    for (const [i, line] of lines.slice(0, Math.min(4, Math.max(1, Math.floor((box.height - 18) / 25)))).entries()) {
      const text = draw("text", { x:15, y:39 + i*26 });
      text.textContent = line;
      group.append(text);
    }
    svg.append(group);
  }
  for (const stroke of ink) {
    const d = stroke.points.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join("")+(stroke.points.length===1?"l0.01 0":"");
    svg.append(draw("path",{d,fill:"none",stroke:stroke.color,"stroke-width":stroke.width,"stroke-linecap":"round","stroke-linejoin":"round",opacity:stroke.marker ? .35 : 1}));
  }
  frame.append(svg);
  return frame;
}

function renderLibrary() {
  const search = byId("board-search").value.trim().toLocaleLowerCase(language);
  const visible = boards.filter(board => boardName(board).toLocaleLowerCase(language).includes(search));
  const list = byId("board-library");
  list.replaceChildren();
  byId("boards-retry").hidden = !boardsUnavailable;
  byId("board-search-field").hidden = !boards.length;
  byId("boards-empty").hidden = !boardsUnavailable && (!boardsLoaded || visible.length > 0);
  byId("boards-empty").textContent = boardsUnavailable ? t.boardsUnavailable : boards.length ? t.noBoardsFound : t.emptyBoards;
  for (const board of visible) {
    const entry = button("board-tile");
    const title = document.createElement("strong");
    title.textContent = entry.title = boardName(board);
    const meta = document.createElement("span");
    meta.className = "board-meta";
    meta.append(board.count ? t.stickerCount(board.count) : t.emptyBoard);
    if (board.day) meta.append(icon("calendar"), formattedDay(board.day));
    entry.append(boardPreview(board), title, meta);
    entry.addEventListener("click", () => openBoard(board, "boards"));
    list.append(entry);
  }
}

function toneFor(spaceId) {
  // Use distinct colors for the first six spaces across the sidebar and graph.
  return String(Math.max(0, snapshot.spaces.findIndex(space => space.id === spaceId)) % 6);
}

function dot(spaceId) {
  const element = document.createElement("span");
  element.className = "dot";
  element.dataset.tone = toneFor(spaceId);
  element.setAttribute("aria-hidden", "true");
  return element;
}

function button(className, label) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = className;
  if (label) {
    element.setAttribute("aria-label", label);
    element.title = label;
  }
  return element;
}

const markdown = createMarkdownEditor({byId, request, t});
const graph = createSpaceGraph({byId, toneFor, t, openNote, chooseSpace, openSpace});

function chooseSpace(id) {
  selectedSpace = id;
  render();
  if (currentView === "graph") graph.focus(id);
  byId("spaces-list").querySelector('[aria-pressed="true"]')?.focus();
}

function renderSpaces() {
  const list = byId("spaces-list");
  list.replaceChildren();
  if (!snapshot.spaces.length) return;
  for (const space of [{ id: null, name: t.allSpaces }, ...snapshot.spaces]) {
    const active = selectedSpace === space.id;
    const row = document.createElement("div");
    row.className = active ? "space-row selected" : "space-row";
    const select = button(active ? "space-button selected" : "space-button");
    select.setAttribute("aria-pressed", String(active));
    const name = document.createElement("span");
    name.className = "space-name";
    name.textContent = space.name;
    select.title = space.name;
    select.append(space.id ? dot(space.id) : icon("spaces"), name);
    select.addEventListener("click", () => chooseSpace(space.id));
    row.append(select);
    if (space.id && active) {
      const edit = button("icon-button", t.manageSpace);
      edit.append(icon("edit"));
      edit.addEventListener("click", () => openSpace(space));
      row.append(edit);
    }
    list.append(row);
  }
}

function visibleNotes() {
  return selectedSpace ? snapshot.notes.filter(note => note.spaceId === selectedSpace) : snapshot.notes;
}

function notesByDate(notes) {
  const grouped = new Map();
  for (const note of notes) {
    const dates = new Set([note.scheduledAt, note.reminderAt].filter(Boolean).map(value => dateKey(new Date(value))));
    for (const day of dates) {
      if (!grouped.has(day)) grouped.set(day, []);
      grouped.get(day).push(note);
    }
  }
  return grouped;
}

function renderCalendar(notes) {
  const grouped = notesByDate(notes);
  const today = dateKey(new Date());
  const selected = dateKey(selectedDate);
  const offset = (month.getDay() + 6) % 7;
  byId("month-label").textContent = monthFormat.format(month);
  const days = byId("calendar-days");
  const restoreFocus = days.contains(document.activeElement);
  days.replaceChildren();
  for (let index = 0; index < 42; index++) {
    const date = new Date(month.getFullYear(), month.getMonth(), 1 - offset + index);
    const key = dateKey(date);
    const datedNotes = grouped.get(key) ?? [];
    const label = todayFormat.format(date) + (datedNotes.length ? `, ${t.dayCount(datedNotes.length)}` : "")
      + (boardDays.has(key) ? `, ${t.dayBoard}` : "");
    const day = button(date.getMonth() === month.getMonth() ? "day" : "day other-month", label);
    day.dataset.date = key;
    day.tabIndex = key === selected ? 0 : -1;
    day.setAttribute("aria-pressed", String(key === selected));
    if (key === today) day.setAttribute("aria-current", "date");
    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = date.getDate();
    day.append(number);
    if (boardDays.has(key)) day.append(icon("board"));
    if (datedNotes.length) {
      const dots = document.createElement("span");
      dots.className = "day-dots";
      for (const note of datedNotes.slice(0, 3)) {
        const mark = dot(note.spaceId);
        if (note.isRead) mark.classList.add("read");
        dots.append(mark);
      }
      day.append(dots);
      const preview = document.createElement("span");
      preview.className = "day-preview";
      preview.setAttribute("aria-hidden", "true");
      preview.textContent = noteCaption(datedNotes[0].text);
      day.append(preview);
    }
    day.addEventListener("click", () => {
      selectDate(date);
      days.querySelector(`[data-date="${key}"]`)?.focus();
    });
    day.addEventListener("keydown", event => {
      const offset = dayMovement[event.key];
      if (offset === undefined) return;
      event.preventDefault();
      selectDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset));
    });
    days.append(day);
  }
  if (restoreFocus) days.querySelector('[aria-pressed="true"]')?.focus();

  const pendingReminders = notes.filter(hasPendingReminder);
  pendingReminders.sort((a, b) => new Date(a.reminderAt) - new Date(b.reminderAt));
  byId("selected-heading").textContent = dayFormat.format(selectedDate);
  const linked = byId("day-boards");
  linked.replaceChildren();
  for (const board of boards.filter(board => board.day === selected)) {
    const entry = button("linked-board");
    entry.append(icon("board"), board.name || t.dayBoard);
    entry.addEventListener("click", () => openBoard(board, "calendar"));
    linked.append(entry);
  }

  const timeForDay = note => {
    if (note.scheduledAt && dateKey(new Date(note.scheduledAt)) === selected) return note.scheduledAt;
    return note.reminderAt;
  };
  const dayNotes = grouped.get(selected) ?? [];
  dayNotes.sort((a, b) => new Date(timeForDay(a)) - new Date(timeForDay(b)));
  renderList("day-notes", dayNotes, t.emptyDay, note => timeFormat.format(new Date(timeForDay(note))));
  renderList("reminders", pendingReminders, t.emptyReminders, note => formatNoteDate(note.reminderAt), "bell");
}

function hasPendingReminder(note) {
  return Boolean(note.reminderAt && !note.reminderMuted && !note.reminderDeliveredAt);
}

function renderNotes(notes) {
  const search = byId("search").value.trim();
  const matches = noteSearchFilter(search);
  const status = byId("status").value;
  const filtered = notes.filter(note => {
    if (status === "unread" && note.isRead || status === "read" && !note.isRead) return false;
    if (status === "reminders" && !hasPendingReminder(note)) return false;
    return matches(note.text);
  });
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  renderList("all-notes", filtered, search || status !== "all" ? t.emptySearch : t.emptyNotes, note => {
    return note.scheduledAt ? formatNoteDate(note.scheduledAt) : "";
  });
}

function renderList(containerId, notes, emptyMessage, timeLabel, timeIcon = "clock") {
  const container = byId(containerId);
  container.replaceChildren();
  if (!notes.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = emptyMessage;
    container.append(empty);
    return;
  }
  for (const note of notes) container.append(noteRow(note, timeLabel(note), timeIcon, containerId));
}

function noteRow(note, timeLabel, timeIcon, containerId) {
  const row = document.createElement("div");
  row.className = note.isRead ? "note-row read" : "note-row";
  row.dataset.id = note.id;

  const open = button("note-open");
  open.dataset.note = note.id;
  const content = document.createElement("span");
  content.className = "note-text";
  content.textContent = noteCaption(note.text, 2);
  const meta = document.createElement("span");
  meta.className = "note-meta";
  meta.id = `${containerId}-${note.id}`;
  open.setAttribute("aria-describedby", meta.id);
  const space = snapshot.spaces.find(item => item.id === note.spaceId);
  if (space) {
    const badge = document.createElement("span");
    badge.append(dot(space.id), space.name);
    meta.append(badge);
  }
  if (timeLabel) {
    const time = document.createElement("span");
    time.append(icon(timeIcon), timeLabel);
    meta.append(time);
  }
  if (containerId === "all-notes" && note.reminderAt) {
    const reminder = document.createElement("span");
    const active = hasPendingReminder(note);
    reminder.title = active ? t.reminderOn : note.reminderDeliveredAt ? t.delivered : t.reminderOff;
    reminder.append(icon(active ? "bell" : "bellOff"), formatNoteDate(note.reminderAt));
    if (!active) reminder.append(" · " + reminder.title);
    meta.append(reminder);
  }
  open.append(content);
  open.addEventListener("click", () => openNote(note));
  const actions = document.createElement("div");
  actions.className = "note-actions";
  const read = button("icon-button note-read", note.isRead ? t.markUnread : t.markRead);
  read.append(icon(note.isRead ? "mailOpen" : "mail"));
  read.addEventListener("click", () => changeState(note, read, { isRead: !note.isRead }));

  const pending = hasPendingReminder(note);
  const canResume = note.reminderMuted && !note.reminderDeliveredAt && new Date(note.reminderAt) > new Date();
  const bell = button("icon-button note-bell", pending ? t.mute : canResume ? t.unmute : t.setReminder);
  bell.classList.toggle("enabled", pending);
  bell.append(icon(pending ? "bell" : note.reminderMuted ? "bellOff" : "bellAdd"));
  bell.addEventListener("click", () => {
    if (pending || (canResume && Date.parse(note.reminderAt) > Date.now()))
      void changeState(note, bell, { reminderMuted: pending });
    else openNote(note, null, true);
  });
  const remove = button("icon-button note-remove", t.deleteNote);
  remove.append(icon("trash"));
  remove.addEventListener("click", () => confirmNoteRemoval(note));
  actions.append(read, bell, remove);
  row.append(open, meta, actions);
  return row;
}

function render() {
  lastRenderedDate = dateKey(new Date());
  byId("add-note").disabled = !fetched;
  byId("add-note").querySelector("[data-text]").textContent = snapshot.spaces.length ? t.newNote : t.newSpace;
  byId("add-on-day").hidden = !snapshot.spaces.length;
  byId("add-on-day").disabled = !snapshot.spaces.length;
  byId("space-section").hidden = ["board", "boards"].includes(currentView) || !snapshot.spaces.length;
  renderSpaces();
  renderBoards();
  if (currentView === "calendar") renderCalendar(visibleNotes());
  if (currentView === "notes") renderNotes(visibleNotes());
  if (currentView === "graph") graph.render(snapshot, selectedSpace);
}

function setView(view) {
  if (currentView === "board" && view !== "board") window.NoteeBoxBoard?.hide?.();
  if (view === "graph" && currentView !== view) {
    selectedSpace = null;
    graph.reset();
  }
  currentView = view;
  const hash = view === "board" ? `#boards/${currentBoard.id}` : view === "calendar" ? "" : `#${view}`;
  if (location.hash !== hash)
    history.pushState({ boardOrigin, selected: dateKey(selectedDate) }, "", location.pathname + location.search + hash);
  for (const name of ["calendar", "notes", "boards", "graph"]) {
    const active = view === name || (name === "boards" && view === "board");
    const control = byId(`${name}-view`);
    control.classList.toggle("selected", active);
    if (active) control.setAttribute("aria-current", "page");
    else control.removeAttribute("aria-current");
    byId(`${name}-page`).hidden = view !== name;
  }
  byId("board-page").hidden = view !== "board";
  byId("board-export-json").hidden = view !== "board";
  byId("board-export-json").disabled = true;
  byId("board-date").hidden = true;
  byId("edit-board").hidden = view !== "board";
  byId("add-note").hidden = view === "board" || view === "boards";
  byId("add-board").hidden = view !== "boards";
  byId("board-back").hidden = view !== "board";
  byId("main").classList.toggle("showing-board", view === "board");
  byId("page-title").textContent = t[view];
  render();
  if (view === "boards" || view === "calendar") void refreshBoards();
}

function selectDate(date) {
  selectedDate = date;
  month = new Date(date.getFullYear(), date.getMonth(), 1);
  renderCalendar(visibleNotes());
}

function moveMonth(delta) {
  const newMonth = new Date(month.getFullYear(), month.getMonth() + delta, 1);
  const lastDay = new Date(newMonth.getFullYear(), newMonth.getMonth() + 1, 0).getDate();
  selectDate(new Date(newMonth.getFullYear(), newMonth.getMonth(), Math.min(selectedDate.getDate(), lastDay)));
}

function openNote(note = null, date = null, scheduleReminder = false) {
  editingNote = note;
  byId("note-title").textContent = scheduleReminder ? t.setReminder : note ? t.editNote : t.newNote;
  byId("note-body").value = note?.text ?? "";
  markdown.edit();
  const space = byId("note-space");
  space.replaceChildren(...snapshot.spaces.map(item => new Option(item.name, item.id)));
  space.value = note?.spaceId ?? selectedSpace ?? snapshot.spaces[0]?.id;
  byId("note-date").value = note ? toLocalInput(note.scheduledAt) : date ? `${dateKey(date)}T09:00` : "";
  const reminder = byId("note-reminder");
  reminder.required = scheduleReminder;
  reminder.value = scheduleReminder
    ? toLocalInput(Date.parse(note.scheduledAt) > Date.now() + 60000 ? note.scheduledAt : Date.now() + 3600000)
    : toLocalInput(note?.reminderAt);
  updateReminderState(!scheduleReminder && !!note?.reminderMuted);
  byId("delete-note").hidden = !note;
  setFormError("note", "");
  byId("note-dialog").showModal();
  if (scheduleReminder) reminder.focus();
}

function updateReminderState(muted) {
  const toggle = byId("note-alert");
  const value = byId("note-reminder").value;
  const delivered = editingNote?.reminderDeliveredAt && value === toLocalInput(editingNote.reminderAt);
  toggle.hidden = !value || byId("note-reminder").required;
  toggle.dataset.muted = String(muted);
  toggle.title = delivered ? t.delivered : muted ? t.unmute : t.mute;
  toggle.replaceChildren(icon(muted || delivered ? "bellOff" : "bell"), delivered ? t.delivered : muted ? t.reminderOff : t.reminderOn);
  toggle.disabled = Boolean(delivered);
}

function openSpace(space = null) {
  editingSpace = space;
  byId("space-title").textContent = space ? t.manageSpace : t.newSpace;
  byId("space-name").value = space?.name ?? "";
  byId("save-space").textContent = space ? t.save : t.create;
  byId("delete-space").hidden = !space;
  setFormError("space", "");
  byId("space-dialog").showModal();
}

function setFormError(form, message) {
  const field = byId(`${form}-error`);
  field.hidden = !message;
  field.textContent = message;
}

function setBusy(form, busy) {
  form.querySelectorAll("button").forEach(control => { control.disabled = busy; });
  form.setAttribute("aria-busy", String(busy));
}

function announce(message) {
  byId("announcement").textContent = message;
}

async function mutate(action) {
  ++writes;
  ++refreshId;
  try {
    const result = await action();
    showBanner("");
    return result;
  } finally {
    --writes;
  }
}

function saveEntity(collection, entity) {
  const items = snapshot[collection];
  const index = items.findIndex(item => item.id === entity.id);
  if (index >= 0) items.splice(index, 1, entity);
  else items.push(entity);
}

async function changeState(note, control, changes) {
  const source = control.closest(".note-list");
  const row = control.closest(".note-row");
  const selector = control.classList.contains("note-read") ? ".note-read" : ".note-bell";
  setBusy(row, true);
  try {
    const saved = await mutate(() => request(`notes/${note.id}`, "PATCH", { ...changes, expectedUpdatedAt: note.updatedAt }));
    saveEntity("notes", saved);
    render();
    const sameNote = source.querySelector(`[data-id="${note.id}"] ${selector}`);
    const fallback = source.querySelector(".note-open") ?? byId(currentView === "notes" ? "status" : "add-on-day");
    if (!source.closest("[hidden]")) (sameNote ?? fallback).focus({preventScroll: true});
    announce("isRead" in changes ? (saved.isRead ? t.read : t.unread) : (saved.reminderMuted ? t.reminderOff : t.reminderOn));
  } catch (error) {
    setBusy(row, false);
    if (error.message === t.noteConflict) await refresh();
    showBanner(error.message === t.noteConflict ? t.noteConflict : t.failed);
  }
}

async function saveNote(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const text = byId("note-body").value.trim();
  if (!text) {
    markdown.edit();
    setFormError("note", t.noteRequired);
    byId("note-body").focus();
    return;
  }
  setBusy(form, true);
  try {
    const reminder = byId("note-reminder");
    const reminderAt = updateInstant(reminder, editingNote?.reminderAt);
    const muted = byId("note-alert").dataset.muted === "true";
    if (!muted && (reminder.required || editingNote?.reminderMuted) && reminderAt && Date.parse(reminderAt) <= Date.now()) {
      reminder.focus();
      throw new Error(t.futureReminder);
    }
    const body = {
      text,
      spaceId: byId("note-space").value,
      scheduledAt: updateInstant(byId("note-date"), editingNote?.scheduledAt),
      reminderAt, reminderMuted: muted,
      expectedUpdatedAt: editingNote?.updatedAt,
    };
    const path = editingNote ? `notes/${encodeURIComponent(editingNote.id)}` : "notes";
    const saved = await mutate(() => request(path, editingNote ? "PUT" : "POST", body));
    saveEntity("notes", saved);
    byId("note-dialog").close();
    render();
    const savedButton = [...document.querySelectorAll(".note-open")].find(element => element.dataset.note === saved.id && !element.closest("[hidden]"));
    (savedButton ?? byId("add-note")).focus();
    announce(t.saved);
  } catch (error) {
    setFormError("note", error.message);
    if (error.message === t.outOfDate) void refresh();
  } finally {
    setBusy(form, false);
    updateReminderState(byId("note-alert").dataset.muted === "true");
  }
}

function confirmNoteRemoval(note) {
  removingNote = note;
  byId("remove-note-preview").textContent = note.text;
  setFormError("remove-note", "");
  byId("remove-note-dialog").showModal();
}

async function deleteNote(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const note = removingNote;
  setBusy(form, true);
  try {
    await mutate(() => request(`notes/${note.id}?expectedUpdatedAt=${encodeURIComponent(note.updatedAt)}`, "DELETE"));
    snapshot.notes = snapshot.notes.filter(item => item.id !== note.id);
    byId("remove-note-dialog").close();
    byId("note-dialog").close();
    render();
    byId("add-note").focus();
    announce(t.deleted);
  } catch (error) {
    setFormError("remove-note", error.message);
    if (error.message === t.noteConflict) void refresh();
  } finally {
    setBusy(form, false);
  }
}

async function saveSpace(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const name = byId("space-name").value.trim();
  if (!name) {
    setFormError("space", t.spaceRequired);
    byId("space-name").focus();
    return;
  }
  setBusy(form, true);
  try {
    const path = editingSpace ? `spaces/${encodeURIComponent(editingSpace.id)}` : "spaces";
    const saved = await mutate(() => request(path, editingSpace ? "PUT" : "POST", { name }));
    saveEntity("spaces", saved);
    byId("space-dialog").close();
    chooseSpace(saved.id);
    announce(t.spaceSaved);
  } catch (error) {
    setFormError("space", error.message);
  } finally {
    setBusy(form, false);
  }
}

async function openSpaceRemoval() {
  if (!editingSpace) return;
  const form = byId("space-form");
  const id = editingSpace.id;
  setBusy(form, true);
  try {
    // Freeze the exact profile the user confirms, independent of background refreshes.
    const current = await mutate(() => request("notes"));
    const space = current.spaces.find(item => item.id === id);
    if (!space) throw new Error(t.spaceConflict);
    const count = current.notes.filter(note => note.spaceId === id).length;
    const targets = current.spaces.filter(item => item.id !== id);
    removingSpace = { id, revision: current.revision, count, spaces: current.spaces };
    byId("remove-space-title").textContent = t.confirmSpaceDelete(space.name);
    byId("remove-space-warning").textContent = count ? t.spaceWarning(t.dayCount(count)) : t.emptySpace;
    byId("removal-options").hidden = !count;
    byId("move-notes").checked = true;
    byId("move-target").replaceChildren(...targets.map(item => new Option(item.name, item.id)), new Option(t.newDestination, "new"));
    byId("new-target").value = "";
    updateRemovalChoice();
    byId("space-dialog").close();
    byId("remove-space-dialog").showModal();
  } catch (error) {
    setFormError("space", error.message);
    void refresh();
  } finally {
    setBusy(form, false);
  }
}

function updateRemovalChoice() {
  const move = removingSpace.count > 0 && byId("move-notes").checked;
  const create = move && byId("move-target").value === "new";
  byId("move-fields").hidden = !move;
  byId("move-target").disabled = !move;
  byId("new-target-field").hidden = !create;
  byId("new-target").disabled = !create;
  const submit = byId("confirm-remove-space");
  submit.classList.toggle("primary", move);
  submit.classList.toggle("destructive", !move);
  submit.textContent = move ? t.moveAndDelete : removingSpace.count ? t.deleteTogether : t.deleteSpace;
  setFormError("remove-space", "");
}

async function deleteSpace(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const { id, count, revision, spaces } = removingSpace;
  const body = { revision, deleteNotes: count > 0 && byId("delete-notes").checked };
  if (count && !body.deleteNotes) {
    const target = byId("move-target").value;
    if (target === "new") {
      const name = byId("new-target").value.trim();
      if (!name || spaces.some(space => space.name.toLowerCase() === name.toLowerCase())) {
        setFormError("remove-space", name ? t.duplicateSpace : t.spaceRequired);
        byId("new-target").focus();
        return;
      }
      body.newSpaceName = name;
    } else body.destinationId = target;
  }
  setBusy(form, true);
  try {
    snapshot = await mutate(() => request(`spaces/${id}`, "DELETE", body));
    const destination = snapshot.spaces.find(item => item.id === body.destinationId || item.name === body.newSpaceName);
    byId("remove-space-dialog").close();
    chooseSpace(destination?.id ?? null);
    if (!snapshot.spaces.length) byId("add-note").focus();
    announce(destination ? t.moved(destination.name) : t.spaceDeleted);
  } catch (error) {
    setFormError("remove-space", error.message);
    if (error.message === t.spaceConflict) void refresh();
  } finally {
    setBusy(form, false);
  }
}

function openBoard(board, origin) {
  currentBoard = board;
  boardOrigin = origin;
  setView("board");
  byId("board-back-label").textContent = origin === "calendar" ? t.backToCalendar : t.backToBoards;
  byId("edit-board").disabled = true;
  updateBoardHeading();
  window.NoteeBoxBoard.show(board.id);
  byId("board-back").focus();
}

function updateBoardHeading() {
  byId("page-title").textContent = currentBoard.name || (currentBoard.day ? t.dayBoard : t.board);
  const date = byId("board-date");
  date.hidden = !currentBoard.day;
  if (currentBoard.day) {
    date.replaceChildren(icon("calendar"), formattedDay(currentBoard.day));
    date.title = t.showInCalendar;
  }
}

function boardDialog(board, day) {
  editingBoard = board;
  byId("board-title").textContent = board ? t.editBoard : t.newBoard;
  byId("board-name").value = board ? boardName(board) : "";
  byId("board-day").value = board?.day ?? day ?? "";
  byId("unlink-board").hidden = !byId("board-day").value;
  byId("delete-board").hidden = !board;
  byId("save-board").textContent = board ? t.save : t.create;
  setFormError("board", "");
  byId("board-dialog").showModal();
  byId("board-name").select();
}

async function saveBoardDetails(event) {
  event.preventDefault();
  const name = byId("board-name").value.trim();
  if (!name) {
    setFormError("board", t.boardNameRequired);
    byId("board-name").focus();
    return;
  }
  const form = event.currentTarget;
  setBusy(form, true);
  const board = editingBoard;
  try {
    const data = { name, day: byId("board-day").value || null, revision: board?.revision };
    const saved = await request(board ? `boards/${board.id}` : "boards", board ? "PATCH" : "POST", data);
    byId("board-dialog").close();
    replaceBoards([saved, ...boards.filter(item => item.id !== saved.id)]);
    if (board) {
      currentBoard = saved;
      window.NoteeBoxBoard.updateDetails(saved);
      updateBoardHeading();
    } else openBoard(saved, currentView);
  } catch (error) {
    setFormError("board", error.message);
    void refreshBoards();
  } finally { setBusy(form, false); }
}

async function deleteBoard() {
  const board = editingBoard;
  if (!board || !confirm(t.confirmBoardDelete(boardName(board)))) return;
  const form = byId("board-form");
  setBusy(form, true);
  try {
    await request(`boards/${board.id}?revision=${board.revision}`, "DELETE");
    byId("board-dialog").close();
    replaceBoards(boards.filter(item => item.id !== board.id));
    leaveBoard();
  } catch (error) {
    setFormError("board", error.message);
    void refreshBoards();
  } finally { setBusy(form, false); }
}

function leaveBoard() {
  setView(boardOrigin);
  byId(boardOrigin === "calendar" ? "open-board" : "add-board").focus();
}

function restoreView() {
  const match = /^#boards\/([a-f0-9]{32}|\d{4}-\d{2}-\d{2})$/.exec(location.hash);
  if (match) {
    if (currentView === "board" && currentBoard.id === match[1]) return;
    if (history.state?.selected) {
      selectedDate = new Date(history.state.selected + "T12:00:00");
      month = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    }
    openBoard(boards.find(board => board.id === match[1]) ?? { id: match[1] }, history.state?.boardOrigin ?? "boards");
  } else if (location.hash === "#boards") setView("boards");
  else if (location.hash === "#graph") setView("graph");
  else if (location.hash === "#notes") setView("notes");
  else if (!location.hash) setView("calendar");
}

byId("calendar-view").addEventListener("click", () => setView("calendar"));
byId("graph-view").addEventListener("click", () => setView("graph"));
byId("notes-view").addEventListener("click", () => setView("notes"));
byId("go-today").addEventListener("click", () => selectDate(new Date()));
byId("previous-month").addEventListener("click", () => moveMonth(-1));
byId("next-month").addEventListener("click", () => moveMonth(1));
document.addEventListener("keydown", event => {
  if (currentView !== "notes" || document.querySelector("dialog[open]") || event.defaultPrevented) return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.code === "KeyF") {
    event.preventDefault();
    byId("search").focus();
    byId("search").select();
  }
});
byId("search").addEventListener("keydown", event => {
  if (event.isComposing) return;
  if (event.key === "Escape") {
    event.preventDefault();
    byId("search").value = "";
    renderNotes(visibleNotes());
  } else if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    byId("all-notes").querySelector(".note-open")?.click();
  }
});
byId("search").addEventListener("input", () => renderNotes(visibleNotes()));
byId("status").addEventListener("change", () => renderNotes(visibleNotes()));
byId("add-note").addEventListener("click", () => snapshot.spaces.length ? openNote() : openSpace());
byId("add-on-day").addEventListener("click", () => openNote(null, selectedDate));
byId("boards-view").addEventListener("click", () => setView("boards"));
byId("board-search").addEventListener("input", renderLibrary);
byId("boards-retry").addEventListener("click", refreshBoards);
byId("add-board").addEventListener("click", () => boardDialog());
window.NoteeBoxBackup?.bind({language, current:()=>currentBoard?.id, error:showBanner,
  imported:board=>{openBoard(board,"boards"); void refreshBoards();}});
byId("open-board").addEventListener("click", () => boardDialog(null, dateKey(selectedDate)));
byId("edit-board").addEventListener("click", () => boardDialog(currentBoard));
byId("board-form").addEventListener("submit", saveBoardDetails);
byId("delete-board").addEventListener("click", deleteBoard);
byId("board-day").addEventListener("input", () => { byId("unlink-board").hidden = !byId("board-day").value; });
byId("unlink-board").addEventListener("click", () => {
  byId("board-day").value = "";
  byId("unlink-board").hidden = true;
  byId("board-day").focus();
});
byId("board-page").addEventListener("boards-changed", refreshBoards);
byId("board-page").addEventListener("board-state", event => {
  const details = event.detail;
  if (currentView !== "board" || details.id !== currentBoard?.id) return;
  byId("edit-board").disabled = !details.editable;
  byId("board-export-json").disabled = !details.editable;
  if (details.editable) {
    currentBoard = details;
    updateBoardHeading();
  }
});
byId("board-back").addEventListener("click", leaveBoard);
byId("board-date").addEventListener("click", () => {
  selectDate(new Date(currentBoard.day + "T12:00:00"));
  setView("calendar");
  byId("open-board").focus();
});
byId("add-space").addEventListener("click", () => openSpace());
byId("note-form").addEventListener("submit", saveNote);
byId("note-reminder").addEventListener("input", () => updateReminderState(false));
byId("note-alert").addEventListener("click", () => updateReminderState(byId("note-alert").dataset.muted !== "true"));
byId("delete-note").addEventListener("click", () => confirmNoteRemoval(editingNote));
byId("remove-note-form").addEventListener("submit", deleteNote);
byId("space-form").addEventListener("submit", saveSpace);
byId("delete-space").addEventListener("click", openSpaceRemoval);
byId("removal-options").addEventListener("change", updateRemovalChoice);
byId("remove-space-form").addEventListener("submit", deleteSpace);
document.querySelectorAll("dialog").forEach(dialog => dialog.addEventListener("cancel", event => {
  if (dialog.querySelector('form[aria-busy="true"]')) event.preventDefault();
}));
byId("reload").addEventListener("click", refresh);
document.querySelectorAll("[data-close]").forEach(control => {
  control.addEventListener("click", () => byId(control.dataset.close).close());
});
let updateSequence = 0;
let updateBusy = false;
function updateMessage(status) {
  switch (status.state) {
    case "available": return t.updateFound.replace("{0}", status.availableVersion);
    case "checking": return t.updateChecking;
    case "current": return t.updateCurrent;
    case "error": return t.updateError;
    default: return t.updateIdle;
  }
}
function renderUpdateStatus(status) {
  const message = updateMessage(status);
  byId("updates-dialog-status").textContent = message;
  byId("updates-status").textContent = status.state === "idle" ? "" : message;
  byId("updates-native").hidden = !status.installationSupported || status.state !== "available";
  byId("update-notice").hidden = status.state !== "available";
  byId("update-notice-text").textContent = status.state === "available" ? message : "";
}
async function loadUpdateStatus(manual = false) {
  if (updateBusy) return;
  const sequence = ++updateSequence;
  if (manual) {
    updateBusy = true;
    byId("updates-native").hidden = true;
    byId("updates-check").disabled = byId("updates-dialog-check").disabled = true;
    byId("updates-dialog-status").textContent = byId("updates-status").textContent = t.updateChecking;
  }
  try {
    const status = await request(manual ? "updates/check" : "updates", manual ? "POST" : "GET");
    if (sequence !== updateSequence) return;
    renderUpdateStatus(status);
    if (!manual && status.state === "checking") window.setTimeout(() => loadUpdateStatus(), 1200);
  } catch {
    if (sequence === updateSequence) {
      byId("updates-dialog-status").textContent = byId("updates-status").textContent = t.updateError;
      byId("updates-native").hidden = true;
      byId("update-notice").hidden = true;
    }
  } finally {
    if (manual) {
      updateBusy = false;
      byId("updates-check").disabled = byId("updates-dialog-check").disabled = false;
    }
  }
}
function openUpdateDetails() {
  byId("updates-dialog").showModal();
  void loadUpdateStatus();
}
byId("updates-check").addEventListener("click", () => {
  if (currentView === "board" && matchMedia("(max-width: 690px)").matches) byId("updates-dialog").showModal();
  void loadUpdateStatus(true);
});
byId("updates-dialog-check").addEventListener("click", () => loadUpdateStatus(true));
byId("updates-details").addEventListener("click", openUpdateDetails);
byId("update-notice-details").addEventListener("click", openUpdateDetails);
byId("updates-native").addEventListener("click", async () => {
  try {
    await request("updates/open", "POST");
    byId("updates-dialog-status").textContent = t.updateOpened;
  } catch { byId("updates-dialog-status").textContent = t.updateError; }
});
window.addEventListener("focus", () => loadUpdateStatus());
void loadUpdateStatus();

window.addEventListener("popstate", restoreView);
window.addEventListener("focus", refresh);
window.setInterval(() => {
  if (!document.hidden) void refresh();
}, 15_000);

render();
if (location.hash) restoreView();
void refresh();
