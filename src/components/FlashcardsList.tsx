import { useState, useEffect } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EditFlashcardDialog } from "@/components/EditFlashcardDialog";
import { toast } from "sonner";
import type { FlashcardDTO, FlashcardListResponseDTO } from "@/types";

export function FlashcardsList() {
  const [flashcards, setFlashcards] = useState<FlashcardDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingFlashcard, setEditingFlashcard] = useState<FlashcardDTO | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchFlashcards = async (pageNum: number) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/flashcards?page=${pageNum}&limit=20`);
      if (!response.ok) {
        toast.error("Błąd pobierania fiszek");
        return;
      }

      const data: FlashcardListResponseDTO = await response.json();
      setFlashcards(data.data);
      setTotalPages(Math.ceil(data.pagination.total / data.pagination.limit));
    } catch {
      toast.error("Wystąpił błąd podczas pobierania fiszek");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFlashcards(page);
  }, [page]);

  const handleEdit = (flashcard: FlashcardDTO) => {
    setEditingFlashcard(flashcard);
    setIsDialogOpen(true);
  };

  const handleSaveEdit = async (id: number, front: string, back: string) => {
    try {
      const response = await fetch(`/api/flashcards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ front, back }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Błąd aktualizacji fiszki");
      }

      setFlashcards((prev) => prev.map((f) => (f.id === id ? { ...f, front, back } : f)));
      toast.success("Fiszka zaktualizowana");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Wystąpił błąd podczas aktualizacji";
      toast.error(message);
      throw err;
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Czy na pewno chcesz usunąć tę fiszkę?")) {
      return;
    }

    try {
      const response = await fetch(`/api/flashcards/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        toast.error(data.error || "Błąd usuwania fiszki");
        return;
      }

      setFlashcards((prev) => prev.filter((f) => f.id !== id));
      toast.success("Fiszka usunięta");
    } catch {
      toast.error("Wystąpił błąd podczas usuwania fiszki");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Moje fiszki</h1>
        <p className="text-muted-foreground">Ładowanie...</p>
      </div>
    );
  }

  if (flashcards.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Moje fiszki</h1>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              Nie masz jeszcze żadnych fiszek.{" "}
              <a href="/generate" className="text-primary hover:underline">
                Wygeneruj pierwsze fiszki
              </a>
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Moje fiszki</h1>
        <p className="text-muted-foreground">Łącznie: {flashcards.length} fiszek</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {flashcards.map((flashcard) => (
          <Card key={flashcard.id}>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Przód</p>
                  <p className="text-base">{flashcard.front}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Tył</p>
                  <p className="text-base">{flashcard.back}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => handleEdit(flashcard)} variant="outline" size="sm" className="flex-1">
                    <Pencil className="mr-2 h-4 w-4" />
                    Edytuj
                  </Button>
                  <Button onClick={() => handleDelete(flashcard.id)} variant="destructive" size="sm">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} variant="outline">
            Poprzednia
          </Button>
          <span className="flex items-center px-4">
            Strona {page} z {totalPages}
          </span>
          <Button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            variant="outline"
          >
            Następna
          </Button>
        </div>
      )}

      <EditFlashcardDialog
        flashcard={editingFlashcard}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSave={handleSaveEdit}
      />
    </div>
  );
}
