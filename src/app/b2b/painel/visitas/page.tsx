import Link from "next/link";

import VisitsScreen from "@/components/b2b/VisitsScreen";
import { requireResponsiblePage } from "@/lib/b2b/current-responsible";
import { loadDemoState } from "@/lib/b2b/demo";
import { getAppSqlRunner, listOwnedClients } from "@/lib/b2b/ownership";
import { ensureReferralCode, partnersPath } from "@/lib/b2b/partners";
import { listVisits, visitsReady } from "@/lib/b2b/visits";
import { todaySaoPaulo } from "@/lib/b2b/visits-view";
import { getSiteUrl } from "@/lib/seo/site-url";

export const dynamic = "force-dynamic";

/** Visitas do vendedor (item 44): lançar em poucos toques e ver o que falta enviar, quem chamar e quando voltar. */
export default async function VisitsPage() {
  const responsible = await requireResponsiblePage();
  const run = getAppSqlRunner();
  const demo = await loadDemoState(run, responsible.id);
  const ready = !demo.isDemo && (await visitsReady(run));

  if (!ready) {
    return (
      <main className="mx-auto max-w-[640px] px-5 py-10">
        <h1 className="font-serif text-3xl font-semibold text-[#55245f]">Visitas</h1>
        <p role="status" className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-amber-950">
          {demo.isDemo ? "As visitas ficam disponíveis depois do cadastro." : "As visitas ainda não foram ativadas. Avise o administrador."}
        </p>
        <Link href="/b2b/painel" className="mt-6 inline-block text-sm font-bold text-[#63326d] underline underline-offset-4">
          Voltar ao início
        </Link>
      </main>
    );
  }

  const [clients, visits, referralCode] = await Promise.all([
    listOwnedClients(run, responsible.id),
    listVisits(run, responsible.id),
    ensureReferralCode(run, responsible.id),
  ]);

  return (
    <main className="mx-auto max-w-[640px] px-4 py-8" data-testid="visitas">
      <h1 className="font-serif text-3xl font-semibold text-[#55245f]">Visitas</h1>
      <VisitsScreen
        clients={clients.map((client) => ({ id: client.id, name: client.displayName, contactName: client.contactName, phone: client.phone }))}
        visits={visits}
        today={todaySaoPaulo()}
        catalogUrl={referralCode ? `${getSiteUrl()}${partnersPath(referralCode)}` : null}
      />
    </main>
  );
}
