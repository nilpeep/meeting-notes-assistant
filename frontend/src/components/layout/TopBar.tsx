import React from "react";
import { useTheme } from "../../theme/ThemeProvider";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../ui/Button";

export const TopBar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b border-border-light bg-surface-light/80 px-6 backdrop-blur-md dark:border-border-dark dark:bg-surface-dark/80">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-2xl border border-border-light text-xs font-semibold dark:border-border-dark">
          MN
        </div>
        <span className="text-sm font-medium tracking-tight">
          Meeting Notes Assistant
        </span>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <span className="text-xs text-neutral-600 dark:text-neutral-300">
            {user.full_name} · {user.email}
          </span>
        )}

        <Button
          variant="ghost"
          type="button"
          onClick={toggleTheme}
          className="h-9 w-9 p-0 text-xs"
          aria-label="Tema değiştir"
        >
          {theme === "light" ? "☾" : "☀︎"}
        </Button>

        {user && (
          <Button
            variant="outline"
            type="button"
            onClick={logout}
            className="h-9 px-3 text-xs"
          >
            Çıkış
          </Button>
        )}
      </div>
    </header>
  );
};
