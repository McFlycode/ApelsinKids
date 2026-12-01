"use client";

import { createContext, useContext } from "react";

export type Admin = {
  /**
   * Выполняет сохранение: блокирует кнопки, показывает итог внизу экрана.
   * Возвращает true, если всё получилось.
   */
  run: (task: () => Promise<unknown>, done?: string) => Promise<boolean>;
  busy: boolean;
};

export const AdminContext = createContext<Admin | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin: нет AdminContext");
  return ctx;
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Что-то пошло не так. Попробуйте ещё раз.";

/** Текст в строки: одна строка — один пункт списка. */
export const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
