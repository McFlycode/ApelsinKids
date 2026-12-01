"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Snow, Snowflake } from "./Decor";
import { useParty } from "./PartyProvider";
import { Photo } from "./Photo";
import { SectionHead } from "./SectionHead";
import { castLabel, darken, formatPrice, plural } from "@/lib/core";
import { useCatalog } from "@/lib/store";
import type { Item, Section } from "@/lib/types";

/* ───────── Кнопка «В праздник» ───────── */

function AddButtonView({
  active,
  title,
  tone = "red",
  onClick,
}: {
  active: boolean;
  title: string;
  tone?: "red" | "cream";
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      className={`add add--${tone}${active ? " is-on" : ""}`}
      aria-pressed={active}
      aria-label={`В праздник: ${title}`}
      onClick={onClick}
      tabIndex={onClick ? undefined : -1}
    >
      <span className="add__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <AnimatePresence mode="wait" initial={false}>
            {active ? (
              <motion.path
                key="check"
                d="M5 12.5 10 17.5 19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                exit={{ pathLength: 0 }}
                transition={{ duration: 0.28 }}
              />
            ) : (
              <motion.path
                key="plus"
                d="M12 5v14M5 12h14"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                exit={{ pathLength: 0 }}
                transition={{ duration: 0.2 }}
              />
            )}
          </AnimatePresence>
        </svg>
        <AnimatePresence>
          {active && (
            <motion.span
              className="add__ring"
              initial={{ rotate: -120, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: "spring", stiffness: 200, damping: 14 }}
            />
          )}
        </AnimatePresence>
      </span>
      <span className="add__label">{active ? "В празднике" : "В праздник"}</span>
    </button>
  );
}

function AddButton({ item, tone }: { item: Item; tone?: "red" | "cream" }) {
  const { has, toggle } = useParty();
  return (
    <AddButtonView
      active={has(item.id)}
      title={item.title}
      tone={tone}
      onClick={(e) => toggle(item.id, e.currentTarget)}
    />
  );
}

/** В предпросмотре админки кнопка нарисована, но ничего не добавляет. */
const Add = ({ item, tone, preview }: { item: Item; tone?: "red" | "cream"; preview?: boolean }) =>
  preview ? <AddButtonView active={false} title={item.title} tone={tone} /> : <AddButton item={item} tone={tone} />;

function Price({ item, light = false, from = true }: { item: Item; light?: boolean; from?: boolean }) {
  return (
    <p className={`price${light ? " price--light" : ""}`}>
      {item.price === null ? (
        "По запросу"
      ) : (
        <>
          {from && <span className="price__from">от </span>}
          {formatPrice(item.price)}
        </>
      )}
      {item.unit && <small>{item.unit}</small>}
    </p>
  );
}

/* ───────── Витрина: один герой в нескольких костюмах ───────── */

