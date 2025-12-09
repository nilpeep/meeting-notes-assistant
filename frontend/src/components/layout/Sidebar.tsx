import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import clsx from "clsx";
import { fetchSessions } from "../../api/session/sessionsApi";
import type { Session } from "../../api/session/sessionsApi";

interface SidebarProps {
  // Dışarıdan verilirse bunu kullan, verilmezse kendin fetch et
  externalSessions?: Session[];
}

export const Sidebar: React.FC<SidebarProps> = ({ externalSessions }) => {
  const [recentSessions, setRecentSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Eğer SessionsPage bize session listesini verdiyse
    if (externalSessions) {
      setRecentSessions(externalSessions.slice(0, 5));
      setIsLoading(false);
      return;
    }

    // Yoksa kendi kendine API'den çek (örneğin SessionDetailPage gibi sayfalarda)
    const load = async () => {
      try {
        const data = await fetchSessions();
        setRecentSessions(data.slice(0, 5));
      } catch (err) {
        console.error("Sidebar fetchSessions error:", err);
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [externalSessions]);

  return (
    <aside className="hidden w-56 border-r border-border-light bg-surface-light/80 p-4 text-sm dark:border-border-dark dark:bg-surface-dark/80 md:block">
      <nav className="space-y-1">
        <SidebarLink to="/">Oturumlar</SidebarLink>
      </nav>

      <div className="mt-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Son oturumlar
        </p>

        {isLoading ? (
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Yükleniyor...
          </p>
        ) : recentSessions.length === 0 ? (
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Henüz oturum yok.
          </p>
        ) : (
          <ul className="space-y-1">
            {recentSessions.map((session) => (
              <li key={session.id}>
                <NavLink
                  to={`/sessions/${session.id}`}
                  className={({ isActive }) =>
                    clsx(
                      "block truncate rounded-2xl px-3 py-1.5 text-[11px]",
                      isActive
                        ? "bg-black text-white dark:bg-white dark:text-black"
                        : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
                    )
                  }
                  title={session.title}
                >
                  {session.title}
                </NavLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};

interface SidebarLinkProps {
  to: string;
  children: React.ReactNode;
}

const SidebarLink: React.FC<SidebarLinkProps> = ({ to, children }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        clsx(
          "flex items-center rounded-2xl px-3 py-2 text-xs",
          isActive
            ? "bg-black text-white dark:bg-white dark:text-black"
            : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900"
        )
      }
    >
      {children}
    </NavLink>
  );
};
