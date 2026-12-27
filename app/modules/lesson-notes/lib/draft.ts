export type NoteDraft = {
  length: number;
  tooLong: boolean;
  unsaved: boolean;
  canSave: boolean;
};

export function describeDraft(
  draft: string,
  savedBody: string,
  maxLength: number
): NoteDraft {
  const length = draft.length;
  const tooLong = length > maxLength;
  const unsaved = draft !== savedBody;
  const empty = draft.trim().length === 0;

  return { length, tooLong, unsaved, canSave: unsaved && !empty && !tooLong };
}
