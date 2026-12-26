import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { findGuide, GUIDES } from "@/lib/content/guides";
import { findTopicGuide, TOPIC_GUIDES } from "@/lib/content/topic-guides";
import { getSiteUrl } from "@/lib/seo/site-url";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/seo/structured-data";

import { TopicGuideView } from "./topic-view";

export const dynamicParams = false;

export function generateStaticParams() {
  return [...GUIDES, ...TOPIC_GUIDES].map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const guide = findGuide(slug) ?? findTopicGuide(slug);

  if (!guide) return {};

  return {
    title: `${guide.title} | Bio Florais`,
    description: guide.description,
    alternates: { canonical: `/guia/${guide.slug}` },
    openGraph: { title: guide.title, description: guide.description, type: "article", images: [{ url: "/og/og-adulto.jpg", alt: "image" in guide ? guide.image.alt : guide.title }] },
  };
}

const h2 = "font-serif text-2xl font-semibold text-[#422347]";

/** Guia de produto (item 64): a resposta vem primeiro; o resto é ficha, rótulo, perguntas e links. */
export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const topic = findTopicGuide(slug);

  if (topic) return <TopicGuideView guide={topic} />;

  const guide = findGuide(slug);

  if (!guide) notFound();

  const siteUrl = getSiteUrl();
  // Guias Pet: o rótulo diz só "Uso veterinário."; o aviso do veterinário fica junto, no mesmo formato discreto.
  const vetNote = guide.labelNotice.startsWith("Uso veterinário") && !/veterinária/.test(guide.labelNotice) ? " Não substitui o veterinário." : "";
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "pt-BR",
    dateModified: guide.updatedAt,
    mainEntity: guide.faq.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  };
  const breadcrumbLd = breadcrumbJsonLd(siteUrl, [
    { name: "Início", path: "/" },
    { name: "Linha Adulto", path: "/linha/adulto" },
    { name: guide.title, path: `/guia/${guide.slug}` },
  ]);

  return (
    <main className="min-h-[70vh] bg-[#fffdf9] px-5 py-10 text-[#2f2231] lg:px-10 lg:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbLd) }} />
      <article className="mx-auto max-w-[820px]">
        <Link href={`/produto/${guide.productSlug}`} className="text-sm font-bold text-[#63326d]">
          ← Voltar ao produto
        </Link>

        <h1 className="mt-6 font-serif text-3xl font-semibold leading-tight text-[#422347] sm:text-5xl">{guide.title}</h1>

        <p className="mt-6 rounded-[20px] border border-[#eadfd9] bg-white p-5 text-lg leading-8" data-testid="resposta-curta">
          {guide.answer}
        </p>

        <div className="mt-8 grid items-start gap-6 sm:grid-cols-[320px_1fr]">
          <Image
            src={guide.image.src}
            alt={guide.image.alt}
            width={guide.image.width}
            height={guide.image.height}
            sizes="(max-width: 640px) 100vw, 320px"
            priority
            className="mx-auto h-auto w-full max-w-[360px] rounded-2xl"
          />
          <div>
            <dl className="divide-y divide-[#eadfd9] rounded-[20px] border border-[#eadfd9] bg-white px-5">
              {guide.facts.map((fact) => (
                <div key={fact.label} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-[#746471]">{fact.label}</dt>
                  <dd className="text-right font-bold">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <Link href={`/produto/${guide.productSlug}`} className="mt-4 flex min-h-[48px] items-center justify-center rounded-full bg-[#55245f] px-6 text-base font-extrabold text-white">
              Ver preço e comprar
            </Link>
          </div>
        </div>

        <section className="mt-10">
          <h2 className={h2}>Como usar, conforme o rótulo</h2>
          <p className="mt-3 leading-7">{guide.howToUse}</p>
        </section>

        <section className="mt-8">
          <h2 className={h2}>Composição</h2>
          <p className="mt-3 leading-7">{guide.ingredients ?? "Leia a composição completa no rótulo do frasco antes de usar."}</p>
        </section>

        <section className="mt-10">
          <h2 className={h2}>Perguntas frequentes</h2>
          <div className="mt-4 space-y-5">
            {guide.faq.map((item) => (
              <div key={item.question}>
                <h3 className="text-lg font-extrabold text-[#422347]">{item.question}</h3>
                <p className="mt-1 leading-7">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className={h2}>Veja também</h2>
          <ul className="mt-3 space-y-2">
            {guide.related.map((item) => (
              <li key={item.path}>
                <Link href={item.path} className="font-bold text-[#63326d] underline underline-offset-4">
                  {item.label}
                </Link>
                <span className="text-[#746471]">: {item.about}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-10 text-xs leading-5 text-[#8a7886]" data-testid="aviso-rotulo">
          No rótulo: {guide.labelNotice}
          {vetNote}
        </p>

        <p className="mt-4 border-t border-[#eadfd9] pt-4 text-xs text-[#8a7886]">
          Texto da equipe Bio Florais, atualizado em {guide.updatedAt.split("-").reverse().join("/")}. Dúvidas:{" "}
          <a href="https://wa.me/552139553713" className="font-bold underline">
            WhatsApp (21) 3955-3713
          </a>
          .
        </p>
      </article>
    </main>
  );
}
