import React from "react";
import { NavLink } from "react-router-dom";
import clsx from "clsx";

export const Sidebar: React.FC = () => {
  return (
    <aside className="hidden w-56 border-r border-border-light bg-surface-light/80 p-4 text-sm dark:border-border-dark dark:bg-surface-dark/80 md:block">
      <nav className="space-y-1">
        <SidebarLink to="/">Oturumlar</SidebarLink>
        {/* ileride: <SidebarLink to="/analytics">Analizler</SidebarLink> vs. */}
      </nav>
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
