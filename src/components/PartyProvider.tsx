"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { Photo } from "./Photo";
import { startSync, useCatalog } from "@/lib/store";
import type { Item } from "@/lib/types";

type Party = {
  items: Item[];
  has: (id: string) => boolean;
  /** origin — кнопка, от которой карточка «летит» в праздник */
  toggle: (id: string, origin?: HTMLElement | null) => void;
  remove: (id: string) => void;
};

type Flight = { key: number; item: Item; from: { x: number; y: number }; to: { x: number; y: number } };

const PartyContext = createContext<Party | null>(null);

export function PartyProvider({ children }: { children: React.ReactNode }) {
  const { items: catalog, sections } = useCatalog();
  const [selected, setSelected] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [flights, setFlights] = useState<Flight[]>([]);
  const flightKey = useRef(0);

  useEffect(() => startSync(), []);

  const byId = useMemo(() => new Map(catalog.map((item) => [item.id, item])), [catalog]);
  /** В заявке одна позиция из «исключающего» раздела: новая заменяет прежнюю. */
  const exclusive = useMemo(
    () => new Map(sections.filter((s) => s.exclusive).map((s) => [s.id, s.title])),
    [sections],
  );

  // Актуальный состав для обработчиков: два быстрых клика подряд не теряют друг друга.
  const latest = useRef<string[]>([]);
  const commit = useCallback((next: string[]) => {
    latest.current = next;
    setSelected(next);
  }, []);

  const remove = useCallback(
    (id: string) => {
      const item = byId.get(id);
      commit(latest.current.filter((x) => x !== id));
      if (item) setNotice(`${item.title}: убрано из праздника.`);
    },
    [byId, commit],
  );

  const toggle = useCallback(
    (id: string, origin?: HTMLElement | null) => {
      const item = byId.get(id);
      if (!item) return;
      const current = latest.current;
      if (current.includes(id)) return remove(id);

      const group = exclusive.has(item.section) ? item.section : null;
      const kept = group ? current.filter((x) => byId.get(x)?.section !== group) : current;
      const replaced = kept.length < current.length ? `Прежний выбор в разделе «${exclusive.get(group!)}» заменён. ` : "";
      commit([...kept, id]);
      setNotice(`${replaced}${item.title}: добавлено в праздник.`);

      const target = document.querySelector<HTMLElement>("[data-party-target]");
      if (!origin || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const a = origin.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      setFlights((list) => [
        ...list,
        {
          key: ++flightKey.current,
          item,
          from: { x: a.left + a.width / 2, y: a.top + a.height / 2 },
          to: { x: b.left + b.width / 2, y: b.top + b.height / 2 },
        },
      ]);
    },
    [byId, commit, exclusive, remove],
  );

  const value = useMemo<Party>(() => {
    const set = new Set(selected);
    return {
      // Карточку могли скрыть или удалить в админке — в заявке остаётся только то, что есть в каталоге.
      items: catalog.filter((item) => set.has(item.id)),
      has: (id) => set.has(id) && byId.has(id),
      toggle,
      remove,
    };
  }, [selected, catalog, byId, toggle, remove]);

  return (
    <MotionConfig reducedMotion="user">
      <PartyContext.Provider value={value}>
        {children}
        <div className="sr-only" role="status" aria-live="polite">
          {notice}
        </div>
        <div className="fly-layer" aria-hidden="true">
          {flights.map((f) => (
            <motion.span
              key={f.key}
              className="fly"
              initial={{ x: f.from.x, y: f.from.y, scale: 0.5, opacity: 0 }}
              animate={{ x: f.to.x, y: f.to.y, scale: [0.5, 1.15, 0.3], opacity: [0, 1, 1, 0.2] }}
              transition={{
                duration: 0.85,
                x: { duration: 0.85, ease: [0.55, 0, 0.85, 0.45] },
                y: { duration: 0.85, ease: [0.15, 0.7, 0.3, 1] },
                scale: { duration: 0.85, times: [0, 0.3, 1] },
                opacity: { duration: 0.85, times: [0, 0.12, 0.85, 1] },
              }}
              onAnimationComplete={() => setFlights((list) => list.filter((x) => x.key !== f.key))}
            >
              <Photo src={f.item.image} alt="" focus={f.item.focus} eager />
            </motion.span>
          ))}
        </div>
      </PartyContext.Provider>
    </MotionConfig>
  );
}

export function useParty() {
  const ctx = useContext(PartyContext);
  if (!ctx) throw new Error("useParty: нет PartyProvider");
  return ctx;
}
