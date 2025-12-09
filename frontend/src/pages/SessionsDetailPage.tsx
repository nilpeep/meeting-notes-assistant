import React from "react";
import { useParams } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell";

export const SessionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  // ileride: seçili oturumun detaylarını backend'den çek
  // şimdilik sadece iskelet
  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Oturum detayı
          </h1>
          <p className="text-xs text-neutral-600 dark:text-neutral-400">
            Oturum ID: <span className="font-mono">{id}</span>
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <section className="md:col-span-2 space-y-3">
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
