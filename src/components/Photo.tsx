import { assetUrl } from "@/lib/core";

/**
 * Фото из каталога или загруженное в админке.
 * Обычный <img>: размеры задаёт рамка в CSS, а кадр — точка фокуса.
 */
export function Photo({
  src,
  alt,
  focus,
  className,
  eager = false,
}: {
  src: string;
  alt: string;
  focus?: string;
  className?: string;
  eager?: boolean;
}) {
  if (!src) return <span className={`photo-empty ${className ?? ""}`} aria-hidden="true" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={assetUrl(src)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      style={focus ? { objectPosition: focus } : undefined}
    />
  );
}
