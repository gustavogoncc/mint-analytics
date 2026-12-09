import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { saveOpeningBalance } from "@/app/actions/finance";

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const profile = await prisma.userProfile.findUnique({ where: { id: user.id } });
  const isoDate = profile?.openingBalanceDate ? profile.openingBalanceDate.toISOString().slice(0,10) : new Date().toISOString().slice(0,10);
  return <><header className="topbar"><div className="breadcrumb">Início / <strong>Configurações</strong></div></header><div className="content"><div className="page-heading"><div><p className="eyebrow">Sua conta</p><h1>Configurações</h1><p>Defina os valores de partida para seu acompanhamento financeiro.</p></div></div><section className="section-card settings-panel"><div className="section-header"><h2>Saldo inicial</h2></div><p className="settings-description">Informe quanto você tinha na data escolhida. O Mint soma a partir daí apenas movimentações concluídas nessa data ou depois.</p><form action={saveOpeningBalance} className="stack-form"><label className="field">Saldo na data<input name="openingBalance" inputMode="decimal" required defaultValue={profile?.openingBalance.toString() ?? "0,00"} placeholder="0,00"/></label><label className="field">Data de referência<input name="openingBalanceDate" type="date" required defaultValue={isoDate}/></label><button className="primary-button">Salvar saldo inicial</button></form><div className="settings-description">Moeda: Real brasileiro (BRL) · Fuso: America/Recife</div></section></div></>;
}
