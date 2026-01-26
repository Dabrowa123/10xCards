import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import type { FlashcardDTO } from "@/types";

export function StudySession() {
  const [flashcards, setFlashcards] = useState<FlashcardDTO[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionComplete, setSessionComplete] = useState(false);

  useEffect(() => {
    fetchFlashcards();
  }, []);

  const fetchFlashcards = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/flashcards?page=1&limit=100");
      if (!response.ok) {
        toast.error("Błąd pobierania fiszek");
        return;
      }

      const data = await response.json();
      if (data.data.length === 0) {
        setFlashcards([]);
        setIsLoading(false);
        return;
      }

      const shuffled = [...data.data].sort(() => Math.random() - 0.5);
      setFlashcards(shuffled);
    } catch {
      toast.error("Wystąpił błąd podczas pobierania fiszek");
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowAnswer = () => {
    setShowAnswer(true);
  };

  const handleRating = (difficulty: "easy" | "medium" | "hard") => {
    toast.success(
      difficulty === "easy" ? "Świetnie!" : difficulty === "medium" ? "Dobrze!" : "Nie martw się, będzie lepiej!"
    );

    if (currentIndex < flashcards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
    } else {
      setSessionComplete(true);
    }
  };

  const handleRestart = () => {
    const shuffled = [...flashcards].sort(() => Math.random() - 0.5);
    setFlashcards(shuffled);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSessionComplete(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-lg text-muted-foreground">Ładowanie sesji...</p>
      </div>
    );
  }

  if (flashcards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <h2 className="text-2xl font-bold">Brak fiszek do nauki</h2>
        <p className="text-muted-foreground text-center">Nie masz jeszcze żadnych fiszek do nauki.</p>
        <Button asChild>
          <a href="/generate">Wygeneruj fiszki</a>
        </Button>
      </div>
    );
  }

  if (sessionComplete) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <div className="text-center space-y-4">
          <h2 className="text-3xl font-bold">Gratulacje!</h2>
          <p className="text-xl text-muted-foreground">Ukończyłeś sesję nauki {flashcards.length} fiszek</p>
        </div>
        <div className="flex gap-4">
          <Button onClick={handleRestart} size="lg">
            Rozpocznij ponownie
          </Button>
          <Button asChild variant="outline" size="lg">
            <a href="/flashcards">Moje fiszki</a>
          </Button>
        </div>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];
  const progress = ((currentIndex + 1) / flashcards.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Fiszka {currentIndex + 1} z {flashcards.length}
          </span>
          <span>{Math.round(progress)}% ukończono</span>
        </div>
        <div className="w-full bg-secondary rounded-full h-2">
          <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <Card className="min-h-[400px] flex flex-col">
        <CardContent className="flex-1 flex flex-col items-center justify-center p-8 space-y-8">
          <div className="text-center space-y-4 flex-1 flex flex-col justify-center">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {showAnswer ? "Odpowiedź" : "Pytanie"}
            </p>
            <p className="text-2xl md:text-3xl font-medium leading-relaxed">
              {showAnswer ? currentCard.back : currentCard.front}
            </p>
          </div>

          {!showAnswer ? (
            <Button onClick={handleShowAnswer} size="lg" className="w-full max-w-md">
              Pokaż odpowiedź
            </Button>
          ) : (
            <div className="w-full space-y-4">
              <p className="text-center text-sm text-muted-foreground">Jak dobrze znasz tę fiszkę?</p>
              <div className="grid grid-cols-3 gap-3">
                <Button
                  onClick={() => handleRating("hard")}
                  variant="outline"
                  size="lg"
                  className="flex flex-col h-auto py-4 hover:bg-destructive/10 hover:text-destructive hover:border-destructive"
                >
                  <span className="text-2xl mb-1">😓</span>
                  <span className="text-sm font-medium">Trudna</span>
                </Button>
                <Button
                  onClick={() => handleRating("medium")}
                  variant="outline"
                  size="lg"
                  className="flex flex-col h-auto py-4 hover:bg-yellow-500/10 hover:text-yellow-600 hover:border-yellow-500"
                >
                  <span className="text-2xl mb-1">🤔</span>
                  <span className="text-sm font-medium">Średnia</span>
                </Button>
                <Button
                  onClick={() => handleRating("easy")}
                  variant="outline"
                  size="lg"
                  className="flex flex-col h-auto py-4 hover:bg-green-500/10 hover:text-green-600 hover:border-green-500"
                >
                  <span className="text-2xl mb-1">😊</span>
                  <span className="text-sm font-medium">Łatwa</span>
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <Button asChild variant="ghost">
          <a href="/flashcards">Zakończ sesję</a>
        </Button>
      </div>
    </div>
  );
}
