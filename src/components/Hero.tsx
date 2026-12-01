"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { FeltTree, Garland, Hills, Snow, Snowflake } from "./Decor";
import { Photo } from "./Photo";
import { site } from "@/data/site";
import { daysToNewYear, plural } from "@/lib/core";
import { useCatalog } from "@/lib/store";
import { useClientValue } from "@/lib/useClientValue";
import type { Item } from "@/lib/types";

const TILT = [-3, 2, -1.5, 2.5, -2, 1.5, -2.5, 1];

/** Заголовок из отдельных «пришитых» фетровых букв */
function FeltTitle({ lines }: { lines: { text: string; tone: "cream" | "orange" }[] }) {
  let index = 0;
  return (
    <h1 className="felt-title" aria-label={lines.map((l) => l.text).join(" ")}>
      {lines.map((line) => (
        <span key={line.text} className={`felt-title__line felt-title__line--${line.tone}`} aria-hidden="true">
          {line.text.split(" ").map((word, w) => (
            <span key={w} className="felt-title__word">
              {[...word].map((char, c) => {
                const i = index++;
                const tilt = TILT[i % TILT.length];
                return (
                  <motion.span
                    key={c}
                    className="felt-title__letter"
                    initial={{ y: -46, opacity: 0, rotate: tilt * 5, scale: 1.3 }}
                    animate={{ y: 0, opacity: 1, rotate: tilt, scale: 1 }}
                    whileHover={{ y: -6, rotate: -tilt, transition: { type: "spring", stiffness: 500, damping: 12 } }}
                    transition={{ type: "spring", stiffness: 420, damping: 17, delay: 0.5 + i * 0.038 }}
                  >
                    {char}
                  </motion.span>
                );
              })}
            </span>
          ))}
        </span>
      ))}
    </h1>
  );
}

function Stat({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <div className="stat">
      <dt>
        <span ref={ref}>{new Intl.NumberFormat("ru-RU").format(shown)}</span>
        {suffix}
      </dt>
      <dd>{label}</dd>
    </div>
  );
}

function Countdown() {
  const days = useClientValue<number | null>(daysToNewYear, null);
  if (days === null) return <div className="countdown countdown--empty" aria-hidden="true" />;
  return (
    <div className="countdown">
      <span className="countdown__string" aria-hidden="true" />
      <p className="countdown__tag">
        {days === 0 ? (
          <strong className="countdown__word">С Новым годом!</strong>
        ) : (
          <>
            <strong>{days}</strong>
            <span>
              {plural(days, ["день", "дня", "дней"])}
              <br />
              до Нового года
            </span>
          </>
        )}
      </p>
    </div>
  );
}

// Три лоскута с фото: глубина — насколько лоскут сдвигается за курсором и при прокрутке.
const patches = [
  { id: "main", depth: 14, lift: -40, delay: 0.25 },
  { id: "left", depth: 30, lift: -110, delay: 0.5 },
  { id: "right", depth: 22, lift: -75, delay: 0.65 },
] as const;

export function Hero() {
  const { items, settings } = useCatalog();
  const ref = useRef<HTMLElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 16 });
  const sy = useSpring(my, { stiffness: 60, damping: 16 });

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const treeY = useTransform(scrollYProgress, [0, 1], [0, 46]);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  // Фото первого экрана выбираются в админке; если карточку убрали — берём первые из каталога.
  const chosen = settings.showcase.map((id) => items.find((i) => i.id === id));
  const spare = items.filter((i) => i.image && !settings.showcase.includes(i.id));
  const photos = patches.map((_, i) => chosen[i] ?? spare.shift());

  return (
    <section className="hero felt" id="top" ref={ref} onPointerMove={onMove} aria-labelledby="hero-title">
      <Snow />
      <Garland />
      <Snowflake className="hero__flake hero__flake--a" />
      <Snowflake className="hero__flake hero__flake--b" />

      <div className="wrap hero__grid">
        <motion.div className="hero__copy" style={{ y: copyY }}>
          <div id="hero-title">
            <FeltTitle
              lines={[
                { text: "Сказка приедет", tone: "cream" },
                { text: "на ваш праздник", tone: "orange" },
              ]}
            />
          </div>
          <motion.p
            className="hero__lead"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.7, duration: 0.7 }}
          >
            Дед Мороз, Снегурочка и герои новогоднего каталога {site.season}. Выберите героев и
            программу — заявка уйдёт менеджеру в WhatsApp.
          </motion.p>
          <motion.div
            className="hero__actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.85, duration: 0.7 }}
          >
            <a className="btn btn--red" href="#heroes">
              Выбрать героев
            </a>
            <a className="btn btn--line" href="#builder">
              Собрать праздник
            </a>
          </motion.div>
          <motion.p
            className="hero__cities"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.1, duration: 0.8 }}
          >
            <svg viewBox="0 0 20 26" aria-hidden="true">
              <path d="M10 0a10 10 0 0 0-10 10c0 7 10 16 10 16s10-9 10-16A10 10 0 0 0 10 0Zm0 14a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z" />
            </svg>
            Работаем в Алматы и Шымкенте
          </motion.p>
        </motion.div>

        <div className="hero__stage">
          <Countdown />
          {patches.map((p, i) => {
            const item = photos[i];
            return item ? (
              <PatchPhoto key={p.id} patch={p} item={item} sx={sx} sy={sy} scroll={scrollYProgress} />
            ) : null;
          })}
        </div>
      </div>

      <div className="hero__ground">
        <motion.div className="hero__trees" style={{ y: treeY }}>
          <FeltTree className="hero__tree hero__tree--a" />
          <FeltTree className="hero__tree hero__tree--b" />
          <FeltTree className="hero__tree hero__tree--c" lights={false} />
        </motion.div>
        <Hills colors={["#cfe0e2", "#e9f0ee", "#fbf5e6"]} scroll={scrollYProgress} />
      </div>

      <div className="hero__band">
        <dl className="hero__stats wrap">
          {site.stats.map((s) => (
            <Stat key={s.label} {...s} />
          ))}
        </dl>
      </div>
    </section>
  );
}

function PatchPhoto({
  patch,
  item,
  sx,
  sy,
  scroll,
}: {
  patch: (typeof patches)[number];
  item: Item;
  sx: MotionValue<number>;
  sy: MotionValue<number>;
  scroll: MotionValue<number>;
}) {
  const x = useTransform(sx, (v) => v * -patch.depth);
  const y = useTransform<number, number>([sy, scroll], ([mouse, progress]) => mouse * -patch.depth + progress * patch.lift);
  return (
    <motion.div className={`patch patch--${patch.id}`} style={{ x, y }}>
      <motion.figure
        className="patch__inner"
        initial={{ opacity: 0, y: 60, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: patch.delay }}
      >
        <Photo src={item.image} alt={item.title} focus={item.focus} eager={patch.id === "main"} />
      </motion.figure>
    </motion.div>
  );
}
