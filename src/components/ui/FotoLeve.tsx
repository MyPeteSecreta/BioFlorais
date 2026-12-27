import Image from "next/image";

/**
 * Miniatura leve para a compra (sacola, checkout, sugestões, combos): usa o redutor de fotos do Next,
 * como a página de produto (ProductGallery), em vez da foto original (até ~2,4 MB por floral adulto).
 * O navegador recebe só o tamanho exibido (1x e 2x), em WebP. GER-2618 item 1 (26/12).
 * Caminho que não é do próprio site (http..., //..., data:) segue sem redutor, como antes.
 */
export function fotoLocal(src: string): boolean {
  return src.startsWith("/") && !src.startsWith("//");
}

export default function FotoLeve({
  src,
  alt,
  size,
  className,
  loading,
}: {
  src: string;
  alt: string;
  /** Lado maior exibido, em px (a caixa da miniatura). */
  size: number;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      unoptimized={!fotoLocal(src)}
      loading={loading}
      className={className}
    />
  );
}
