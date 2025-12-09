import React from "react";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import type { Session } from "../../api/session/sessionsApi";

interface AppShellProps {
  children: React.ReactNode;
  // Sidebar'da göstermek için opsiyonel session listesi
  sessionsForSidebar?: Session[];
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  sessionsForSidebar,
}) => {
  return (
    <div className="flex min-h-screen flex-col bg-background-light text-text-light dark:bg-background-dark dark:text-text-dark">
      <TopBar />
      <div className="flex flex-1">
        <Sidebar externalSessions={sessionsForSidebar} />
        <main className="flex-1 px-4 py-4 md:px-8 md:py-6">{children}</main>
      </div>
    </div>
  );
};
