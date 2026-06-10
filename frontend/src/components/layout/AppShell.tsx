import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChartNoAxesColumn, FileText, MessageSquareText, Moon, Search, Settings, ShieldCheck, Sun } from "lucide-react";

import { getIndexStatus, getRuntimeConfig, listDocuments } from "../../api/client";
import { useAuthStore } from "../../stores/authStore";
import { ChatPage } from "../../pages/ChatPage";
import { AdminPage } from "../../pages/AdminPage";
import { DocumentsPage } from "../../pages/DocumentsPage";
import { EvaluationPage } from "../../pages/EvaluationPage";
import { RetrievalDebugPage } from "../../pages/RetrievalDebugPage";
import {
  appCopy,
  LANGUAGE_STORAGE_KEY,
  pageOrder,
  THEME_STORAGE_KEY,
  type AppCopy,
  type Language,
  type PageKey,
  type SettingsCopy,
  type ThemeMode
} from "../../uiCopy";
import { HealthBadge } from "./HealthBadge";

const navIcons = {
  chat: MessageSquareText,
  documents: FileText,
  retrieval: Search,
  evaluation: ChartNoAxesColumn,
  settings: Settings,
  admin: ShieldCheck
} as const;

function readStoredLanguage(): Language {
  if (typeof window === "undefined") return "zh";
  try {
    const value = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return value === "zh" || value === "en" ? value : "zh";
  } catch {
    return "zh";
  }
}

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "light";
  } catch {
    return "light";
  }
}

function readInitialPage(): PageKey {
  if (typeof window === "undefined") return "chat";
  return window.location.pathname.replace(/\/+$/, "") === "/admin" ? "admin" : "chat";
}

