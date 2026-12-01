// Модель данных сайта. Всё, что здесь описано, редактируется в админке.

/** Как раздел выглядит на сайте */
export type SectionKind =
  /** Витрина с вариантами одного героя (Дед Мороз в разных костюмах) */
  | "spotlight"
  /** Карточки с фото */
  | "cards"
  /** Список программ во вкладках */
  | "list";

export type Section = {
  id: string;
  title: string;
  hint: string;
  kind: SectionKind;
  /** Что входит в каждую позицию раздела */
  includes: string[];
  /** В заявке только одна позиция из раздела: новая заменяет прежнюю */
  exclusive: boolean;
  hidden: boolean;
  position: number;
};

export type Item = {
  id: string;
  section: string;
  title: string;
  desc: string;
  /** null — цена по запросу */
  price: number | null;
  /** Подпись под ценой: «60 минут», «за программу» */
  unit: string;
  /** Путь внутри сайта (/heroes/…) или полный адрес загруженного фото */
  image: string;
  /** Какая часть фото остаётся в кадре: «50% 20%» */
  focus: string;
  includes: string[];
  /** Сколько героев приходит; null — не показывать */
  cast: number | null;
  /** Карточка на две колонки — для групповых фото */
  wide: boolean;
  /** Для витрины: короткое имя варианта («Красный») и цвета */
  variant: string;
  swatch: string;
  felt: string;
  hidden: boolean;
  position: number;
};

/** Занятое время в календаре */
export type Slot = {
  id: string;
  /** ГГГГ-ММ-ДД */
  day: string;
  /** ЧЧ:ММ; пусто, если занят весь день */
  from: string;
  to: string;
  allDay: boolean;
  /** Пусто — оба города */
  city: string;
  /** Заметка для сотрудников. На сайт не попадает. */
  note: string;
};

export type Faq = { question: string; answer: string };
export type Social = { label: string; href: string; city: string };

export type Settings = {
  /** Номер WhatsApp цифрами, с кодом страны: 77071050005 */
  whatsapp: string;
  phoneDisplay: string;
  instagram: Social[];
  /** Три карточки, фото которых стоят на первом экране */
  showcase: string[];
  faq: Faq[];
};

export type Snapshot = {
  sections: Section[];
  items: Item[];
  slots: Slot[];
  settings: Settings;
};

export const blankSection: Section = {
  id: "",
  title: "",
  hint: "",
  kind: "list",
  includes: [],
  exclusive: false,
  hidden: false,
  position: 0,
};

export const blankItem: Item = {
  id: "",
  section: "",
  title: "",
  desc: "",
  price: null,
  unit: "",
  image: "",
  focus: "50% 30%",
  includes: [],
  cast: null,
  wide: false,
  variant: "",
  swatch: "#c8242b",
  felt: "#9c1f2a",
  hidden: false,
  position: 0,
};

export const KIND_LABEL: Record<SectionKind, string> = {
  cards: "Карточки с фото",
  list: "Список программ",
  spotlight: "Витрина с вариантами",
};
