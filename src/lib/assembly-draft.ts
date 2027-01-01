/**
 * Local recovery for the source and every editable companion, as one draft.
 *
 * It works in two ways. A lesson's editor asks before it touches anything:
 * a saved draft locks the editor until the reader restores, downloads or
 * discards it. A course stage is quiet: the reader's edits are simply there
 * when they come back, and the stage's own "Start again" puts the starting
 * program back. A quiet draft that no longer fits its stage, because the
 * starting program or its files have changed, is dropped with a one-line
 * note and the stage opens fresh.
 */
import {
  MAX_PROJECT_BYTES, parseAssemblyDraft, readAssemblyProject, writeAssemblyProject,
  type Draft, type ProjectIdentity,
} from './assembly-project-file';

const unsavedChecks = new Set<() => boolean>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', event => {
    if (![...unsavedChecks].some(check => check())) return;
    event.preventDefault();
    event.returnValue = '';
  });
  document.addEventListener('astro:before-preparation', event => {
    if ([...unsavedChecks].some(check => check())) {
      // Astro falls back to full navigation when preparation is prevented.
      // That invokes the native beforeunload guard; preventing this event
      // alone does not cancel navigation.
      event.preventDefault();
    }
  });
}

export function installAssemblyDraft(
  root: HTMLElement,
  download: (content: string, name: string) => void,
): () => void {
  const source = root.querySelector<HTMLTextAreaElement>('.sandbox-source')!;
  const companions = [...root.querySelectorAll<HTMLTextAreaElement>('.sandbox-companion')];
  const editors = [source, ...companions];
  const revision = root.dataset.draftRevision!;
  // The stable editor key finds an older starter's draft; its revision is
  // checked separately so a changed lesson cannot silently apply old code.
  const key = `code198x:assembly-draft:v1:${location.pathname.replace(/\/$/, '')}:${root.dataset.draftId}`;
  const current = (): Draft => ({
    version: 1, revision, source: source.value,
    files: Object.fromEntries(companions.map(editor => [editor.dataset.filename!, editor.value])),
  });
  const original = JSON.stringify({
    version: 1, revision, source: source.defaultValue,
    files: Object.fromEntries(companions.map(editor => [editor.dataset.filename!, editor.defaultValue])),
  });
  const status = root.querySelector<HTMLElement>('.sandbox-draft-status')!;
  const choices = root.querySelector<HTMLElement>('.sandbox-draft-choices')!;
  const restore = root.querySelector<HTMLButtonElement>('.sandbox-draft-restore')!;
  const discard = root.querySelector<HTMLButtonElement>('.sandbox-draft-discard')!;
  const exportDraft = root.querySelector<HTMLButtonElement>('.sandbox-draft-download')!;
  const run = root.querySelector<HTMLButtonElement>('.sandbox-run')!;
  const revert = root.querySelector<HTMLButtonElement>('.sandbox-revert')!;
  const quiet = 'stage' in root.dataset;
  const row = root.querySelector<HTMLElement>('.sandbox-draft')!;
  // A quiet row shows only when it has something the reader must know.
  const note = (text: string) => { status.textContent = text; row.dataset.note = ''; };
  let pending: string | null = null;
  let stored = true;
  let lastStored: string | null = null;
  const dirty = () => JSON.stringify(current()) !== original;
  const needsGuard = () => dirty() && !stored;
  unsavedChecks.add(needsGuard);

  function lock(locked: boolean) {
    editors.forEach(editor => { editor.readOnly = locked; });
    // A game's Play button runs the published game while a draft waits.
    run.disabled = locked && !('play' in root.dataset);
    revert.disabled = locked;
    choices.hidden = !locked;
  }

  function persist() {
    if (pending !== null) return;
    const value = JSON.stringify(current());
    try {
      // Another tab must not be overwritten without the reader noticing.
      const existing = localStorage.getItem(key);
      if (existing !== lastStored) throw Error('Draft changed in another tab');
      if (dirty()) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
      lastStored = dirty() ? value : null;
      stored = true;
      if (quiet) return;
      status.textContent = dirty()
        ? 'Draft saved in this browser. Download source for a copy you can keep.'
        : 'Edits are saved in this browser. Keep a downloaded copy of work you want to keep.';
    } catch {
      stored = false;
      if (quiet) note('These edits could not be saved in this browser. They will be lost when you leave the page.');
      else status.textContent = 'These edits could not be saved. Download your source and companion files before leaving.';
    }
  }

  lock(false);
  try {
    pending = localStorage.getItem(key);
    lastStored = pending;
    if (pending !== null) {
      const draft = parseAssemblyDraft(pending);
      const sameFiles = draft && JSON.stringify(Object.keys(draft.files).sort()) ===
        JSON.stringify(Object.keys(current().files).sort());
      if (quiet) {
        if (draft && sameFiles && draft.revision === revision) {
          source.value = draft.source;
          companions.forEach(editor => { editor.value = draft.files[editor.dataset.filename!]; });
          editors.forEach(editor => editor.dispatchEvent(new Event('input', { bubbles: true })));
        } else {
          localStorage.removeItem(key);
          lastStored = null;
          note('This stage’s starting program has changed since your last visit, so it opens fresh.');
        }
        pending = null;
      } else {
      restore.disabled = !draft || !sameFiles;
      status.textContent = !draft
        ? 'This saved draft could not be read. Download it before discarding it.'
        : !sameFiles
          ? 'The lesson’s companion files have changed. Download your saved draft before discarding it and using the new starter.'
          : draft.revision !== revision
            ? 'The starting source has changed since your draft. Restore your edits, download them, or discard them to use the new starter.'
            : 'A saved draft is available. Restore your edits, download them, or discard them to use the starting source.';
      lock(true);
      }
    }
  } catch {
    stored = false;
    if (quiet) note('This browser cannot save your edits. They will be lost when you leave the page.');
    else status.textContent = 'This browser cannot save drafts. Download your source and companion files before leaving.';
  }

  function applyDraft(draft: Draft) {
    source.value = draft.source;
    companions.forEach(editor => { editor.value = draft.files[editor.dataset.filename!]; });
    pending = null;
    lock(false);
    editors.forEach(editor => editor.dispatchEvent(new Event('input', { bubbles: true })));
  }

  function restoreDraft() {
    const draft = pending === null ? null : parseAssemblyDraft(pending);
    if (draft && !restore.disabled) applyDraft(draft);
  }

  function discardDraft() {
    // This explicit choice is the only operation allowed to replace an
    // unreadable or older draft. Removing it may fail in a restricted browser.
    pending = null;
    try { localStorage.removeItem(key); lastStored = null; }
    catch { stored = false; }
    lock(false);
    persist();
  }

  function downloadDraft() {
    download(pending ?? JSON.stringify(current(), null, 2), 'assembly-draft.json');
  }

  const project = root.querySelector<HTMLElement>('.sandbox-project');
  const stopProject = project ? installProjectControls(project, {
    identity: {
      sample: root.dataset.draftId!,
      system: root.dataset.system!,
      dialect: root.dataset.dialect!,
      tools: JSON.parse(root.dataset.projectTools!),
    },
    current,
    draftWaiting: () => pending !== null,
    applyDraft,
    download,
  }) : undefined;
  editors.forEach(editor => editor.addEventListener('input', persist));
  restore.addEventListener('click', restoreDraft);
  discard.addEventListener('click', discardDraft);
  exportDraft.addEventListener('click', downloadDraft);
  if (pending === null && dirty()) persist();
  return () => {
    stopProject?.();
    unsavedChecks.delete(needsGuard);
    editors.forEach(editor => editor.removeEventListener('input', persist));
    restore.removeEventListener('click', restoreDraft);
    discard.removeEventListener('click', discardDraft);
    exportDraft.removeEventListener('click', downloadDraft);
  };
}

