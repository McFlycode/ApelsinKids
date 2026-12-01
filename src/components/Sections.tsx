"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { FeltTree, Hills, Snow } from "./Decor";
import { useParty } from "./PartyProvider";
import { Photo } from "./Photo";
import { SectionHead } from "./SectionHead";
import logo from "@/assets/logo.png";
import { site } from "@/data/site";
import { assetUrl, isWhatsappNumber, plural, priceSummary } from "@/lib/core";
import { useCatalog } from "@/lib/store";

/* ───────── Лента поводов: наклоняется вслед за скоростью прокрутки ───────── */

export function Occasions() {
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 80, damping: 24 });
  const skewX = useTransform(velocity, [-2400, 0, 2400], [10, 0, -10], { clamp: true });

  const row = (hidden: boolean) => (
    <ul className="ribbon__row" aria-hidden={hidden || undefined}>
      {site.occasions.map((o) => (
        <li key={o}>{o}</li>
      ))}
    </ul>
  );
  return (
    <div className="ribbon" aria-label="Куда приезжают герои">
      <motion.div style={{ skewX }}>
        <div className="ribbon__track">
          {row(false)}
          {row(true)}
        </div>
      </motion.div>
    </div>
  );
}

/* ───────── Три шага: нитка прошивает путь от выбора до брони ───────── */

const steps = [
  {
    title: "Выберите героев",
    text: "Добавьте героев, шоу и дополнения в праздник. Не знаете, кого позвать, — оставьте список пустым.",
  },
  {
    title: "Отправьте заявку в WhatsApp",
    text: "Сайт соберёт текст с городом, датой и составом. Вы проверяете его и отправляете менеджеру сами.",
  },
  {
    title: "Подтвердите дату",
    text: "Менеджер ответит, свободна ли дата, назовёт итоговую стоимость и условия брони.",
  },
];

