"use strict";

// Highlight one cell at a time. No timers or motion, and no access to the
// answer key. A hint can only inspect the prediction prompts in its own list.
function traceControls(list, labels) {
  if (list.previousElementSibling?.classList.contains("trace-tools")) list.previousElementSibling.remove();
  const cells = [...list.querySelectorAll("li > *")];
  if (!cells.length) return;
  const controls = document.createElement("div");
  controls.className = "trace-tools";
  list.before(controls);
  let index = -1;
  const step = (label, action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.onclick = action;
    controls.append(button);
    return button;
  };
  const start = step("Step through", () => select(0));
  const prev = step("Previous", () => select(index - 1));
  const next = step("Next", () => select(index + 1));
  const stop = step("Show all", () => select(-1));
  const status = document.createElement("output");
  status.setAttribute("aria-live", "polite");
  controls.append(status);
  function select(n) {
    if (cells[index]) cells[index].removeAttribute("aria-current");
    index = n;
    start.textContent = n < 0 ? "Step through" : "Replay";
    prev.hidden = next.hidden = stop.hidden = status.hidden = n < 0;
    prev.disabled = n === 0;
    next.disabled = n === cells.length - 1;
    if (n < 0) {
      status.textContent = "";
      if (document.activeElement === stop) start.focus();
      return;
    }
    const cell = cells[n];
    cell.setAttribute("aria-current", "step");
    const path = cells.length > 3 ? "Path "+(Math.floor(n/3)+1)+" · " : "";
    status.textContent = path+labels[n%3]+" · "+cell.textContent;
  }
  select(-1);
}

// The compiler still runs in a worker. A handoff to Play is always an
// explicit action, with no query flags or automatic execution.
function playButton(parent, source) {
  const link = document.createElement("button");
  link.type = "button";
  link.textContent = "Open in Playground ↗";
  const error = document.createElement("span");
  error.setAttribute("role","status");
  link.onclick = () => {
    const code = source();
    const bytes = new TextEncoder().encode(code);
    if (bytes.length > 4096 || new TextDecoder("utf-8",{ignoreBOM:true}).decode(bytes) !== code) {
      error.textContent = "Play links support up to 4,096 bytes of UTF-8. Shorten the code or copy it into Play.";
      return;
    }
    error.textContent = "";
    const share = btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    window.open("../play/#code="+share,"_blank","noopener,noreferrer");
  };
  parent.append(link,error);
}

// Optional device-local drafts. Keep them out of the quiz's grading record.
// No program, result or project decision is executed when a draft is loaded.
const notebook = (() => {
  const key = "atto.practice.v1";
  let saved = {};
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (data && typeof data === "object" && !Array.isArray(data)) saved = data;
  } catch { /* Storage is optional. */ }
  function get(id) { return saved[id]; }
  function hasData() { return Object.keys(saved).length > 0; }
  function save(id, data) {
    if (data === undefined) delete saved[id];
    else saved[id] = data;
    if (hasData()) $("clear-progress").hidden = false;
    try {
      if (hasData()) localStorage.setItem(key,JSON.stringify(saved));
      else localStorage.removeItem(key);
    } catch {
      $("saved-note").textContent = "Practice changes are available in this tab only. Browser storage is unavailable.";
    }
  }
  function draft(id, field, original) {
    const value = get(id);
    field.value = typeof value === "string" && value.length <= field.maxLength ? value : original;
  }
  function clear() {
    saved = {};
    localStorage.removeItem(key);
  }
  return {get, save, draft, clear, hasData};
})();

playButton($("run").parentNode, () => $("source").value);