function installProjectControls(panel: HTMLElement, options: {
  identity: ProjectIdentity;
  current: () => Draft;
  draftWaiting: () => boolean;
  applyDraft: (draft: Draft) => void;
  download: (content: string, name: string) => void;
}) {
  const picker = panel.querySelector<HTMLInputElement>('.sandbox-project-file')!;
  const open = panel.querySelector<HTMLButtonElement>('.sandbox-project-open')!;
  const save = panel.querySelector<HTMLButtonElement>('.sandbox-project-export')!;
  const status = panel.querySelector<HTMLElement>('.sandbox-project-status')!;
  const waitingMessage = 'Restore or discard the saved draft before opening or exporting an editable project.';
  let chosen: Draft | null = null;

  function report(error: unknown) {
    status.textContent = error instanceof Error ? error.message : String(error);
  }

  async function select() {
    const file = picker.files?.[0];
    chosen = null;
    open.disabled = true;
    if (!file) {
      status.textContent = 'Choose a project file to open.';
      return;
    }
    try {
      if (file.size > MAX_PROJECT_BYTES) throw Error('Choose a project file no larger than 1 MiB.');
      const raw = await file.text();
      if (picker.files?.[0] !== file || !panel.isConnected) return;
      chosen = readAssemblyProject(raw, options.identity, options.current());
      open.disabled = false;
      status.textContent = `Ready to open ${file.name}. Opening replaces the source and companion files in this editor.`;
    } catch (error) {
      if (picker.files?.[0] === file) report(error);
    }
  }

  function openProject() {
    if (!chosen) return;
    if (options.draftWaiting()) {
      status.textContent = waitingMessage;
      return;
    }
    options.applyDraft(chosen);
    chosen = null;
    picker.value = '';
    open.disabled = true;
    status.textContent = 'Editable project opened. Assemble and run to try it.';
  }

  function exportProject() {
    if (options.draftWaiting()) {
      status.textContent = waitingMessage;
      return;
    }
    const draft = options.current();
    try {
      const file = writeAssemblyProject(options.identity, draft);
      if (new Blob([file]).size > MAX_PROJECT_BYTES) throw Error('This project exceeds 1 MiB. Download the individual source and companion files to keep a copy.');
      options.download(file, 'meteor-storm.code198x.json');
      status.textContent = 'Editable project downloaded with its source and companion files.';
    } catch (error) {
      report(error);
    }
  }

  picker.addEventListener('change', select);
  open.addEventListener('click', openProject);
  save.addEventListener('click', exportProject);
  return () => {
    picker.removeEventListener('change', select);
    open.removeEventListener('click', openProject);
    save.removeEventListener('click', exportProject);
  };
}
