import { readPrograms, saveProgram, deleteProgram, exportPrograms, importPrograms, MAX_BACKUP_BYTES } from './saved-programs.js';

/** Keep native editor and built-in samples; user programs are explicitly saved
 * only to this origin's localStorage, never sent to a program service.
 */
export function installProgramPicker({ selector, editor, nameInput, saveButton, deleteButton,
  savedGroup, status, loadSample, onSelectionChange = () => {},
  onSelectionStart = () => {}, onLoadingChange = () => {}, exportButton = null, importButton = null, importFile = null }) {
  let currentSelection = 'hello', customMode = false, selectedName = null;
  let cleanSource = '', generation = 0, pending = false, writingSource = false;
  const tell = message => { status.textContent = message; };
  const notify = () => onSelectionChange(selector.value);
  const storage = () => window.localStorage; // getter may throw: caught at use sites
  const isDirty = () => customMode && (editor.value !== cleanSource ||
    nameInput.value.trim() !== (selectedName ?? ''));
  // Warn on program switches, not beforeunload: browser modal unload dialogs
  // blocked real Chromium automation and cannot be reliably customized.
  const edit = source => {
    writingSource = true;
    try {
    editor.value = source;
    // Loading another example must start at line 1, not inherit the previous
    // program's scroll/caret position (which can hide the opening comments).
    editor.setSelectionRange(0, 0);
    editor.scrollTop = 0;
    editor.scrollLeft = 0;
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    cleanSource = source;
    } finally { writingSource = false; }
  };
  function cancelPending() {
    if (!pending) return;
    ++generation;
    pending = false;
    selector.value = currentSelection;
    notify();
    onLoadingChange(false);
  }
  editor.addEventListener('input', () => {
    if (!writingSource) cancelPending();
  });
  // Name edits are newer editor intent too, even while a sample fetch is pending.
  nameInput.addEventListener('input', () => {
    if (customMode) cancelPending();
  });
  const controls = (enabled, savedName = null) => {
    customMode = enabled;
    selectedName = savedName;
    nameInput.hidden = saveButton.hidden = !enabled;
    deleteButton.hidden = !enabled || savedName === null;
    nameInput.value = savedName || '';
  };
  function refresh(selected = currentSelection) {
    let programs = [];
    try { programs = readPrograms(storage()); }
    catch { tell('Local storage unavailable; saved programs cannot be loaded'); }
    const options = programs.map(({name}) => new Option(name, 'saved:' + name));
    savedGroup.replaceChildren(...options); // text-only options, no HTML parsing
    selector.value = selected;
    notify();
    return programs;
  }
  async function choose(value) {
    const request = ++generation;
    if (pending) { pending = false; onLoadingChange(false); }
    if (value === 'custom:new') {
      // Keep the current source when creating a custom copy of a sample.
      controls(true);
      currentSelection = value;
      cleanSource = editor.value;
      notify();
      tell('Custom draft — name it and click Save');
      return;
    }
    if (value.startsWith('saved:')) {
      const name = value.slice(6), program = refresh(value).find(p => p.name === name);
      if (!program) {
        selector.value = currentSelection;
        notify();
        tell('Saved program not found in this browser');
        return false;
      }
      controls(true, name);
      edit(program.source);
      currentSelection = value;
      notify();
      tell('Loaded “' + name + '” from this browser');
      return;
    }
    pending = true;
    onLoadingChange(true);
    try {
      const sample = await loadSample(value);
      if (request !== generation) return false;
      selector.value = value;
      controls(false);
      edit(sample);
      currentSelection = value;
      notify();
      tell('Ready');
      return true;
    } catch (error) {
      if (request !== generation) return false;
      selector.value = currentSelection;
      notify();
      tell('Cannot load program: ' + error.message);
      return false;
    } finally {
      if (request === generation) { pending = false; onLoadingChange(false); }
    }
  }
  selector.addEventListener('change', async () => {
    const requested = selector.value;
    // Revoke stale guest Wasm before a fetch without emitting source-loaded input.
    onSelectionStart();
    notify();
    if (isDirty() &&
        !window.confirm('This custom program has unsaved changes. Discard them?')) {
      cancelPending();
      selector.value = currentSelection;
      notify();
      return;
    }
    try { await choose(requested); }
    catch (error) { tell('Cannot load program: ' + error.message); selector.value = currentSelection; notify(); }
  });
  saveButton.addEventListener('click', () => {
    if (!customMode) return;
    cancelPending();
    try {
      const candidate = nameInput.value.trim();
      const collision = readPrograms(storage()).some(p => p.name === candidate);
      if (collision && selectedName !== candidate &&
          !window.confirm('Overwrite the saved program “' + candidate + '”?')) return;
      const all = saveProgram(storage(), nameInput.value, editor.value);
      selectedName = nameInput.value.trim();
      cleanSource = editor.value;
      currentSelection = 'saved:' + selectedName;
      refresh(currentSelection);
      controls(true, selectedName);
      tell('Saved “' + selectedName + '” locally (' + all.length + ' programs)');
    } catch (error) { tell('Save failed: ' + error.message); }
  });
  deleteButton.addEventListener('click', () => {
    if (!selectedName || !window.confirm('Delete local program “' + selectedName + '”?')) return;
    cancelPending();
    try {
      deleteProgram(storage(), selectedName);
      refresh('custom:new');
      controls(true);
      currentSelection = 'custom:new';
      cleanSource = editor.value; // keep code as an unsaved draft after deletion
      tell('Saved program deleted; current code remains in the editor');
    } catch (error) { tell('Delete failed: ' + error.message); }
  });
  if (exportButton) exportButton.addEventListener('click', () => {
    try {
      const blob = new Blob([exportPrograms(storage())], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      try {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'atto-programs-backup.json';
        link.click();
      } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
      tell('Saved program backup exported to JSON');
    } catch (error) { tell('Backup failed: ' + error.message); }
  });
  if (importButton && importFile) {
    importButton.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', async () => {
      const file = importFile.files?.[0];
      if (!file) return;
      try {
        if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds 512 KiB');
        const json = await file.text();
        let result;
        try { result = importPrograms(storage(), json); }
        catch (error) {
          if (!String(error.message).startsWith('Import conflict:') ||
              !window.confirm('Imported names already exist. Overwrite those programs?')) throw error;
          result = importPrograms(storage(), json, {onConflict: 'replace'});
        }
        refresh();
        tell('Imported ' + result.imported + ' program(s); ' + result.conflicts + ' name conflict(s)');
      } catch (error) { tell('Import failed: ' + error.message); }
      finally { importFile.value = ''; }
    });
  }
  refresh();
  return {
    async initialize(sharedCode = null, initialSample = 'hello') {
      if (sharedCode !== null) {
        cancelPending();
        ++generation;
        selector.value = 'custom:new';
        currentSelection = 'custom:new';
        controls(true);
        edit(sharedCode);
        notify();
        return;
      }
      if (initialSample === 'custom:new') {
        cancelPending();
        ++generation;
        selector.value = 'custom:new';
        currentSelection = 'custom:new';
        controls(true);
        edit('pub fnc main(): int { return 0; }\n');
        notify();
        tell('Custom draft — name it and click Save');
        return;
      }
      return await choose(initialSample);
    }
  };
}
