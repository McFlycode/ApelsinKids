"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring, useTransform } from "motion/react";
import { useParty } from "./PartyProvider";
import logo from "@/assets/logo.png";

const links = [
  { href: "#heroes", label: "Герои" },
  { href: "#programs", label: "Программы" },
  { href: "#steps", label: "Как заказать" },
  { href: "#faq", label: "Вопросы" },
];

export function Header() {
  const { items } = useParty();
  const [stuck, setStuck] = useState(false);
  const [open, setOpen] = useState(false);

  // Нитка под шапкой прошивается по мере прокрутки страницы.
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.001 });
  const thread = useTransform(progress, (v) => `inset(0 ${(1 - v) * 100}% 0 0)`);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`header${stuck ? " is-stuck" : ""}${open ? " is-open" : ""}`}>
      <div className="wrap header__row">
        <a className="logo-patch" href="#top" aria-label="Апельсин Kids — наверх">
          <Image src={logo} alt="Апельсин Kids" priority />
        </a>

        <nav className="nav" id="nav" aria-label="Разделы сайта">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
        </nav>

        <a
          className="btn btn--cream btn--small header__cta"
          href="#builder"
          data-party-target
          onClick={() => setOpen(false)}
        >
          Мой праздник
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={items.length}
              className="count-badge"
              initial={{ scale: 0.4, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0.4, opacity: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 18 }}
            >
              {items.length}
            </motion.span>
          </AnimatePresence>
        </a>

        <button
          className="menu-toggle"
          type="button"
          aria-controls="nav"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">{open ? "Закрыть меню" : "Открыть меню"}</span>
          <span className="menu-toggle__bars" aria-hidden="true" />
        </button>
      </div>
      <motion.span className="header__thread" style={{ clipPath: thread }} aria-hidden="true" />
    </header>
  );
}
