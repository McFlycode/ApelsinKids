"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { CalendarTab } from "./CalendarTab";
import { CatalogTab } from "./CatalogTab";
import { SettingsTab } from "./SettingsTab";
import { AdminContext, errorText, type Admin } from "./context";
import logo from "@/assets/logo.png";
import { SignedOutError } from "@/lib/backend";
import { assetUrl } from "@/lib/core";
import { getBackend, loadAdmin, mode, useStore } from "@/lib/store";

// Обычная ссылка, а не переход внутри приложения: сайт и админка — отдельные страницы.
const HOME = assetUrl("/");

const tabs = [
  { id: "catalog", label: "Каталог", hint: "Разделы, карточки, фото и цены" },
  { id: "calendar", label: "Календарь", hint: "Занятые даты и время" },
  { id: "settings", label: "Настройки", hint: "Контакты, первый экран, вопросы" },
] as const;
type TabId = (typeof tabs)[number]["id"];

type Toast = { id: number; text: string; kind: "ok" | "error" };

export function AdminApp() {
  // undefined — ещё проверяем вход, null — нужно войти
  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [tab, setTab] = useState<TabId>("catalog");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const toastId = useRef(0);
  const { error } = useStore();

  const notify = useCallback((text: string, kind: Toast["kind"]) => {
    const id = ++toastId.current;
    setToasts((list) => [...list, { id, text, kind }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), kind === "ok" ? 3200 : 7000);
  }, []);

  const run = useCallback<Admin["run"]>(
    async (task, done) => {
      setBusy(true);
      try {
        await task();
        if (done) notify(done, "ok");
        return true;
      } catch (e) {
        console.error(e);
        if (e instanceof SignedOutError) {
          // Вход пропал — показываем форму входа с объяснением, а не «нет прав».
          setProblem(e.message);
          setUser(null);
        } else {
          notify(errorText(e), "error");
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [notify],
  );

  const enter = useCallback(async () => {
    const backend = await getBackend();
    const email = await backend.session();
    if (email) await loadAdmin();
    return email;
  }, []);

  useEffect(() => {
    let alive = true;
    enter()
      .then((email) => alive && setUser(email))
      .catch((e) => {
        if (!alive) return;
        console.error(e);
        setProblem(errorText(e));
        setUser(null);
      });
    return () => {
      alive = false;
    };
  }, [enter]);

  // Вход может закончиться сам: истёк или сброшен в другой вкладке.
  const leaving = useRef(false);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    let off = () => {};
    void getBackend().then((backend) => {
      if (!alive) return;
      off = backend.onSignedOut(() => {
        if (leaving.current) return;
        setProblem("Вход закончился. Войдите снова.");
        setUser(null);
      });
    });
    return () => {
      alive = false;
      off();
    };
  }, [user]);

  const signOut = () =>
    run(async () => {
      leaving.current = true;
      try {
        await (await getBackend()).signOut();
        setProblem("");
        setUser(null);
      } finally {
        leaving.current = false;
      }
    });

  const admin = useMemo<Admin>(() => ({ run, busy }), [run, busy]);
  const current = tabs.find((t) => t.id === tab)!;

  return (
    <MotionConfig reducedMotion="user">
      <AdminContext.Provider value={admin}>
        {user === undefined && (
          <div className="adm-gate">
            <p className="adm-gate__wait">Открываю админку…</p>
          </div>
        )}

        {user === null && (
          <Login
            problem={problem}
            onDone={async () => {
              const email = await enter();
              setProblem("");
              setUser(email);
            }}
          />
        )}

        {user && (
          <div className="adm">
            <aside className="adm__side felt">
              <a className="adm__logo" href={HOME} aria-label="Открыть сайт">
                <Image src={logo} alt="Апельсин Kids" />
              </a>
              <nav className="adm__nav" aria-label="Разделы админки">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`adm__tab${t.id === tab ? " is-on" : ""}`}
                    aria-current={t.id === tab ? "page" : undefined}
                    onClick={() => setTab(t.id)}
                  >
                    {t.id === tab && (
                      <motion.span
                        layoutId="adm-tab"
                        className="adm__tab-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span>{t.label}</span>
                  </button>
                ))}
              </nav>
              <div className="adm__foot">
                <p className={`adm__mode adm__mode--${mode}`}>
                  {mode === "cloud" ? "База подключена" : "Демо-режим"}
                </p>
                {mode === "cloud" && <p className="adm__user">{user}</p>}
                <a className="adm__link" href={HOME}>
                  Открыть сайт
                </a>
                {mode === "cloud" && (
                  <button type="button" className="adm__link" onClick={signOut}>
                    Выйти
                  </button>
                )}
              </div>
            </aside>

            <main className="adm__main">
              {mode === "demo" && (
                <p className="adm-note">
                  <strong>Демо-режим.</strong> Правки сохраняются только в этом браузере — другие
                  посетители их не увидят. Чтобы изменения появлялись у всех, подключите базу: шаги
                  описаны в файле DEPLOY.md.
                </p>
              )}
              {error && <p className="adm-note adm-note--error">{error}</p>}

              <header className="adm__head">
                <h1>{current.label}</h1>
                <p>{current.hint}</p>
              </header>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={tab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {tab === "catalog" && <CatalogTab />}
                  {tab === "calendar" && <CalendarTab />}
                  {tab === "settings" && <SettingsTab />}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        )}

        <div className="adm-toasts" role="status" aria-live="polite">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.p
                key={t.id}
                layout
                className={`adm-toast adm-toast--${t.kind}`}
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
              >
                {t.text}
              </motion.p>
            ))}
          </AnimatePresence>
        </div>
      </AdminContext.Provider>
    </MotionConfig>
  );
}

/* ───────── Вход ───────── */

function Login({ problem, onDone }: { problem: string; onDone: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(problem);
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      await (await getBackend()).signIn(email.trim(), password);
      await onDone();
    } catch (err) {
      setError(errorText(err));
      setPending(false);
    }
  };

  return (
    <div className="adm-gate felt">
      <motion.form
        className="adm-login"
        onSubmit={submit}
        initial={{ opacity: 0, y: 30, rotate: -2 }}
        animate={{ opacity: 1, y: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 140, damping: 16 }}
      >
        <Image className="adm-login__logo" src={logo} alt="Апельсин Kids" priority />
        <h1>Вход для сотрудников</h1>
        <div className="afield">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="afield">
          <label htmlFor="login-password">Пароль</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <p className="afield__error" role="alert">
          {error}
        </p>
        <button className="abtn abtn--primary abtn--wide" type="submit" disabled={pending}>
          {pending ? "Вхожу…" : "Войти"}
        </button>
        <a className="adm-login__back" href={HOME}>
          Вернуться на сайт
        </a>
      </motion.form>
    </div>
  );
}
