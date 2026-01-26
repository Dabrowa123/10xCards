import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

interface UserData {
  email: string;
  created_at: string;
}

interface UserStats {
  total_flashcards: number;
  total_generations: number;
}

export function UserProfile() {
  const [userData, setUserData] = useState<UserData | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
    fetchUserStats();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await fetch("/api/auth/user");
      if (!response.ok) {
        toast.error("Błąd pobierania danych użytkownika");
        return;
      }
      const data = await response.json();
      setUserData(data);
    } catch {
      toast.error("Wystąpił błąd podczas pobierania danych");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserStats = async () => {
    try {
      const [flashcardsRes, generationsRes] = await Promise.all([
        fetch("/api/flashcards?page=1&limit=1"),
        fetch("/api/generations?page=1&limit=1"),
      ]);

      if (flashcardsRes.ok && generationsRes.ok) {
        const flashcardsData = await flashcardsRes.json();
        const generationsData = await generationsRes.json();
        setStats({
          total_flashcards: flashcardsData.pagination.total,
          total_generations: generationsData.pagination.total,
        });
      }
    } catch {
      setStats({ total_flashcards: 0, total_generations: 0 });
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    } catch {
      window.location.href = "/login";
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold">Profil użytkownika</h1>
        <p className="text-muted-foreground">Ładowanie...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-3xl font-bold">Profil użytkownika</h1>

      <Card>
        <CardHeader>
          <CardTitle>Informacje o koncie</CardTitle>
          <CardDescription>Twoje dane użytkownika</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Email</p>
            <p className="text-base">{userData?.email}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Data utworzenia konta</p>
            <p className="text-base">
              {userData?.created_at ? new Date(userData.created_at).toLocaleDateString("pl-PL") : "-"}
            </p>
          </div>
        </CardContent>
      </Card>

      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Statystyki</CardTitle>
            <CardDescription>Twoja aktywność w aplikacji</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Fiszki</p>
                <p className="text-3xl font-bold">{stats.total_flashcards}</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">Generacje</p>
                <p className="text-3xl font-bold">{stats.total_generations}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Zarządzanie kontem</CardTitle>
          <CardDescription>Akcje związane z Twoim kontem</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleLogout} variant="destructive">
            Wyloguj się
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
