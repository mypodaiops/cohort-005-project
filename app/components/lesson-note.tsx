import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  MAX_NOTE_LENGTH,
  noteDraft,
  type NoteDraft,
} from "~/modules/lesson-notes";

/**
 * Laid out like the Questions & Discussion card further down the lesson, so
 * the two read as one family: same header, same editor, same footer.
 */
export function LessonNote({
  note,
}: {
  note: { body: string; updatedAt: string } | null;
}) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const savedBody = note?.body ?? "";
  const [body, setBody] = useState(savedBody);
  const draft = noteDraft(body, savedBody);
  const isSaving = fetcher.state !== "idle";
  const error = isSaving ? undefined : fetcher.data?.error;

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <NoteHeader />

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={4}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Jot down what you want to remember from this lesson..."
            aria-label="Your notes"
            className="resize-y"
          />

          <NoteFooter
            draft={draft}
            isSaving={isSaving}
            error={error}
            savedAt={note?.updatedAt}
          />

          <p className="text-xs text-muted-foreground">
            Only you can see your notes.
          </p>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader() {
  return (
    <div className="mb-4 flex items-center gap-2">
      <NotebookPen className="size-5 text-primary" />
      <h2 className="text-xl font-semibold">Your notes</h2>
      <span className="ml-auto flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
        <Lock className="size-3" />
        Private
      </span>
    </div>
  );
}

function NoteFooter({
  draft,
  isSaving,
  error,
  savedAt,
}: {
  draft: NoteDraft;
  isSaving: boolean;
  error: string | undefined;
  savedAt: string | undefined;
}) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" size="sm" disabled={isSaving || !draft.canSave}>
        {isSaving ? "Saving..." : "Save note"}
      </Button>

      {error ? (
        <span className="text-sm text-destructive">{error}</span>
      ) : (
        <span
          suppressHydrationWarning
          className="text-xs text-muted-foreground"
        >
          {saveStatus(draft, savedAt)}
        </span>
      )}

      <span
        className={cn(
          "ml-auto text-xs",
          draft.tooLong ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {draft.length} / {MAX_NOTE_LENGTH}
      </span>
    </div>
  );
}

function saveStatus(draft: NoteDraft, savedAt: string | undefined) {
  if (draft.unsaved) {
    return draft.length === 0
      ? "Write something before saving your note"
      : "Unsaved changes";
  }
  return savedAt ? `Saved ${formatRelativeTime(savedAt)}` : null;
}
