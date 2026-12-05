import { readPrograms, saveProgram, deleteProgram, exportPrograms, importPrograms, decodeBackup, MAX_BACKUP_BYTES, STORAGE_KEY, withProgramStorageLock } from './saved-programs.js';

// Resolve an authority-selected backend once, without delaying editor
// initialization. Failure stays failed: never substitute a legacy writer.
export function deferredEditorLibrarySession(open) {
  let promise,closed=false,unsubscribe;
  const listeners=new Set();
  function session(){
    if(closed)return Promise.reject(new Error('Program library session closed'));
    if(!promise)promise=Promise.resolve().then(open).then(value=>{
      if(closed){value.close();throw new Error('Program library session closed');}
      try{
        unsubscribe=value.subscribe(state=>{
          if(!closed)for(const listener of [...listeners])listener(state);
        });
        return value;
      }catch(error){value.close();throw error;}
    });
    return promise;
  }
  async function call(method,...args){
    const value=await session();
    if(closed)throw new Error('Program library session closed');
    return value[method](...args);
  }
  return {
    subscribe(listener){
      if(closed)throw new Error('Program library session closed');
      listeners.add(listener);
      return ()=>listeners.delete(listener);
    },
    refresh:()=>call('refresh'),
    load:name=>call('load',name),
    commit:(operation,revision)=>call('commit',structuredClone(operation),revision),
    exportBackup:()=>call('exportBackup'),
    close(){
      if(closed)return;
      closed=true;listeners.clear();unsubscribe?.();
      promise?.then(value=>value.close(),()=>{});
    }
  };
}

/** Keep native editor and built-in samples; user programs are explicitly saved
 * only to this origin's localStorage, never sent to a program service.
 */
