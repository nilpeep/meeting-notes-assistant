import React, { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import {
  fetchSessions,
  createSession,
  deleteSession,
} from "../api/session/sessionsApi";
import type { Session } from "../api/session/sessionsApi";
import { useNavigate } from "react-router-dom";
import { Modal } from "../components/ui/Modal";

export const SessionsPage: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // form açık mı?
  const [isFormOpen, setIsFormOpen] = useState(false);
  // submit loading
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  // silinecek oturum için modal state
  const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const navigate = useNavigate();

  const loadSessions = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchSessions();
      setSessions(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail || "Oturumlar yüklenirken bir hata oluştu."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) return;

    setError(null);
    setIsSubmitting(true);

    try {
      const newSession = await createSession({
        title: createTitle.trim(),
        description: createDescription.trim() || undefined,
      });

      setSessions((prev) => [newSession, ...prev]);
      setCreateTitle("");
      setCreateDescription("");
      setIsFormOpen(false);
    } catch (err: any) {
      console.error("createSession error:", err);
      setError(
        err?.response?.data?.detail || "Oturum oluşturulurken bir hata oluştu."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDeleteModal = (session: Session) => {
    setSessionToDelete(session);
    setIsDeleting(false);
  };

  const confirmDelete = async () => {
    if (!sessionToDelete) return;
    setIsDeleting(true);
    setError(null);

    try {
      await deleteSession(sessionToDelete.id);
      setSessions((prev) => prev.filter((s) => s.id !== sessionToDelete.id));
      setSessionToDelete(null);
    } catch (err: any) {
      console.error("deleteSession error:", err);
      setError(
        err?.response?.data?.detail || "Oturum silinirken bir hata oluştu."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AppShell sessionsForSidebar={sessions}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Oturumlar</h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
              Tüm toplantı kayıtların, transkriptler ve notlar burada
              listelenecek.
            </p>
          </div>

          <Button
            type="button"
            className="text-xs"
            onClick={() => setIsFormOpen((prev) => !prev)}
          >
            {isFormOpen ? "İptal" : "+ Yeni oturum başlat"}
          </Button>
        </div>

        {isFormOpen && (
          <Card className="space-y-4">
            <form className="space-y-3" onSubmit={handleCreateSession}>
              <Input
                label="Oturum başlığı"
                placeholder="Örn: Haftalık ekip toplantısı"
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
                required
              />

              <Input
                label="Açıklama (opsiyonel)"
                placeholder="Örn: 2025 Q1 roadmap değerlendirmesi"
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
              />

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setIsFormOpen(false);
                    setCreateTitle("");
                    setCreateDescription("");
                  }}
                >
                  Vazgeç
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Oluşturuluyor..." : "Oturumu oluştur"}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}

        {isLoading ? (
          <div className="mt-8 text-xs text-neutral-600 dark:text-neutral-400">
            Oturumlar yükleniyor...
          </div>
        ) : sessions.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border-light p-6 text-xs text-neutral-600 dark:border-border-dark dark:text-neutral-400">
            Henüz kayıtlı bir oturumun yok.{" "}
            <span className="font-medium">“Yeni oturum başlat”</span> butonuna
            tıklayarak ilk toplantını kaydedebilirsin.
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <Card
                key={session.id}
                className="flex flex-col justify-between gap-3"
              >
                <div
                  className="cursor-pointer space-y-1"
                  onClick={() => navigate(`/sessions/${session.id}`)}
                >
                  <h2 className="text-sm font-semibold">{session.title}</h2>
                  {session.description && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                      {session.description}
                    </p>
                  )}
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-500">
                    Oluşturulma: {new Date(session.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="text-[11px] px-3 py-1"
                    onClick={() => navigate(`/sessions/${session.id}`)}
                  >
                    Detaylar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-[11px] px-3 py-1 text-red-500 hover:text-red-600"
                    onClick={() => openDeleteModal(session)}
                  >
                    Sil
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Silme modali */}
        <Modal
          open={!!sessionToDelete}
          onClose={() => setSessionToDelete(null)}
          title="Oturumu sil"
        >
          <p className="text-xs text-neutral-600 dark:text-neutral-300">
            <span className="font-medium">“{sessionToDelete?.title}”</span>{" "}
            oturumunu silmek istediğinden emin misin? Bu işlem geri alınamaz.
          </p>

          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-xs"
              onClick={() => setSessionToDelete(null)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              className="text-xs"
              onClick={() => void confirmDelete()}
              disabled={isDeleting}
            >
              {isDeleting ? "Siliniyor..." : "Evet, sil"}
            </Button>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
};
