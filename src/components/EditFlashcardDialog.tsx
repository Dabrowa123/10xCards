import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FlashcardDTO } from "@/types";

interface EditFlashcardDialogProps {
  flashcard: FlashcardDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: number, front: string, back: string) => Promise<void>;
}

export function EditFlashcardDialog({ flashcard, open, onOpenChange, onSave }: EditFlashcardDialogProps) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (flashcard) {
      setFront(flashcard.front);
      setBack(flashcard.back);
      setError("");
    }
  }, [flashcard]);

  const handleSave = async () => {
    setError("");

    if (!front.trim() || !back.trim()) {
      setError("Oba pola muszą być wypełnione");
      return;
    }

    if (!flashcard) return;

    setIsSaving(true);
    try {
      await onSave(flashcard.id, front, back);
      onOpenChange(false);
    } catch {
      setError("Wystąpił błąd podczas zapisywania");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edytuj fiszkę</DialogTitle>
          <DialogDescription>Wprowadź zmiany w fiszce i zapisz</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive" role="alert">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="edit-front">Przód fiszki</Label>
            <Input
              id="edit-front"
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Pytanie"
              disabled={isSaving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-back">Tył fiszki</Label>
            <Input
              id="edit-back"
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Odpowiedź"
              disabled={isSaving}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Anuluj
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Zapisywanie..." : "Zapisz"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
