import Link from "next/link";

import type { TopicGuide } from "@/lib/content/topic-guides";
import { HEALTH_NOTICE } from "@/lib/seo/llms";
import { getSiteUrl } from "@/lib/seo/site-url";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/seo/structured-data";

const h2 = "font-serif text-2xl font-semibold text-[#422347]";

/** Guia por assunto (item 64, lote 2): a resposta vem primeiro; depois as partes, a tabela, as perguntas e os links. */
export function TopicGuideView({ guide }: { guide: TopicGuide }) {
  const siteUrl = getSiteUrl();
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "pt-BR",
    dateModified: guide.updatedAt,
    mainEntity: guide.faq.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  };
  const breadcrumbLd = breadcrumbJsonLd(siteUrl, [
    { name: "Início", path: "/" },
    { name: "O que é terapia floral", path: "/terapia-floral" },
    { name: guide.title, path: `/guia/${guide.slug}` },
  ]);

  return (
    <main className="min-h-[70vh] bg-[#fffdf9] px-5 py-10 text-[#2f2231] lg:px-10 lg:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbLd) }} />
      <article className="mx-auto max-w-[820px]">
        <Link href="/terapia-floral" className="text-sm font-bold text-[#63326d]">
          ← O que é terapia floral
        </Link>

        <h1 className="mt-6 font-serif text-3xl font-semibold leading-tight text-[#422347] sm:text-5xl">{guide.title}</h1>

        <p className="mt-6 rounded-[20px] border border-[#eadfd9] bg-white p-5 text-lg leading-8" data-testid="resposta-curta">
          {guide.answer}
        </p>

        <Link href={guide.cta.path} className="mt-4 flex min-h-[48px] items-center justify-center rounded-full bg-[#55245f] px-6 text-base font-extrabold text-white sm:inline-flex">
          {guide.cta.label}
        </Link>

        {guide.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className={h2}>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="mt-3 leading-7">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        {guide.table ? (
          <section className="mt-10">
            <h2 className={h2}>{guide.table.caption}</h2>
            <div className="mt-4 overflow-x-auto rounded-[20px] border border-[#eadfd9] bg-white">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-[#f6eef3] text-[#422347]">
                  <tr>
                    {guide.table.head.map((cell, index) => (
                      <th key={index} scope="col" className="px-4 py-3 font-extrabold">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eadfd9]">
                  {guide.table.rows.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row" className="px-4 py-3 font-bold">
                        {row[0]}
                      </th>
                      <td className="px-4 py-3">{row[1]}</td>
                      <td className="px-4 py-3">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        <p role="note" className="mt-8 rounded-[20px] border border-amber-300 bg-amber-50 p-5 text-sm font-bold leading-6 text-amber-950">
          {HEALTH_NOTICE}
        </p>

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

        <p className="mt-10 border-t border-[#eadfd9] pt-4 text-xs text-[#8a7886]">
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
