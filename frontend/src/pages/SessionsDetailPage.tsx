import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
  getSession,
  updateSession,
  uploadSessionAudio,
  fetchSessionAudioBlob,
  downloadSessionAudio,
} from "../api/session/sessionsApi";

import {
  fetchTranscriptsBySession,
  createTranscript,
  deleteTranscript,
  downloadTranscript,
  generateTranscriptFromAudio,
} from "../api/session/transcriptsApi";
import type { Transcript } from "../api/session/transcriptsApi";

import {
  fetchNotesBySession,
  createNote,
  updateNote,
  deleteNote,
} from "../api/session/notesApi";
import type { Note } from "../api/session/notesApi";

import { translateText } from "../api/translation"; // 🔁 canlı çeviri için

import type { Session } from "../api/session/sessionsApi";

import { AppShell } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Textarea } from "../components/ui/Textarea";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";

import { useLiveTranscript } from "../realtime/useLiveTranscript";

export const SessionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sessionId = Number(id);

  // 🔊 WebSocket canlı transkript hook'u
  const {
    text: liveText,
    isConnected: isLiveConnected,
    isStarting: isLiveStarting,
    error: liveError,
    start: startLive,
    stop: stopLive,
    clear: clearLive,
  } = useLiveTranscript(sessionId);

  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // short summary
  const [summaryDraft, setSummaryDraft] = useState("");
  const [isSavingSummary, setIsSavingSummary] = useState(false);

  // transcripts
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [isLoadingTranscripts, setIsLoadingTranscripts] = useState(true);
  const [isCreatingTranscript, setIsCreatingTranscript] = useState(false);
  const [newTranscriptTitle, setNewTranscriptTitle] = useState("");
  const [newTranscriptContent, setNewTranscriptContent] = useState("");
  const [newTranscriptOriginalLang, setNewTranscriptOriginalLang] =
    useState("tr");
  const [newTranscriptTargetLang, setNewTranscriptTargetLang] = useState("en");

  // audio'dan otomatik transkript
  const [autoTitle, setAutoTitle] = useState("");
  const [autoOriginalLang, setAutoOriginalLang] = useState("tr");
  const [autoTargetLang, setAutoTargetLang] = useState("en");
  const [autoDiarization, setAutoDiarization] = useState(true);
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoError, setAutoError] = useState<string | null>(null);

  // notes
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(true);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingNoteTitle, setEditingNoteTitle] = useState("");
  const [editingNoteContent, setEditingNoteContent] = useState("");

  // audio upload
  const [audioUploading, setAudioUploading] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioLoading, setAudioLoading] = useState(false);

  // 🔁 canlı transkript çevirisi için state'ler
  const [liveTargetLang, setLiveTargetLang] = useState("en");
  const [translatedLiveText, setTranslatedLiveText] = useState("");
  const [isTranslatingLive, setIsTranslatingLive] = useState(false);
  const [translateLiveError, setTranslateLiveError] = useState<string | null>(
    null
  );
  const [liveAutoTranslate, setLiveAutoTranslate] = useState(true);

  // --------------------------
  // Oturum + transkript + notları yükle
  // --------------------------
  useEffect(() => {
    const loadAll = async () => {
      if (!sessionId) return;
      setIsLoading(true);
      setError(null);

      try {
        const [sess, transcriptsData, notesData] = await Promise.all([
          getSession(sessionId),
          fetchTranscriptsBySession(sessionId),
          fetchNotesBySession(sessionId),
        ]);

        setSession(sess);
        setSummaryDraft(sess.short_summary || "");
        setTranscripts(transcriptsData);
        setNotes(notesData);
      } catch (err: any) {
        console.error("loadAll error:", err);
        setError(
          err?.response?.data?.detail ||
            "Oturum detayları yüklenirken bir hata oluştu."
        );
      } finally {
        setIsLoading(false);
        setIsLoadingTranscripts(false);
        setIsLoadingNotes(false);
      }
    };

    void loadAll();
  }, [sessionId]);

  // --------------------------
  // Ses dosyasını blob olarak çek
  // --------------------------
  useEffect(() => {
    const loadAudio = async () => {
      if (!session || !session.audio_file_path) {
        setAudioUrl(null);
        return;
      }

      setAudioLoading(true);
      setAudioError(null);

      try {
        const blob = await fetchSessionAudioBlob(session.id);
        const url = window.URL.createObjectURL(blob);
        setAudioUrl(url);
      } catch (err: any) {
        console.error("fetchSessionAudioBlob error:", err);
        setAudioError(
          err?.response?.data?.detail ||
            "Ses dosyası yüklenirken bir hata oluştu."
        );
      } finally {
        setAudioLoading(false);
      }
    };

    void loadAudio();

    return () => {
      if (audioUrl) {
        window.URL.revokeObjectURL(audioUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id, session?.audio_file_path]);

  // --------------------------
  // Canlı transkript otomatik çeviri
  // --------------------------
  useEffect(() => {
    if (!liveAutoTranslate) return;

    if (!liveText.trim()) {
      setTranslatedLiveText("");
      setTranslateLiveError(null);
      return;
    }

    let cancelled = false;

    const timeoutId = window.setTimeout(async () => {
      setIsTranslatingLive(true);
      setTranslateLiveError(null);
      try {
        const result = await translateText({
          text: liveText,
          targetLanguage: liveTargetLang,
        });

        if (!cancelled) {
          setTranslatedLiveText(result);
        }
      } catch (err: any) {
        console.error("live auto-translate error:", err);
        if (!cancelled) {
          setTranslateLiveError(
            err?.response?.data?.detail ||
              "Canlı çeviri sırasında bir hata oluştu."
          );
        }
      } finally {
        if (!cancelled) {
          setIsTranslatingLive(false);
        }
      }
    }, 800);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [liveText, liveTargetLang, liveAutoTranslate]);

  // canlı + çeviri metinlerini birlikte temizle
  const handleClearLiveAll = () => {
    clearLive();
    setTranslatedLiveText("");
    setTranslateLiveError(null);
  };

  // --------------------------
  // Özet kaydet
  // --------------------------
  const handleSaveSummary = async () => {
    if (!session) return;
    setIsSavingSummary(true);
    setError(null);

    try {
      const updated = await updateSession(session.id, {
        short_summary: summaryDraft || null,
      });
      setSession(updated);
    } catch (err: any) {
      console.error("updateSession error:", err);
      setError(
        err?.response?.data?.detail || "Özet kaydedilirken bir hata oluştu."
      );
    } finally {
      setIsSavingSummary(false);
    }
  };

  // --------------------------
  // Manuel transkript oluştur
  // --------------------------
  const handleCreateTranscript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !sessionId ||
      !newTranscriptTitle.trim() ||
      !newTranscriptContent.trim()
    ) {
      return;
    }
    setError(null);
    setIsCreatingTranscript(true);

    try {
      const created = await createTranscript(sessionId, {
        title: newTranscriptTitle.trim(),
        content: newTranscriptContent.trim(),
        original_language: newTranscriptOriginalLang || null,
        target_language: newTranscriptTargetLang || null,
      });
      setTranscripts((prev) => [created, ...prev]);
      setNewTranscriptTitle("");
      setNewTranscriptContent("");
    } catch (err: any) {
      console.error("createTranscript error:", err);
      setError(
        err?.response?.data?.detail ||
          "Transkript oluşturulurken bir hata oluştu."
      );
    } finally {
      setIsCreatingTranscript(false);
    }
  };

  const handleDeleteTranscript = async (t: Transcript) => {
    if (!window.confirm("Bu transkripti silmek istediğinden emin misin?")) {
      return;
    }
    try {
      await deleteTranscript(t.id);
      setTranscripts((prev) => prev.filter((x) => x.id !== t.id));
    } catch (err: any) {
      console.error("deleteTranscript error:", err);
      setError(
        err?.response?.data?.detail || "Transkript silinirken bir hata oluştu."
      );
    }
  };

  const handleDownloadTranscript = async (t: Transcript) => {
    try {
      const blob = await downloadTranscript(t.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `session-${t.session_id}-transcript-${t.id}.txt`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("downloadTranscript error:", err);
      setError(
        err?.response?.data?.detail ||
          "Transkript indirilirken bir hata oluştu."
      );
    }
  };

  // --------------------------
  // Ses kaydından otomatik transkript
  // --------------------------
  const handleGenerateFromAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !sessionId) return;

    if (!session.audio_file_path) {
      setAutoError("Önce bu oturum için bir ses kaydı yüklemelisin.");
      return;
    }
    if (!autoTitle.trim()) {
      setAutoError("Lütfen bu transkript için bir başlık gir.");
      return;
    }

    setAutoError(null);
    setAutoLoading(true);

    try {
      const created = await generateTranscriptFromAudio(sessionId, {
        title: autoTitle.trim(),
        original_language: autoOriginalLang || null,
        target_language: autoTargetLang || null,
        diarization: autoDiarization,
      });

      setTranscripts((prev) => [created, ...prev]);
      setAutoTitle("");
    } catch (err: any) {
      console.error("generateTranscriptFromAudio error:", err);
      setAutoError(
        err?.response?.data?.detail ||
          "Ses kaydından transkript oluşturulurken bir hata oluştu."
      );
    } finally {
      setAutoLoading(false);
    }
  };

  // --------------------------
  // Not oluştur
  // --------------------------
  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId || !noteContent.trim()) return;

    setNoteError(null);

    try {
      const created = await createNote(sessionId, {
        title: noteTitle.trim() || null,
        content: noteContent.trim(),
      });
      setNotes((prev) => [created, ...prev]);
      setNoteTitle("");
      setNoteContent("");
    } catch (err: any) {
      console.error("createNote error:", err);
      setNoteError(
        err?.response?.data?.detail || "Not oluşturulurken bir hata oluştu."
      );
    }
  };

  const openEditNote = (note: Note) => {
    setEditingNote(note);
    setEditingNoteTitle(note.title || "");
    setEditingNoteContent(note.content);
  };

  const handleSaveNoteEdit = async () => {
    if (!editingNote) return;

    try {
      const updated = await updateNote(editingNote.id, {
        title: editingNoteTitle.trim() || null,
        content: editingNoteContent.trim(),
      });
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
      setEditingNote(null);
    } catch (err: any) {
      console.error("updateNote error:", err);
      setNoteError(
        err?.response?.data?.detail || "Not güncellenirken bir hata oluştu."
      );
    }
  };

  const handleDeleteNote = async (note: Note) => {
    if (!window.confirm("Bu notu silmek istediğinden emin misin?")) {
      return;
    }
    try {
      await deleteNote(note.id);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
    } catch (err: any) {
      console.error("deleteNote error:", err);
      setNoteError(
        err?.response?.data?.detail || "Not silinirken bir hata oluştu."
      );
    }
  };

  // --------------------------
  // Ses yükleme
  // --------------------------
  const handleAudioFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setAudioFile(file);
  };

  const handleUploadAudio = async () => {
    if (!session || !audioFile) return;
    setAudioError(null);
    setAudioUploading(true);

    try {
      const updated = await uploadSessionAudio(session.id, audioFile);
      setSession(updated);
      setAudioFile(null);
    } catch (err: any) {
      console.error("uploadSessionAudio error:", err);
      setAudioError(
        err?.response?.data?.detail ||
          "Ses dosyası yüklenirken bir hata oluştu."
      );
    } finally {
      setAudioUploading(false);
    }
  };

  // --------------------------
  // Render
  // --------------------------
  if (isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center h-full">
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Oturum yükleniyor...
          </p>
        </div>
      </AppShell>
    );
  }

  if (!session) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center h-full gap-3">
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Oturum bulunamadı.
          </p>
          <Button
            type="button"
            variant="outline"
            className="text-xs"
            onClick={() => navigate(-1)}
          >
            ← Geri dön
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Başlık + geri */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-xs px-3 py-1"
              onClick={() => navigate(-1)}
            >
              ← Geri
            </Button>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                {session.title}
              </h1>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Oturum ID: <span className="font-mono">{session.id}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* SOL TARAF: realtime + transkriptler */}
          <section className="space-y-3 md:col-span-2">
            {/* Realtime transcript + çeviri */}
            <section className="space-y-3">
              <Card className="text-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    Realtime transkript
                  </h2>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      disabled={isLiveStarting || isLiveConnected || !session}
                      onClick={() => startLive()}
                    >
                      {isLiveStarting
                        ? "Bağlanıyor..."
                        : isLiveConnected
                        ? "Bağlı"
                        : "Canlıyı başlat"}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={!isLiveConnected}
                      onClick={() => stopLive()}
                    >
                      Durdur
                    </Button>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Bu alan canlı toplantı sırasında geçici transkript gösterecek.
                  Toplantı bittikten sonra detaylı, kişi ayrımlı ve
                  timestamp&apos;li transkriptleri aşağıdaki ses kaydından
                  transkript oluşturma bölümünden üretebilirsin.
                </p>

                {/* Orijinal canlı metin */}
                <div className="rounded-2xl border border-border-light bg-surface-light/60 p-3 text-[11px] leading-relaxed text-neutral-800 dark:border-border-dark dark:bg-surface-dark/60 dark:text-neutral-100">
                  {liveText ? (
                    <pre className="whitespace-pre-wrap font-mono text-[11px]">
                      {liveText}
                    </pre>
                  ) : (
                    <span className="text-neutral-500 dark:text-neutral-400">
                      Henüz canlı transkript yok. Üstten{" "}
                      <span className="font-medium">“Canlıyı başlat”</span>{" "}
                      butonuna basarak akışı başlatabilirsin.
                    </span>
                  )}
                </div>

                {/* Çevrilmiş canlı metin */}
                <div className="space-y-2 border-t border-border-light pt-2 dark:border-border-dark">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <select
                        className="rounded-md border border-border-light bg-surface-light px-2 py-1 text-[11px] text-neutral-800 focus:outline-none focus:ring-1 focus:ring-neutral-500 dark:border-border-dark dark:bg-surface-dark dark:text-neutral-100"
                        value={liveTargetLang}
                        onChange={(e) => setLiveTargetLang(e.target.value)}
                      >
                        <option value="en">İngilizce</option>
                        <option value="tr">Türkçe</option>
                        <option value="de">Almanca</option>
                        <option value="fr">Fransızca</option>
                        <option value="es">İspanyolca</option>
                      </select>

                      <label className="flex items-center gap-1 text-[10px] text-neutral-600 dark:text-neutral-300">
                        <input
                          type="checkbox"
                          checked={liveAutoTranslate}
                          onChange={(e) =>
                            setLiveAutoTranslate(e.target.checked)
                          }
                          className="h-3 w-3 rounded border-border-light text-black focus:ring-0 dark:border-border-dark"
                        />
                        Otomatik çeviri
                      </label>
                    </div>

                    {isTranslatingLive && (
                      <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                        Çevriliyor...
                      </span>
                    )}
                  </div>

                  <div className="rounded-2xl border border-border-light bg-surface-light/60 p-2 text-[11px] leading-relaxed text-neutral-800 dark:border-border-dark dark:bg-surface-dark/60 dark:text-neutral-100 h-24 overflow-y-auto">
                    {translatedLiveText ? (
                      <pre className="whitespace-pre-wrap text-[11px]">
                        {translatedLiveText}
                      </pre>
                    ) : (
                      <span className="text-neutral-500 dark:text-neutral-400">
                        Çevrilmiş canlı transkript burada görünecek.
                      </span>
                    )}
                  </div>

                  {translateLiveError && (
                    <p className="text-[11px] text-red-500">
                      {translateLiveError}
                    </p>
                  )}
                </div>

                {/* Alt bar: status + temizle */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[10px] text-neutral-500 dark:text-neutral-400">
                    <span
                      className={`inline-flex h-2 w-2 rounded-full ${
                        isLiveConnected
                          ? "bg-emerald-500"
                          : "bg-neutral-400 dark:bg-neutral-600"
                      }`}
                    />
                    <span>
                      {isLiveConnected
                        ? "Canlı bağlantı açık."
                        : "Canlı bağlantı kapalı."}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="text-[10px] underline text-neutral-600 dark:text-neutral-300"
                    onClick={handleClearLiveAll}
                  >
                    Metni temizle
                  </button>
                </div>

                {liveError && (
                  <p className="text-[11px] text-red-500">{liveError}</p>
                )}
              </Card>
            </section>

            {/* Transkriptler */}
            <Card className="text-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    Transkriptler
                  </h2>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Aynı oturum için birden fazla transkript oluşturabilirsin.
                  </p>
                </div>
              </div>

              {/* Manuel transkript formu */}
              <form
                className="space-y-2 border-b border-border-light pb-3 dark:border-border-dark"
                onSubmit={handleCreateTranscript}
              >
                <Input
                  label="Başlık"
                  placeholder="Örn: Türkçe orijinal transkript"
                  value={newTranscriptTitle}
                  onChange={(e) => setNewTranscriptTitle(e.target.value)}
                  required
                />

                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Orijinal dil (opsiyonel)"
                    placeholder="tr"
                    value={newTranscriptOriginalLang}
                    onChange={(e) =>
                      setNewTranscriptOriginalLang(e.target.value)
                    }
                  />
                  <Input
                    label="Hedef dil (opsiyonel)"
                    placeholder="en"
                    value={newTranscriptTargetLang}
                    onChange={(e) => setNewTranscriptTargetLang(e.target.value)}
                  />
                </div>

                <Textarea
                  label="Transkript içeriği"
                  placeholder="Buraya toplantı transkriptini yapıştırabilirsin. İleride bu alan OpenAI tarafından otomatik doldurulacak."
                  value={newTranscriptContent}
                  onChange={(e) => setNewTranscriptContent(e.target.value)}
                  required
                />

                <div className="flex justify-end">
                  <Button type="submit" disabled={isCreatingTranscript}>
                    {isCreatingTranscript
                      ? "Kaydediliyor..."
                      : "Yeni transkript ekle"}
                  </Button>
                </div>
              </form>

              {/* Ses kaydından otomatik transkript */}
              <form
                className="space-y-2 rounded-2xl border border-dashed border-border-light p-3 dark:border-border-dark"
                onSubmit={handleGenerateFromAudio}
              >
                <p className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-200">
                  Ses kaydından otomatik transkript oluştur
                </p>

                {!session.audio_file_path && (
                  <p className="text-[11px] text-red-500">
                    Bu özelliği kullanmak için önce sağ taraftan bu oturum için
                    bir ses kaydı yüklemelisin.
                  </p>
                )}

                <Input
                  label="Transkript başlığı"
                  placeholder="Örn: Otomatik TR→EN kişi ayrımlı"
                  value={autoTitle}
                  onChange={(e) => setAutoTitle(e.target.value)}
                  required
                />

                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="Orijinal dil (opsiyonel)"
                    placeholder="tr"
                    value={autoOriginalLang}
                    onChange={(e) => setAutoOriginalLang(e.target.value)}
                  />
                  <Input
                    label="Hedef dil (opsiyonel)"
                    placeholder="en"
                    value={autoTargetLang}
                    onChange={(e) => setAutoTargetLang(e.target.value)}
                  />
                </div>

                <label className="flex items-center gap-2 text-[11px] text-neutral-700 dark:text-neutral-200">
                  <input
                    type="checkbox"
                    checked={autoDiarization}
                    onChange={(e) => setAutoDiarization(e.target.checked)}
                    className="h-3 w-3 rounded border-border-light text-black focus:ring-0 dark:border-border-dark"
                  />
                  Kişi ayrımlı (diarization) olsun
                </label>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={autoLoading || !session.audio_file_path}
                  >
                    {autoLoading
                      ? "Oluşturuluyor..."
                      : "Ses kaydından transkript oluştur"}
                  </Button>
                </div>

                {autoError && (
                  <p className="text-[11px] text-red-500">{autoError}</p>
                )}
              </form>

              {isLoadingTranscripts ? (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Transkriptler yükleniyor...
                </p>
              ) : transcripts.length === 0 ? (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Bu oturum için henüz kayıtlı transkript yok.
                </p>
              ) : (
                <div className="space-y-2">
                  {transcripts.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-border-light p-3 dark:border-border-dark"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold">{t.title}</p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            Diller: {t.original_language || "—"} →{" "}
                            {t.target_language || "—"}
                          </p>
                          <p className="text-[11px] text-neutral-500 dark:text-neutral-500 line-clamp-2">
                            {t.translated_content || t.content}
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-500">
                          {new Date(t.created_at).toLocaleString()}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="text-[11px] px-3 py-1"
                            onClick={() => handleDownloadTranscript(t)}
                          >
                            İndir
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="text-[11px] px-3 py-1 text-red-500 hover:text-red-600"
                            onClick={() => void handleDeleteTranscript(t)}
                          >
                            Sil
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {error && <p className="text-[11px] text-red-500">{error}</p>}
          </section>

          {/* SAĞ TARAF: ses kaydı + özet + notlar */}
          <section className="space-y-3">
            {/* Ses kaydı */}
            <Card className="text-xs space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Ses kaydı
              </h2>

              {session.audio_file_path ? (
                <div className="space-y-2">
                  {audioLoading && (
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      Ses yükleniyor...
                    </p>
                  )}
                  {audioUrl && (
                    <audio controls className="w-full" src={audioUrl} />
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="text-[11px] underline text-neutral-700 dark:text-neutral-200"
                      onClick={async () => {
                        try {
                          const blob = await downloadSessionAudio(session.id);
                          const url = window.URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `session-${session.id}-audio`;
                          a.click();
                          window.URL.revokeObjectURL(url);
                        } catch (err: any) {
                          console.error("downloadSessionAudio error:", err);
                          setAudioError(
                            err?.response?.data?.detail ||
                              "Ses dosyası indirilirken bir hata oluştu."
                          );
                        }
                      }}
                    >
                      Ses dosyasını indir
                    </button>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-500">
                      Mevcut ses kaydını istersen yeni bir dosya ile
                      değiştirebilirsin.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Bu oturum için henüz bir ses dosyası yüklenmemiş. Aşağıdan bir
                  kayıt seçerek yükleyebilirsin.
                </p>
              )}

              <div className="mt-2 flex flex-col gap-2 border-t border-border-light pt-2 dark:border-border-dark">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioFileChange}
                  className="text-[11px] file:mr-2 file:rounded-full file:border file:border-border-light file:bg-surface-light file:px-3 file:py-1 file:text-[11px] file:text-neutral-700 hover:file:bg-neutral-100 dark:file:border-border-dark dark:file:bg-surface-dark dark:file:text-neutral-200 dark:hover:file:bg-neutral-900"
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    className="text-xs"
                    disabled={audioUploading || !audioFile}
                    onClick={() => void handleUploadAudio()}
                  >
                    {audioUploading ? "Yükleniyor..." : "Ses dosyasını yükle"}
                  </Button>
                </div>
              </div>

              {audioError && (
                <p className="text-[11px] text-red-500">{audioError}</p>
              )}
            </Card>

            {/* Özet */}
            <Card className="text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Kısa özet
                </h2>
                <Button
                  type="button"
                  size="xs"
                  disabled={isSavingSummary}
                  onClick={() => void handleSaveSummary()}
                >
                  {isSavingSummary ? "Kaydediliyor..." : "Kaydet"}
                </Button>
              </div>

              <Textarea
                label="Bu oturuma ait kısa özet"
                placeholder="Bu toplantının en önemli noktalarını buraya yazabilirsin."
                value={summaryDraft}
                onChange={(e) => setSummaryDraft(e.target.value)}
              />
              <p className="text-[10px] text-neutral-500 dark:text-neutral-500">
                Bu alan sadece senin için; oturum listesinde küçük bir özet
                olarak da kullanılabilir.
              </p>
            </Card>

            {/* Notlar */}
            <Card className="text-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Notlar
                </h2>
              </div>

              <form className="space-y-2" onSubmit={handleCreateNote}>
                <Input
                  label="Başlık (opsiyonel)"
                  placeholder="Örn: Eylem maddeleri"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                />
                <Textarea
                  label="İçerik"
                  placeholder="Bu oturumla ilgili kişisel notlarını buraya ekleyebilirsin."
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  required
                />
                <div className="flex justify-end">
                  <Button type="submit" className="text-xs">
                    Yeni not ekle
                  </Button>
                </div>
              </form>

              {noteError && (
                <p className="text-[11px] text-red-500">{noteError}</p>
              )}

              {isLoadingNotes ? (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Notlar yükleniyor...
                </p>
              ) : notes.length === 0 ? (
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Bu oturum için henüz notun yok.
                </p>
              ) : (
                <div className="space-y-2">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-border-light p-3 dark:border-border-dark"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          {n.title && (
                            <p className="text-xs font-semibold">{n.title}</p>
                          )}
                          <p className="text-[11px] text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap">
                            {n.content}
                          </p>
                          <p className="text-[10px] text-neutral-500 dark:text-neutral-500">
                            {new Date(n.created_at).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-col gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            className="text-[11px] px-2 py-1"
                            onClick={() => openEditNote(n)}
                          >
                            Düzenle
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="text-[11px] px-2 py-1 text-red-500 hover:text-red-600"
                            onClick={() => void handleDeleteNote(n)}
                          >
                            Sil
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </section>
        </div>
      </div>

      {/* Not düzenleme modali */}
      <Modal
        open={!!editingNote}
        onClose={() => setEditingNote(null)}
        title="Notu düzenle"
      >
        <div className="space-y-3 text-xs">
          <Input
            label="Başlık (opsiyonel)"
            value={editingNoteTitle}
            onChange={(e) => setEditingNoteTitle(e.target.value)}
          />
          <Textarea
            label="İçerik"
            value={editingNoteContent}
            onChange={(e) => setEditingNoteContent(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-xs"
              onClick={() => setEditingNote(null)}
            >
              Vazgeç
            </Button>
            <Button
              type="button"
              className="text-xs"
              onClick={() => void handleSaveNoteEdit()}
            >
              Kaydet
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
};
