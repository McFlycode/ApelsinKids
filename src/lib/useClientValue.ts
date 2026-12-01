import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Значение, которое известно только в браузере (сегодняшняя дата и т. п.).
 * На сервере и при гидратации возвращает `server`, затем — результат `get`.
 * `get` должен возвращать примитив, иначе React будет перерисовывать без конца.
 */
export function useClientValue<T extends string | number | boolean | null | undefined>(
  get: () => T,
  server: T,
): T {
  return useSyncExternalStore(subscribe, get, () => server);
}