export function Steps() {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  return (
    <section className="steps felt pinked" id="steps" aria-labelledby="steps-title">
      <div className="wrap">
        <SectionHead id="steps-title" title="От выбора до брони — три шага" light />
        <ol className="steps__list" ref={ref}>
          <svg className="steps__thread" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <mask id="thread-mask">
                <motion.path
                  d="M20,30 C180,-10 300,70 500,30 S820,-10 980,30"
                  stroke="#fff"
                  strokeWidth="10"
                  fill="none"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: inView ? 1 : 0 }}
                  transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay: 0.2 }}
                />
              </mask>
            </defs>
            <path d="M20,30 C180,-10 300,70 500,30 S820,-10 980,30" mask="url(#thread-mask)" />
          </svg>
          {steps.map((s, i) => (
            <motion.li
              key={s.title}
              className="step"
              initial={{ opacity: 0, y: 30 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ type: "spring", stiffness: 160, damping: 18, delay: 0.3 + i * 0.55 }}
            >
              <motion.span
                className="step__button"
                aria-hidden="true"
                initial={{ scale: 0, rotate: -90 }}
                animate={inView ? { scale: 1, rotate: 0 } : {}}
                whileHover={{ rotate: 14, scale: 1.08 }}
                transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.3 + i * 0.55 }}
              >
                {i + 1}
              </motion.span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────── Галерея ───────── */

export function Gallery() {
  const { settings } = useCatalog();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [3.5, -1.5]);
  return (
    <section className="gallery felt pinked" aria-labelledby="gallery-title">
      <div className="wrap gallery__grid">
        <div>
          <SectionHead id="gallery-title" title="Так герои выглядят вживую" light>
            <p>
              Снимки с наших праздников — без студийного фона. Больше фотографий и видео смотрите
              в Instagram.
            </p>
          </SectionHead>
          <div className="gallery__links">
            {settings.instagram.map((i) => (
              <a key={i.href} className="btn btn--line" href={i.href} target="_blank" rel="noopener noreferrer">
                {i.label}
              </a>
            ))}
          </div>
        </div>
        <motion.div className="gallery__frame" ref={ref} style={{ rotate }}>
          <div className="gallery__clip">
            <motion.div className="gallery__img" style={{ y }}>
              <Photo
                src="/heroes/gallery.webp"
                alt="Коллаж из фотографий с новогодних праздников Апельсин Kids"
              />
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ───────── Вопросы ───────── */

export function Faq() {
  const { settings } = useCatalog();
  const [open, setOpen] = useState<number | null>(0);
  if (!settings.faq.length) return <div className="faq faq--empty" id="faq" />;
  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <div className="wrap faq__grid">
        <SectionHead id="faq-title" title="Что спрашивают перед заказом">
          <p>
            Не нашли ответ — напишите в WhatsApp или позвоните:{" "}
            <a href={`tel:+${settings.whatsapp}`}>{settings.phoneDisplay}</a>.
          </p>
        </SectionHead>
        <div className="faq__list">
          {settings.faq.map((item, i) => {
            const isOpen = open === i;
            return (
              <motion.div
                key={`${i}-${item.question}`}
                className={`faq__item${isOpen ? " is-open" : ""}`}
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ type: "spring", stiffness: 180, damping: 22, delay: i * 0.06 }}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span>{item.question}</span>
                    <span className="faq__sign" aria-hidden="true" />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-${i}`}
                      className="faq__answer"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: [0.3, 0, 0.2, 1] }}
                    >
                      <p>{item.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────── Подвал ───────── */

export function Footer() {
  const { settings } = useCatalog();
  return (
    <footer className="footer felt" id="contacts">
      <div className="footer__hills">
        <FeltTree className="footer__tree footer__tree--a" />
        <FeltTree className="footer__tree footer__tree--b" lights={false} />
        <Hills colors={["#134f5a", "#0f4a54", "#0a353d"]} />
      </div>
      <Snow density={36} />
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <span className="logo-patch logo-patch--big">
            <Image src={logo} alt="Апельсин Kids" />
          </span>
          <p className="script">Создаём детство, полное волшебства!</p>
        </div>
        <div className="footer__col">
          <h2>Связаться</h2>
          <a className="footer__phone" href={`tel:+${settings.whatsapp}`}>
            {settings.phoneDisplay}
          </a>
          {isWhatsappNumber(settings.whatsapp) && (
            <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer">
              Написать в WhatsApp
            </a>
          )}
        </div>
        <div className="footer__col">
          <h2>Instagram</h2>
          {settings.instagram.map((i) => (
            <a key={i.href} href={i.href} target="_blank" rel="noopener noreferrer">
              {i.label}
            </a>
          ))}
        </div>
        <div className="footer__col">
          <h2>Города</h2>
          {site.cities.map((c) => (
            <p key={c}>{c}</p>
          ))}
        </div>
      </div>
      <p className="footer__legal wrap">
        <span>© 2026 Апельсин Kids. Новогодний каталог {site.season}.</span>
        <a href={assetUrl("/admin/")}>Вход для сотрудников</a>
      </p>
    </footer>
  );
}

/* ───────── Плавающая плашка праздника ───────── */

export function PartyBar() {
  const { items } = useParty();
  const [builderVisible, setBuilderVisible] = useState(false);

  useEffect(() => {
    const el = document.getElementById("builder");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBuilderVisible(e.isIntersecting), { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const show = items.length > 0 && !builderVisible;
  return (
    <AnimatePresence>
      {show && (
        <motion.a
          href="#builder"
          className="party-bar"
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
        >
          <motion.span
            key={items.length}
            className="party-bar__count"
            initial={{ scale: 1.5, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 15 }}
          >
            {items.length}
          </motion.span>
          <span className="party-bar__text">
            <strong>
              {items.length} {plural(items.length, ["позиция", "позиции", "позиций"])} в празднике
            </strong>
            <span>{priceSummary(items)}</span>
          </span>
          <span className="party-bar__go">Оформить</span>
        </motion.a>
      )}
    </AnimatePresence>
  );
}
