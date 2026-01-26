import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FlashcardProposal } from "@/components/FlashcardProposal";
import { toast } from "sonner";
import type { FlashcardProposalDTO, CreateGenerationResponseDTO } from "@/types";

export function GenerateFlashcards() {
  const [sourceText, setSourceText] = useState("");
  const [proposals, setProposals] = useState<FlashcardProposalDTO[]>([]);
  const [acceptedProposals, setAcceptedProposals] = useState<Set<number>>(new Set());
  const [generationId, setGenerationId] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    setError("");

    if (sourceText.length < 1000 || sourceText.length > 10000) {
      setError("Tekst musi mieć od 1000 do 10000 znaków");
      return;
    }

    setIsGenerating(true);
    setProposals([]);
    setAcceptedProposals(new Set());
    setGenerationId(null);

    try {
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_text: sourceText }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error || "Błąd generowania fiszek");
        setIsGenerating(false);
        return;
      }

      const data: CreateGenerationResponseDTO = await response.json();
      setProposals(data.flashcards_proposals);
      setGenerationId(data.generation_id);
      toast.success(`Wygenerowano ${data.generated_count} fiszek`);
    } catch {
      setError("Wystąpił błąd podczas generowania fiszek");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAccept = (index: number, proposal: FlashcardProposalDTO) => {
    const newAccepted = new Set(acceptedProposals);
    if (newAccepted.has(index)) {
      newAccepted.delete(index);
    } else {
      newAccepted.add(index);
    }
    setAcceptedProposals(newAccepted);
    setProposals((prev) => prev.map((p, i) => (i === index ? proposal : p)));
  };

  const handleReject = (index: number) => {
    setProposals((prev) => prev.filter((_, i) => i !== index));
    setAcceptedProposals((prev) => {
      const newSet = new Set(prev);
      newSet.delete(index);
      return newSet;
    });
  };

  const handleEdit = (index: number, proposal: FlashcardProposalDTO) => {
    setProposals((prev) => prev.map((p, i) => (i === index ? proposal : p)));
  };

  const handleSaveAll = async () => {
    if (proposals.length === 0) {
      toast.error("Brak fiszek do zapisania");
      return;
    }

    setIsSaving(true);

    try {
      const flashcardsToSave = proposals.map((p) => ({
        front: p.front,
        back: p.back,
        source: p.source,
        generation_id: generationId,
      }));

      const response = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flashcards: flashcardsToSave }),
      });

      if (!response.ok) {
        const data = await response.json();
        toast.error(data.error || "Błąd zapisywania fiszek");
        setIsSaving(false);
        return;
      }

      toast.success(`Zapisano ${proposals.length} fiszek`);
      setProposals([]);
      setAcceptedProposals(new Set());
      setSourceText("");
      setGenerationId(null);
    } catch {
      toast.error("Wystąpił błąd podczas zapisywania fiszek");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAccepted = async () => {
    if (acceptedProposals.size === 0) {
      toast.error("Brak zaakceptowanych fiszek do zapisania");
      return;
    }

    setIsSaving(true);

    try {
      const flashcardsToSave = proposals
        .filter((_, index) => acceptedProposals.has(index))
        .map((p) => ({
          front: p.front,
          back: p.back,
          source: p.source,
          generation_id: generationId,
        }));

      const response = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flashcards: flashcardsToSave }),
      });

      if (!response.ok) {
        const data = await response.json();
        toast.error(data.error || "Błąd zapisywania fiszek");
        setIsSaving(false);
        return;
      }

      toast.success(`Zapisano ${acceptedProposals.size} fiszek`);
      setProposals([]);
      setAcceptedProposals(new Set());
      setSourceText("");
      setGenerationId(null);
    } catch {
      toast.error("Wystąpił błąd podczas zapisywania fiszek");
    } finally {
      setIsSaving(false);
    }
  };

  const charCount = sourceText.length;
  const isValidLength = charCount >= 1000 && charCount <= 10000;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Generuj fiszki z AI</CardTitle>
          <CardDescription>
            Wklej tekst (1000-10000 znaków), a AI wygeneruje dla Ciebie propozycje fiszek
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/15 p-3 text-sm text-destructive" role="alert">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="sourceText">Tekst źródłowy</Label>
            <Textarea
              id="sourceText"
              placeholder="Wklej tutaj tekst, z którego chcesz wygenerować fiszki..."
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              disabled={isGenerating}
              rows={10}
              className="resize-none"
            />
            <p className={`text-sm ${isValidLength ? "text-muted-foreground" : "text-destructive"}`}>
              {charCount} / 10000 znaków (minimum 1000)
            </p>
          </div>
          <Button onClick={handleGenerate} disabled={isGenerating || !isValidLength} className="w-full">
            {isGenerating ? "Generowanie..." : "Generuj fiszki"}
          </Button>
        </CardContent>
      </Card>

      {isGenerating && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Generowanie fiszek...</h2>
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="pt-6 space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 flex-1" />
                  <Skeleton className="h-9 w-9" />
                  <Skeleton className="h-9 w-9" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {proposals.length > 0 && !isGenerating && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">
              Propozycje fiszek ({proposals.length})
              {acceptedProposals.size > 0 && ` - Zaakceptowano: ${acceptedProposals.size}`}
            </h2>
            <div className="flex gap-2">
              <Button onClick={handleSaveAccepted} disabled={isSaving || acceptedProposals.size === 0}>
                {isSaving ? "Zapisywanie..." : "Zapisz zaakceptowane"}
              </Button>
              <Button onClick={handleSaveAll} disabled={isSaving} variant="outline">
                {isSaving ? "Zapisywanie..." : "Zapisz wszystkie"}
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {proposals.map((proposal, index) => (
              <FlashcardProposal
                key={index}
                proposal={proposal}
                onAccept={(p) => handleAccept(index, p)}
                onReject={() => handleReject(index)}
                onEdit={(p) => handleEdit(index, p)}
                isAccepted={acceptedProposals.has(index)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
