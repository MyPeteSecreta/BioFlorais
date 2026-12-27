"use client";

/**
 * Link da criadora (?cupom=CODIGO, 27/12): guarda o código neste navegador para o checkout aplicar sozinho
 * (src/lib/partners/creator-link.ts). Não mexe na URL nem no conteúdo da página. Fora do admin e do B2B.
 */

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { captureCreatorLink } from "@/lib/partners/creator-link";

export default function CreatorLinkCatcher() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/b2b")) return;

    try {
      captureCreatorLink(window.localStorage, window.location.search);
    } catch {
      // sem localStorage: a compra segue normal, só sem o cupom automático
    }
  }, [pathname]);

  return null;
}