export function Spotlight({ section, items, preview }: { section: Section; items: Item[]; preview?: boolean }) {
  const [picked, setPicked] = useState("");
  const variant = items.find((v) => v.id === picked) ?? items[0];
  if (!variant) return null;

  return (
    <div
      className="frost felt"
      style={{ "--felt": variant.felt, "--felt-deep": darken(variant.felt) } as React.CSSProperties}
    >
      {!preview && <Snow density={40} />}
      <Snowflake className="frost__flake" />

      <div className="frost__photo">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.figure
            key={variant.id}
            className="frost__frame"
            initial={{ opacity: 0, rotate: -7, scale: 0.92, x: -30 }}
            animate={{ opacity: 1, rotate: -2, scale: 1, x: 0 }}
            exit={{ opacity: 0, rotate: 4, scale: 0.94, x: 30 }}
            transition={{ type: "spring", stiffness: 140, damping: 17 }}
          >
            <Photo src={variant.image} alt={variant.title} focus={variant.focus} />
          </motion.figure>
        </AnimatePresence>
      </div>

      <div className="frost__copy">
        <h3 className="frost__title">{section.title}</h3>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={variant.id}
            className="frost__desc"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            {variant.desc}
          </motion.p>
        </AnimatePresence>

        {items.length > 1 && (
          <fieldset className="swatches">
            <legend>{section.hint || "Варианты"}</legend>
            {items.map((v) => (
              <label key={v.id} className={`swatch${v.id === variant.id ? " is-on" : ""}`}>
                <input
                  type="radio"
                  name={`spotlight-${section.id}`}
                  value={v.id}
                  checked={v.id === variant.id}
                  onChange={() => setPicked(v.id)}
                />
                <span className="swatch__dot" style={{ background: v.swatch }}>
                  {v.id === variant.id && (
                    <motion.span
                      layoutId={`swatch-ring-${section.id}`}
                      className="swatch__ring"
                      transition={{ type: "spring", stiffness: 380, damping: 26 }}
                    />
                  )}
                </span>
                <span className="swatch__name">{v.variant || v.title}</span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="frost__buy">
          <Price item={{ ...variant, unit: [variant.unit, variant.cast && castLabel(variant.cast)].filter(Boolean).join(", ") }} light />
          <Add item={variant} tone="cream" preview={preview} />
        </div>
      </div>
    </div>
  );
}

/* ───────── Карточка героя ───────── */

/** Карточка слегка наклоняется вслед за курсором, как лоскут, который приподняли за край. */
function Tilt({ children }: { children: React.ReactNode }) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const sx = useSpring(rx, { stiffness: 220, damping: 20 });
  const sy = useSpring(ry, { stiffness: 220, damping: 20 });
  return (
    <motion.div
      className="hero-card__sheet"
      style={{ rotateX: sx, rotateY: sy, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
        rx.set(((e.clientY - r.top) / r.height - 0.5) * -7);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function HeroCard({ item, index = 0, preview }: { item: Item; index?: number; preview?: boolean }) {
  const delay = (index % 4) * 0.07;
  return (
    <motion.article
      layout={!preview}
      className={`hero-card${item.wide ? " hero-card--wide" : ""}`}
      initial={preview ? false : { opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{
        opacity: { duration: 0.45, delay },
        y: { type: "spring", stiffness: 170, damping: 20, delay },
        scale: { duration: 0.2 },
        layout: { type: "spring", stiffness: 260, damping: 30 },
      }}
    >
      <Tilt>
        <div className="hero-card__photo">
          <Photo src={item.image} alt={item.title} focus={item.focus} />
          {item.cast ? <span className="hero-card__cast">{castLabel(item.cast)}</span> : null}
        </div>
        <div className="hero-card__body">
          <h3>{item.title}</h3>
          <p>{item.desc}</p>
          <div className="hero-card__foot">
            <Price item={item} />
            <Add item={item} preview={preview} />
          </div>
        </div>
      </Tilt>
    </motion.article>
  );
}

/* ───────── Секция героев ───────── */

const filters = [
  { id: "all", label: "Все герои", test: () => true },
  { id: "solo", label: "Один герой", test: (h: Item) => h.cast === 1 },
  { id: "duo", label: "Дуэты", test: (h: Item) => h.cast === 2 },
  { id: "team", label: "Компании", test: (h: Item) => (h.cast ?? 0) > 2 },
] as const;

export function HeroesSection() {
  const { sections, items, inSection } = useCatalog();
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");

  const spotlights = sections.filter((s) => s.kind === "spotlight");
  const boards = sections.filter((s) => s.kind === "cards");
  const cardIds = new Set(boards.map((s) => s.id));
  const cards = items.filter((i) => cardIds.has(i.section));
  const total = cards.length + spotlights.reduce((n, s) => n + inSection(s.id).length, 0);

  // Фильтр по числу героев показываем, только если им есть что разделять.
  const usable = filters.filter((f) => f.id === "all" || cards.some(f.test));
  const active = usable.find((f) => f.id === filter) ?? usable[0];

  if (!spotlights.length && !boards.length) return null;

  return (
    <section className="heroes" id="heroes" aria-labelledby="heroes-title">
      <div className="wrap">
        <SectionHead id="heroes-title" title="Кто придёт на праздник">
          <p>
            {total} {plural(total, ["образ", "образа", "образов"])} из новогоднего каталога. Герои
            ведут программу час: игры, танцы, хоровод и фотографии. В цену уже включён новогодний
            тариф.
          </p>
        </SectionHead>

        {spotlights.map((s) => (
          <Spotlight key={s.id} section={s} items={inSection(s.id)} />
        ))}

        {usable.length > 2 && (
          <div className="chips" role="group" aria-label="Сколько героев">
            {usable.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip${f.id === active.id ? " is-on" : ""}`}
                aria-pressed={f.id === active.id}
                onClick={() => setFilter(f.id)}
              >
                {f.id === active.id && (
                  <motion.span
                    layoutId="chip-pill"
                    className="chip__pill"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        )}

        {boards.map((s) => {
          const list = inSection(s.id).filter(active.test);
          if (!list.length) return null;
          return (
            <div key={s.id} className="board-group">
              {boards.length > 1 && (
                <header className="board-group__head">
                  <h3>{s.title}</h3>
                  {s.hint && <p>{s.hint}</p>}
                </header>
              )}
              <div className="board">
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((item, i) => (
                    <HeroCard key={item.id} item={item} index={i} />
                  ))}
                </AnimatePresence>
              </div>
            </div>
          );
        })}

        <motion.aside
          className="ask felt"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ type: "spring", stiffness: 150, damping: 20 }}
        >
          <div>
            <h3>Не нашли своего героя?</h3>
            <p>В костюмерной больше 300 образов. Напишите, кого ждут дети, — подберём.</p>
          </div>
          <a className="btn btn--cream" href="#builder">
            Спросить менеджера
          </a>
        </motion.aside>
      </div>
    </section>
  );
}

/* ───────── Программы ───────── */

export function ProgramRow({ item, extra, preview }: { item: Item; extra: string[]; preview?: boolean }) {
  const [open, setOpen] = useState(false);
  const includes = [...item.includes, ...extra];
  return (
    <>
      <Photo className="prog__img" src={item.image} alt="" focus={item.focus} />
      <div className="prog__body">
        <h3>{item.title}</h3>
        <p>{item.desc}</p>
        {includes.length > 0 && (
          <div className="prog__more">
            <button
              type="button"
              className={`prog__toggle${open ? " is-open" : ""}`}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              Что входит
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.3, 0, 0.2, 1] }}
                >
                  {includes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="prog__side">
        <Price item={item} from={false} />
        <Add item={item} preview={preview} />
      </div>
    </>
  );
}

export function ProgramsSection() {
  const { sections, inSection } = useCatalog();
  const groups = sections.filter((s) => s.kind === "list");
  const [picked, setPicked] = useState("");
  const group = groups.find((g) => g.id === picked) ?? groups[0];
  if (!group) return null;
  const list = inSection(group.id);

  return (
    <section className="programs felt pinked" id="programs" aria-labelledby="programs-title">
      <div className="wrap">
        <SectionHead id="programs-title" title="Программы и шоу к героям" light>
          <p>
            Готовые праздники, спектакли и дополнения из сезонного предложения. Цены обычные, без
            новогодней надбавки.
          </p>
        </SectionHead>

        <div className="tabs" role="group" aria-label="Вид программы">
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`tab${g.id === group.id ? " is-on" : ""}`}
              aria-pressed={g.id === group.id}
              onClick={() => setPicked(g.id)}
            >
              {g.id === group.id && (
                <motion.span
                  layoutId="tab-pill"
                  className="tab__pill"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span>{g.title}</span>
              <span className="tab__count">{inSection(g.id).length}</span>
            </button>
          ))}
        </div>
        <p className="tabs__hint">{group.hint}</p>

        <AnimatePresence mode="wait" initial={false}>
          <motion.ul
            key={group.id}
            className="prog-list"
            initial="hidden"
            animate="shown"
            exit="hidden"
            variants={{
              hidden: { opacity: 0, transition: { duration: 0.15 } },
              shown: { opacity: 1, transition: { staggerChildren: 0.045 } },
            }}
          >
            {list.map((item) => (
              <motion.li
                key={item.id}
                className="prog"
                variants={{
                  hidden: { opacity: 0, y: 18 },
                  shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 220, damping: 22 } },
                }}
              >
                <ProgramRow item={item} extra={group.includes} />
              </motion.li>
            ))}
          </motion.ul>
        </AnimatePresence>
      </div>
    </section>
  );
}
