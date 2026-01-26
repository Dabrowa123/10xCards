import { useState } from "react";
import { Check, X, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FlashcardProposalDTO } from "@/types";

interface FlashcardProposalProps {
  proposal: FlashcardProposalDTO;
  onAccept: (proposal: FlashcardProposalDTO) => void;
  onReject: () => void;
  onEdit: (proposal: FlashcardProposalDTO) => void;
  isAccepted: boolean;
}

export function FlashcardProposal({ proposal, onAccept, onReject, onEdit, isAccepted }: FlashcardProposalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [front, setFront] = useState(proposal.front);
  const [back, setBack] = useState(proposal.back);

  const handleSaveEdit = () => {
    onEdit({ ...proposal, front, back });
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setFront(proposal.front);
    setBack(proposal.back);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <Card className="border-2 border-primary">
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`front-${proposal.front}`}>Przód fiszki</Label>
            <Input
              id={`front-${proposal.front}`}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder="Pytanie"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`back-${proposal.front}`}>Tył fiszki</Label>
            <Input
              id={`back-${proposal.front}`}
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder="Odpowiedź"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSaveEdit} size="sm" className="flex-1">
              Zapisz
            </Button>
            <Button onClick={handleCancelEdit} variant="outline" size="sm" className="flex-1">
              Anuluj
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={isAccepted ? "border-2 border-green-500" : ""}>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">Przód</p>
            <p className="text-base">{proposal.front}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">Tył</p>
            <p className="text-base">{proposal.back}</p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => onAccept(proposal)}
              variant={isAccepted ? "default" : "outline"}
              size="sm"
              className="flex-1"
            >
              <Check className="mr-2 h-4 w-4" />
              {isAccepted ? "Zaakceptowano" : "Akceptuj"}
            </Button>
            <Button onClick={() => setIsEditing(true)} variant="outline" size="sm">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button onClick={onReject} variant="destructive" size="sm">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