export function AppShell() {
  const [activePage, setActivePage] = useState<PageKey>(readInitialPage);
  const [language, setLanguage] = useState<Language>(readStoredLanguage);
  const [theme, setTheme] = useState<ThemeMode>(readStoredTheme);
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const statusQuery = useQuery({ queryKey: ["index-status"], queryFn: getIndexStatus, retry: 1 });
  const documentsQuery = useQuery({ queryKey: ["documents"], queryFn: listDocuments, retry: 1 });

  const copy = appCopy[language];
  const activeCopy = copy.pages[activePage];
  const documents = documentsQuery.data?.documents ?? [];
  const chunks = statusQuery.data?.total_chunks ?? 0;
  const indexLabel = statusQuery.data?.vector_store_ready ? copy.topbar.ready : copy.topbar.empty;

  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = copy.metaTitle;
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // Ignore storage failures so the UI still works in restricted browser contexts.
    }
  }, [copy.metaTitle, language]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures so theme switching remains usable for the current session.
    }
  }, [theme]);

  // Keep the browser URL in sync. While signed in as admin — or while sitting on the
  // admin login page — the path stays /admin regardless of which panel is shown, so
  // navigating the sidebar never drops the admin session. Logging out returns to "/".
  useEffect(() => {
    const targetPath = activePage === "admin" || isLoggedIn ? "/admin" : "/";
    if (window.location.pathname.replace(/\/+$/, "") !== targetPath.replace(/\/+$/, "")) {
      window.history.pushState(null, "", targetPath);
    }
  }, [activePage, isLoggedIn]);

  // On logout (a transition from signed-in to signed-out), leave the admin dashboard
  // so the user lands back on a normal page. Visiting /admin while never logged in must
  // still show the login form, so we only react to the true->false transition.
  const wasLoggedIn = useRef(isLoggedIn);
  useEffect(() => {
    if (wasLoggedIn.current && !isLoggedIn && activePage === "admin") {
      setActivePage("chat");
    }
    wasLoggedIn.current = isLoggedIn;
  }, [isLoggedIn, activePage]);

  useEffect(() => {
    const onPopState = () => setActivePage(readInitialPage());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const content = useMemo(() => {
    if (activePage === "chat") return <ChatPage copy={copy.chat} />;
    if (activePage === "documents") return <DocumentsPage copy={copy.documents} language={language} />;
    if (activePage === "retrieval") return <RetrievalDebugPage copy={copy.retrieval} language={language} />;
    if (activePage === "evaluation") return <EvaluationPage copy={copy.evaluation} />;
    if (activePage === "admin")
      return <AdminPage copy={copy.admin} documentsCopy={copy.documents} language={language} />;
    return <SettingsPanel copy={copy.settings} />;
  }, [activePage, copy, language]);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label={copy.shell.navigationLabel}>
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            {copy.brand.mark}
          </div>
          <div>
            <p className="brand-title">{copy.brand.title}</p>
            <p className="brand-subtitle">{copy.brand.subtitle}</p>
          </div>
        </div>

        <nav className="nav-list">
          {(isLoggedIn ? [...pageOrder, "admin" as PageKey] : pageOrder).map((key) => {
            const Icon = navIcons[key];
            const item = copy.pages[key];
            return (
              <button
                aria-current={activePage === key ? "page" : undefined}
                aria-label={item.navLabel}
                className={activePage === key ? "nav-item active" : "nav-item"}
                key={key}
                onClick={() => setActivePage(key)}
                type="button"
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.navLabel}</span>
                <small>{item.navDescription}</small>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="topbar-copy">
            <p className="topbar-kicker">{copy.shell.kicker}</p>
            <h1>{activeCopy.title}</h1>
            <p>{activeCopy.subtitle}</p>
          </div>
          <div className="topbar-status">
            <StatusChip label={copy.topbar.index} value={indexLabel} />
            <StatusChip label={copy.topbar.docs} value={String(documents.length)} />
            <StatusChip label={copy.topbar.chunks} value={String(chunks)} />
            <HealthBadge copy={copy.health} />
            <PreferenceToggle
              ariaLabel={copy.controls.languageLabel}
              options={[
                { label: copy.controls.chinese, value: "zh" },
                { label: copy.controls.english, value: "en" }
              ]}
              value={language}
              onChange={(next) => setLanguage(next as Language)}
            />
            <PreferenceToggle
              ariaLabel={copy.controls.themeLabel}
              options={[
                { label: copy.controls.light, value: "light", icon: Sun },
                { label: copy.controls.dark, value: "dark", icon: Moon }
              ]}
              value={theme}
              onChange={(next) => setTheme(next as ThemeMode)}
            />
          </div>
        </header>

        <div className="workspace-body">{content}</div>
      </main>
    </div>
  );
}

function StatusChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="metric-chip">
      <small>{label}</small>
      <strong>{value}</strong>
    </span>
  );
}

function PreferenceToggle({
  ariaLabel,
  options,
  value,
  onChange
}: {
  ariaLabel: string;
  options: Array<{ label: string; value: string; icon?: typeof Sun }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="preference-toggle" aria-label={ariaLabel} role="group">
      {options.map((option) => {
        const Icon = option.icon;
        return (
          <button
            aria-pressed={value === option.value}
            className={value === option.value ? "preference-option active" : "preference-option"}
            key={option.value}
            onClick={() => onChange(option.value)}
            type="button"
          >
            {Icon ? <Icon size={13} aria-hidden="true" /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function SettingsPanel({ copy }: { copy: SettingsCopy }) {
  const { data, isError, isLoading } = useQuery({
    queryKey: ["runtime-config"],
    queryFn: getRuntimeConfig,
    retry: 1
  });
  const fallback = isLoading ? copy.loading : copy.unavailable;
  const embeddingValue = data
    ? `${data.embedding_provider} / ${data.embedding_model}${data.embedding_dimensions ? ` (${data.embedding_dimensions})` : ""}`
    : fallback;

  return (
    <section className="surface page-card">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h2>{copy.title}</h2>
      <p className="muted">{copy.description}</p>
      <div className="settings-grid">
        <div>
          <span>{copy.embedding}</span>
          <strong>{isError ? copy.unavailable : embeddingValue}</strong>
        </div>
        <div>
          <span>{copy.retrieverK}</span>
          <strong>{data ? data.retriever_k : fallback}</strong>
        </div>
        <div>
          <span>{copy.chunk}</span>
          <strong>{data ? `${data.chunk_size} / ${data.chunk_overlap}` : fallback}</strong>
        </div>
        <div>
          <span>{copy.vectorStore}</span>
          <strong>{data ? data.vector_store : fallback}</strong>
        </div>
      </div>
    </section>
  );
}
