import React from "react";
import { AppShell } from "../components/layout/AppShell";
import { Button } from "../components/ui/Button";

export const SessionsPage: React.FC = () => {
  // ileride: sessions state + API çağrısı gelecek
  const sessions: any[] = [];

  return (
    <AppShell>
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
            // ileride: onClick → yeni oturum oluşturma akışı
          >
            + Yeni oturum başlat
          </Button>
        </div>

        {sessions.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border-light p-6 text-xs text-neutral-600 dark:border-border-dark dark:text-neutral-400">
            Henüz kayıtlı bir oturumun yok.{" "}
            <span className="font-medium">“Yeni oturum başlat”</span> butonuna
            tıklayarak ilk toplantını kaydedebilirsin.
          </div>
        ) : (
          <div> {/* ileride oturum kartları gelecek */}</div>
        )}
      </div>
    </AppShell>
  );
};
