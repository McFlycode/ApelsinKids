"use client";

import { useRef } from "react";
import { motion, useInView } from "motion/react";

/** Заголовок секции: слова по очереди «выкатываются» из-под кромки, когда секция входит в экран. */
export function SectionHead({
  id,
  title,
  light = false,
  children,
}: {
  id: string;
  title: string;
  light?: boolean;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: true, margin: "-70px" });
  return (
    <header className={`section-head${light ? " section-head--light" : ""}`}>
      <h2 id={id} ref={ref} aria-label={title}>
        {title.split(" ").map((word, i) => (
          <span key={i} className="reveal" aria-hidden="true">
            <motion.span
              className="reveal__word"
              initial={{ y: "105%", rotate: 5 }}
              animate={inView ? { y: 0, rotate: 0 } : undefined}
              transition={{ type: "spring", stiffness: 150, damping: 21, delay: i * 0.07 }}
            >
              {word}
            </motion.span>{" "}
          </span>
        ))}
      </h2>
      {children && (
        <motion.div
          className="section-head__lead"
          initial={{ opacity: 0, y: 14 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={{ duration: 0.6, delay: 0.25 }}
        >
          {children}
        </motion.div>
      )}
    </header>
  );
}