export function installProgramPicker({ selector, editor, nameInput, saveButton, deleteButton,
  savedGroup, status, loadSample, onSelectionChange = () => {},
  onSelectionStart = () => {}, onLoadingChange = () => {}, exportButton = null, importButton = null, importFile = null, librarySession = null, draftRecovery = null }) {
  let currentSelection = 'hello', customMode = false, selectedName = null;
  let cleanSource = '', generation = 0, editorIntent = 0, pending = false, writingSource = false;
  let loadedRevision = null, storageBusy = false, newestLibrary = null, unsavedDraft = false;
  let loadedLocalRecord = null;
  // A localStorage record observation is a stale-edit guard, not a cross-tab transaction.
  const localRecord = name => readPrograms(storage()).find(p => p.name === name) ?? null;
  const sameRecord = (a,b) => a === null || b === null ? a === b :
    a.name === b.name && a.source === b.source && a.updatedAt === b.updatedAt;
  const requireLocalRecord = (name, expected) => {
    if (!sameRecord(localRecord(name), expected))
      throw new Error('Saved program changed in another tab; reload it or save under a new name');
  };
  const tell = message => { status.textContent = message; };
  const notify = () => onSelectionChange(selector.value);
  const storage = () => window.localStorage; // getter may throw: caught at use sites
  const isDirty = () => customMode && (unsavedDraft || editor.value !== cleanSource ||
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
    if (!writingSource) { ++editorIntent; cancelPending(); }
  });
  nameInput.addEventListener('input', () => {
    if (!writingSource) { ++editorIntent; cancelPending(); }
  });
  const controls = (enabled, savedName = null) => {
    customMode = enabled;
    selectedName = savedName;
    loadedRevision = null;
    loadedLocalRecord = null;
    unsavedDraft = false;
    nameInput.hidden = saveButton.hidden = !enabled;
    deleteButton.hidden = !enabled || savedName === null;
    nameInput.value = savedName || '';
  };
  // A peer notification updates only the options, never the editor's source
  // or its observed edit revision. Keep a deleted selection visible until
  // the user explicitly switches or resolves the conflict.
  function renderPrograms(programs, selected = selector.value) {
    const options = programs.map(({name}) => new Option(name, 'saved:' + name));
    if (selected.startsWith('saved:') && !options.some(o => o.value === selected))
      options.push(new Option(selected.slice(6) + ' (no longer saved)', selected));
    savedGroup.replaceChildren(...options);
    selector.value = selected;
    notify();
  }
  function observeLibrary(state, selected = selector.value) {
    if (newestLibrary === null || state.revision > newestLibrary.revision)
      newestLibrary = state;
    renderPrograms(newestLibrary.programs, selected);
  }
  const unsubscribe = librarySession?.subscribe(state => observeLibrary(state));
  async function storageAction(action) {
    if (storageBusy) return;
    storageBusy = true;
    const buttons = [selector, saveButton, deleteButton, exportButton, importButton].filter(Boolean);
    const disabled = buttons.map(button => button.disabled);
    buttons.forEach(button => { button.disabled = true; });
    try { return await action(); }
    finally {
      storageBusy = false;
      buttons.forEach((button,i) => { button.disabled = disabled[i]; });
    }
  }
  function refresh(selected = currentSelection) {
    let programs = [];
    try { programs = readPrograms(storage()); }
    catch { tell('Local storage unavailable; saved programs cannot be loaded'); }
    renderPrograms(programs, selected); // text-only options, no HTML parsing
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
    if (value.startsWith('saved:') && librarySession) {
      pending = true;
      onLoadingChange(true);
      try {
        const {program,revision} = await librarySession.load(value.slice(6));
        if (request !== generation) return false;
        controls(true,program.name);
        loadedRevision = revision;
        edit(program.source);
        currentSelection = value;
        selector.value = value;
        notify();
        tell('Loaded “' + program.name + '” from this browser');
        return true;
      } catch (error) {
        if (request === generation) {
          selector.value = currentSelection;
          notify();
          tell('Cannot load program: ' + error.message);
        }
        return false;
      } finally {
        if (request === generation) { pending = false; onLoadingChange(false); }
      }
    }
    if (value.startsWith('saved:')) {
      const name = value.slice(6), program = refresh(currentSelection).find(p => p.name === name);
      if (!program) {
        tell('Saved program not found in this browser; editor contents preserved');
        return false;
      }
      selector.value = value;
      controls(true, name);
      loadedLocalRecord = program;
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
    if (storageBusy) { selector.value = currentSelection; return; }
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
  saveButton.addEventListener('click', async () => {
    if (!customMode || storageBusy) return;
    cancelPending();
    if (librarySession) {
      const candidate = nameInput.value.trim(), source = editor.value;
      const baseName = selectedName, baseRevision = loadedRevision;
      const originalName = nameInput.value;
      return storageAction(async () => {
        try {
          let kind = 'create', revision;
          if (candidate === baseName) {
            kind = 'replace'; revision = baseRevision;
          } else {
            const observed = await librarySession.refresh();
            if (observed.programs.some(p => p.name === candidate)) {
              if (!window.confirm('Overwrite the saved program “' + candidate + '”?')) return;
              kind = 'replace'; revision = observed.revision;
            }
          }
          const state = await librarySession.commit({kind,name:candidate,source,updatedAt:Date.now()},revision);
          selectedName = candidate;
          loadedRevision = state.revision;
          cleanSource = source;
          unsavedDraft = false;
          currentSelection = 'saved:' + candidate;
          observeLibrary(state,currentSelection);
          deleteButton.hidden = false;
          if (nameInput.value === originalName) nameInput.value = candidate;
          tell('Saved “' + candidate + '” locally' +
            (isDirty() ? '; newer editor changes remain unsaved' : ''));
        } catch (error) { tell('Save failed: ' + error.message + '; editor contents preserved'); }
      });
    }
    const candidate = nameInput.value.trim(), source = editor.value, originalName = nameInput.value;
    const baseName = selectedName, baseRecord = loadedLocalRecord;
    return storageAction(async () => {
      try {
        const all = await withProgramStorageLock(() => {
          const observed = localRecord(candidate);
          if (baseName === candidate) requireLocalRecord(candidate, baseRecord);
          else if (observed && !window.confirm('Overwrite the saved program “' + candidate + '”?')) return null;
          requireLocalRecord(candidate, observed);
          return saveProgram(storage(), candidate, source);
        });
        if (all === null) return;
        const newerName = nameInput.value;
        currentSelection = 'saved:' + candidate;
        refresh(currentSelection);
        controls(true, candidate);
        if (newerName !== originalName) nameInput.value = newerName;
        cleanSource = source;
        loadedLocalRecord = all.find(p => p.name === candidate) ?? null;
        tell('Saved “' + candidate + '” locally (' + all.length + ' programs)' +
          (isDirty() ? '; newer editor changes remain unsaved' : ''));
      } catch (error) { tell('Save failed: ' + error.message + '; editor contents preserved'); }
    });
  });
  deleteButton.addEventListener('click', async () => {
    if (storageBusy || !selectedName || !window.confirm('Delete local program “' + selectedName + '”?')) return;
    cancelPending();
    if (librarySession) {
      const name = selectedName, revision = loadedRevision;
      return storageAction(async () => {
        try {
          const state = await librarySession.commit({kind:'delete',name},revision);
          currentSelection = 'custom:new';
          // Preserve a replacement name typed while deletion was pending.
          // The deleted record's original name may be cleared, but a new
          // name is unsaved editor input, just like newly typed source.
          const draftName = nameInput.value !== name ? nameInput.value : '';
          controls(true);
          nameInput.value = draftName;
          cleanSource = editor.value;
          unsavedDraft = true;
          observeLibrary(state,currentSelection);
          tell('Saved program deleted; current code remains in the editor');
        } catch (error) { tell('Delete failed: ' + error.message + '; editor contents preserved'); }
      });
    }
    const name = selectedName, record = loadedLocalRecord;
    return storageAction(async () => {
      try {
        await withProgramStorageLock(() => {
          requireLocalRecord(name, record);
          deleteProgram(storage(), name);
        });
        const draftName = nameInput.value !== name ? nameInput.value : '';
        refresh('custom:new');
        controls(true);
        nameInput.value = draftName;
        currentSelection = 'custom:new';
        cleanSource = editor.value;
        unsavedDraft = true;
        tell('Saved program deleted; current code remains in the editor');
      } catch (error) { tell('Delete failed: ' + error.message + '; editor contents preserved'); }
    });
  });
  if (exportButton) exportButton.addEventListener('click', async () => {
    if (storageBusy) return;
    try {
      const blob = new Blob([librarySession ? await librarySession.exportBackup() : exportPrograms(storage())], {type: 'application/json'});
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
      if (!file || storageBusy) return;
      if (librarySession) {
        return storageAction(async () => {
          try {
            if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds 512 KiB');
            const json = await file.text();
            const incoming = decodeBackup(json);
            const observed = await librarySession.refresh();
            const names = new Set(observed.programs.map(p=>p.name));
            const collisions = incoming.filter(p=>names.has(p.name)).length;
            if (collisions && !window.confirm('Imported names already exist. Overwrite those programs?')) return;
            const state = await librarySession.commit({kind:'import',backup:json,onConflict:collisions?'replace':'reject'},observed.revision);
            observeLibrary(state);
            tell('Imported ' + incoming.length + ' program(s); ' + collisions + ' name conflict(s)');
          } catch (error) { tell('Import failed: ' + error.message); }
          finally { importFile.value = ''; }
        });
      }
      return storageAction(async () => {
        try {
          if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds 512 KiB');
          const json = await file.text();
          const result = await withProgramStorageLock(() => {
            const before = storage().getItem(STORAGE_KEY);
            try { return importPrograms(storage(), json); }
            catch (error) {
              if (!String(error.message).startsWith('Import conflict:') ||
                  !window.confirm('Imported names already exist. Overwrite those programs?')) throw error;
              if (storage().getItem(STORAGE_KEY) !== before)
                throw new Error('Saved programs changed during confirmation; retry import');
              return importPrograms(storage(), json, {onConflict: 'replace'});
            }
          });
          refresh();
          tell('Imported ' + result.imported + ' program(s); ' + result.conflicts + ' name conflict(s)');
        } catch (error) { tell('Import failed: ' + error.message); }
        finally { importFile.value = ''; }
      });
    });
  }
  // Experimental, opt-in UI. No checkpoint is created by opening the picker,
  // typing, restoring, or switching programs unless automatic checkpoints
  // are explicitly enabled for this page. The caller owns the database.
  let closeRecovery=()=>{};
  if (draftRecovery) {
    const {library,list,checkpointButton,restoreButton,discardButton,refreshButton,recoveryStatus,
      makeId=()=>crypto.randomUUID(),now=()=>Date.now(),activateButton=null,
      autoInput=null,intervalInput=null}=draftRecovery;
    let observed=null,busy=false,closed=false,activated=!activateButton;
    let autoTimer,autoEpoch=0,autoSlot=null;
    const autoIntervals=new Set(['2','5','10','30']);
    const stopAuto=()=>{
      ++autoEpoch;
      if(autoTimer!==undefined)clearTimeout(autoTimer);
      autoTimer=undefined;
      autoSlot=null;
      if(autoInput)autoInput.checked=false;
    };
    const tellRecovery=message=>{if(!closed)recoveryStatus.textContent=message;};
    const updateControls=()=>{
      const selected=observed?.drafts.some(d=>d.id===list.value);
      list.disabled=refreshButton.disabled=checkpointButton.disabled=busy||closed||!activated;
      if(activateButton)activateButton.disabled=busy||closed||activated;
      if(autoInput)autoInput.disabled=closed||!activated;
      if(intervalInput)intervalInput.disabled=closed||!activated;
      restoreButton.disabled=discardButton.disabled=busy||closed||!activated||!selected;
    };
    const render=state=>{
      if(closed)return;
      const previous=list.value;
      observed=state;
      list.replaceChildren(...state.drafts.map(d=>new Option(
        (d.name.trim()||'Untitled draft')+' · '+new Date(d.updatedAt).toLocaleString(),d.id)));
      // A refreshed or removed selection never silently targets another draft.
      list.value=state.drafts.some(d=>d.id===previous)?previous:'';
      updateControls();
    };
    const attempt=async action=>{
      if(busy||closed||!activated)return;
      busy=true;updateControls();
      try{await action();}
      catch(error){tellRecovery('Draft recovery: '+error.message);}
      finally{busy=false;updateControls();}
    };
    const editable=()=>!storageBusy&&!pending&&!editor.readOnly&&!selector.disabled;
    const selectedDraft=()=>{
      const draft=observed?.drafts.find(d=>d.id===list.value);
      if(!draft)throw Error('Select a checkpoint first');
      return {draft,revision:observed.revision};
    };
    const refresh=()=>attempt(async()=>{
      render(await library.readDrafts());
      tellRecovery(observed?.drafts.length+' recoverable draft(s)');
    });
    const checkpoint=()=>attempt(async()=>{
      if(!editable())throw Error('Wait for the current editor operation');
      const draft={id:makeId(),name:customMode?nameInput.value:'',source:editor.value,updatedAt:now()};
      const intent=editorIntent,selection=currentSelection,request=generation;
      // Each explicit checkpoint is a fresh copy, never an overwrite of a peer.
      // Read current revision once; never retry a rejected mutation implicitly.
      const snapshot=await library.readDrafts();
      if(closed)return;
      if(snapshot.drafts.some(d=>d.id===draft.id))throw Error('Checkpoint identifier already exists; try again');
      render(await library.checkpointDraft(draft,snapshot.revision));
      tellRecovery(editorIntent===intent&&currentSelection===selection&&generation===request&&
        editor.value===draft.source&&(customMode?nameInput.value:'')===draft.name
        ? 'Draft checkpoint saved locally'
        : 'Draft checkpoint saved; newer editor changes remain uncheckpointed');
    });
    // A rolling automatic slot belongs to this page and one selection generation.
    // Never overwrite a slot changed/deleted by a peer, and never evict a draft.
    const sameDraft=(a,b)=>a&&b&&a.id===b.id&&a.name===b.name&&a.source===b.source&&a.updatedAt===b.updatedAt;
    const scheduleAuto=()=>{
      if(autoTimer!==undefined)clearTimeout(autoTimer);
      autoTimer=undefined;
      if(closed||!activated||!autoInput?.checked)return;
      const interval=intervalInput?.value;
      if(!autoIntervals.has(interval)){stopAuto();tellRecovery('Invalid checkpoint interval');return;}
      const epoch=autoEpoch;
      autoTimer=setTimeout(async()=>{
        autoTimer=undefined;
        if(closed||epoch!==autoEpoch||!autoInput.checked)return;
        try{
          if(!busy&&editable()&&customMode&&isDirty()){
            busy=true;updateControls();
            try{
              const request=generation,selection=currentSelection,intent=editorIntent;
              if(autoSlot&&(autoSlot.generation!==request||autoSlot.selection!==selection))autoSlot=null;
              const source=editor.value,name=nameInput.value;
              if(!autoSlot||autoSlot.draft.source!==source||autoSlot.draft.name!==name){
                const previous=autoSlot?.draft;
                const draft={id:previous?.id??makeId(),source,name,updatedAt:now()};
                const snapshot=await library.readDrafts();
                if(closed||epoch!==autoEpoch||!autoInput.checked||!editable()||
                    generation!==request||currentSelection!==selection||editorIntent!==intent||
                    editor.value!==source||nameInput.value!==name)return;
                const stored=snapshot.drafts.find(d=>d.id===draft.id);
                if(previous?!sameDraft(stored,previous):stored!==undefined)
                  throw Error('Automatic checkpoint changed in another tab; select a new slot explicitly');
                const state=await library.checkpointDraft(draft,snapshot.revision);
                if(closed||epoch!==autoEpoch)return;
                autoSlot={generation:request,selection,draft};
                render(state);
                tellRecovery(editorIntent===intent&&editor.value===source&&nameInput.value===name
                  ?'Automatic checkpoint saved locally':'Automatic checkpoint saved; newer edits remain uncheckpointed');
              }
            }finally{busy=false;updateControls();}
          }
        }catch(error){
          if(!closed&&epoch===autoEpoch){stopAuto();tellRecovery('Automatic checkpoints paused: '+error.message);}
        }finally{if(!closed&&epoch===autoEpoch)scheduleAuto();}
      },Number(interval)*1000);
    };
    const changeAuto=()=>{
      stopAutoTimerOnly();
      if(!autoInput.checked){stopAuto();tellRecovery('Automatic checkpoints off; stored copies retained');return;}
      if(!activated||closed){stopAuto();return;}
      tellRecovery('Automatic checkpoints enabled for this page');
      scheduleAuto();
    };
    function stopAutoTimerOnly(){
      ++autoEpoch;
      if(autoTimer!==undefined)clearTimeout(autoTimer);
      autoTimer=undefined;
      // Forget the rolling slot when changing settings during a write so a
      // completed but unobserved write cannot later be overwritten.
      if(busy)autoSlot=null;
    }
    const restore=()=>attempt(async()=>{
      if(!editable())throw Error('Wait for the current editor operation');
      const {draft,revision}=selectedDraft();
      const before={source:editor.value,name:nameInput.value,generation,intent:editorIntent,selection:currentSelection};
      if(!window.confirm('Restore this checkpoint into the editor? Current editor contents will be replaced.'))return;
      const fresh=await library.readDrafts();
      if(closed)return;
      const current=fresh.drafts.find(d=>d.id===draft.id);
      if(fresh.revision!==revision||!current||current.name!==draft.name||current.source!==draft.source||current.updatedAt!==draft.updatedAt){
        render(fresh);
        throw Error('Checkpoint list changed; select and confirm again');
      }
      if(!editable()||before.source!==editor.value||before.name!==nameInput.value||
          before.generation!==generation||before.intent!==editorIntent||before.selection!==currentSelection)
        throw Error('Editor changed during recovery; current contents preserved');
      onSelectionStart();
      ++generation;
      controls(true);
      currentSelection=selector.value='custom:new';
      edit(draft.source);
      nameInput.value=draft.name;
      unsavedDraft=true;
      notify();
      tellRecovery('Checkpoint restored as an unsaved copy; stored checkpoint retained');
    });
    const discard=()=>attempt(async()=>{
      const {draft,revision}=selectedDraft();
      if(!window.confirm('Discard this stored checkpoint? The editor will not be changed.'))return;
      if(closed)return;
      render(await library.discardDraft(draft.id,revision));
      tellRecovery('Stored checkpoint discarded; editor contents preserved');
    });
    const activate=async()=>{
      if(activated||busy||closed)return;
      activated=true;
      await attempt(async()=>{
        try{
          render(await library.readDrafts());
          tellRecovery(observed.drafts.length+' recoverable draft(s)');
        }catch(error){activated=false;throw error;}
      });
    };
    const handlers=[[list,'change',updateControls],[refreshButton,'click',refresh],
      [checkpointButton,'click',checkpoint],[restoreButton,'click',restore],[discardButton,'click',discard]];
    if(activateButton)handlers.push([activateButton,'click',activate]);
    if(autoInput&&intervalInput){
      autoInput.checked=false;
      handlers.push([autoInput,'change',changeAuto],[intervalInput,'change',changeAuto]);
    }
    handlers.forEach(([element,event,handler])=>element.addEventListener(event,handler));
    closeRecovery=()=>{
      closed=true;
      stopAuto();
      handlers.forEach(([element,event,handler])=>element.removeEventListener(event,handler));
      updateControls();
    };
    updateControls();
    if(activated)void refresh();
  }
  if (librarySession) {
    void librarySession.refresh().then(state=>observeLibrary(state)).catch(error=>tell('Program library unavailable: ' + error.message));
  } else refresh();
  return {
    close() { closeRecovery(); unsubscribe?.(); },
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
