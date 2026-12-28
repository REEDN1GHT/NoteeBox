import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

const load = name => readFileSync(new URL("../src/NoteeBox.Desktop/DashboardWeb/" + name, import.meta.url), "utf8");
const { graphData, noteCaption, noteSearchFilter } = runInNewContext(load("notes.js") + "\n" + load("graph.js") + "\n({ graphData, noteCaption, noteSearchFilter })");
const matches = noteSearchFilter("  МАЙ\tотче  ");
assert(matches("# ОТЧЁТ\n" + "x".repeat(500) + " за май"));
assert(!matches("Планы на май"));
assert(noteSearchFilter("отчёт")("Отчет"));
assert(noteSearchFilter(" \t ")("One"));
const spaces = ["work", "home", "empty"].map(id => ({ id, name:id }));
const notes = [
  ["work", "# **Проект**\n#Дизайн #дизайн"],
  ["home", "Уроки\n[[проект]] #дизайн"],
  ["work", "Example\n~~~\n[[Проект]] #дизайн\n~~~"],
  ["work", "Example"],
  ["home", "[[Example]]\n\x60#дизайн\x60"]
].map(([spaceId,text],id) => ({spaceId, text, id}));
const data = graphData({spaces,notes});
assert.equal(data.hubs.length, 3);
assert.equal(data.hubs[2].children.length, 0);
assert.equal(data.leaves.length, notes.length);
assert.equal(data.links.length, 2);
assert(data.links.every(link => link.from.note.id === 0 && link.to.note.id === 1));
assert.equal(noteCaption("## [Title](https://example.org)\ntext"), "Title");
assert.equal(graphData({spaces:[],notes:[]}).hubs.length, 0);
console.log("OK space graph, empty spaces, links, tags, Markdown and ambiguous titles");
