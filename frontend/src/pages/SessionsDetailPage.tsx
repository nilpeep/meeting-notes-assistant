import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";

export const SessionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  return (
    <AppShell>
      <div className="space-y-4">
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
                Oturum detayı
              </h1>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Oturum ID: <span className="font-mono">{id}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <section className="space-y-3 md:col-span-2">
            <div className="rounded-2xl border border-border-light p-4 text-xs dark:border-border-dark">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Realtime transkript (gelecek)
              </h2>
              <p className="text-neutral-600 dark:text-neutral-400">
                Burada canlı transkript akışı ve çeviri kontrolleri görünecek.
              </p>
            </div>

            <div className="rounded-2xl border border-border-light p-4 text-xs dark:border-border-dark">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Detaylı transkriptler (gelecek)
              </h2>
              <p className="text-neutral-600 dark:text-neutral-400">
                OpenAI ile üretilen kişi ayrımlı transkriptler burada
                listelenecek, düzenleme, silme ve indirme işlemleri buradan
                yapılacak.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <div className="rounded-2xl border border-border-light p-4 text-xs dark:border-border-dark">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Kısa özet (gelecek)
              </h2>
              <p className="text-neutral-600 dark:text-neutral-400">
                Oturumun özet bilgisi burada yer alacak.
              </p>
            </div>

            <div className="rounded-2xl border border-border-light p-4 text-xs dark:border-border-dark">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                Kişisel notlar (gelecek)
              </h2>
              <p className="text-neutral-600 dark:text-neutral-400">
                Kullanıcının kendi not alanı burada olacak; düzenlenebilir ve
                silinebilir olacak.
              </p>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
};
