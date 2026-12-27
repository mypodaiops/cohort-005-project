import { MAX_NOTE_LENGTH } from "~/lib/notes";
import { describeDraft, type NoteDraft } from "./lib/draft";

export type { NoteDraft };

/**
 * What the note editor shows for the text the Student has typed, against the
 * note last saved for the lesson (`""` when there is none).
 */
export function noteDraft(draft: string, savedBody: string): NoteDraft {
  return describeDraft(draft, savedBody, MAX_NOTE_LENGTH);
}

export { MAX_NOTE_LENGTH };
