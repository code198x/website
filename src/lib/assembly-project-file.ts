export interface Draft {
  version: 1;
  revision: string;
  source: string;
  files: Record<string, string>;
}

export function parseAssemblyDraft(raw: string): Draft | null {
  try {
    const value = JSON.parse(raw);
    if (value?.version !== 1 || typeof value.revision !== 'string' ||
        typeof value.source !== 'string' || !value.files || Array.isArray(value.files) ||
        typeof value.files !== 'object' ||
        !Object.values(value.files).every(file => typeof file === 'string')) return null;
    return value;
  } catch { return null; }
}

export const MAX_PROJECT_BYTES = 1024 * 1024;

export type ProjectIdentity = {
  sample: string;
  system: string;
  dialect: string;
  tools: { assembler: string; emulator: string };
};

export function writeAssemblyProject(identity: ProjectIdentity, draft: Draft): string {
  return JSON.stringify({ format: 'code198x-assembly-project', version: 1, ...identity, draft }, null, 2);
}

export function readAssemblyProject(
  raw: string, identity: ProjectIdentity, starter: Pick<Draft, 'revision' | 'files'>,
): Draft {
  let file;
  try {
    file = JSON.parse(raw);
  } catch {
    throw Error('This project file is not valid JSON.');
  }
  if (file?.format !== 'code198x-assembly-project' || file.version !== 1) {
    throw Error('This version of the editable project format is unsupported.');
  }
  if (file.sample !== identity.sample || file.system !== identity.system || file.dialect !== identity.dialect) {
    throw Error('This project belongs to a different starting program or machine.');
  }
  if (file.tools?.assembler !== identity.tools.assembler || file.tools?.emulator !== identity.tools.emulator) {
    throw Error('This project uses a different assembler or emulator version.');
  }
  const draft = parseAssemblyDraft(JSON.stringify(file.draft ?? null));
  if (!draft || Object.keys(draft.files).length !== Object.keys(starter.files).length ||
      Object.keys(starter.files).some(name => !Object.hasOwn(draft.files, name))) {
    throw Error('The project needs the main source and all its companion files.');
  }
  if (draft.revision !== starter.revision) {
    throw Error('This project was saved with a different revision of the starting program.');
  }
  return draft;
}
