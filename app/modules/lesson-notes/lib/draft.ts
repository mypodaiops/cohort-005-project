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
  // The server trims before it stores and before it checks the length, so the
  // draft is judged as it will be stored.
  const stored = draft.trim();
  const length = stored.length;
  const tooLong = length > maxLength;
  const unsaved = stored !== savedBody;
  const empty = length === 0;

  return { length, tooLong, unsaved, canSave: unsaved && !empty && !tooLong };
}
