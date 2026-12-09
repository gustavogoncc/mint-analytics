import Link from "next/link";
import { CalendarDays, CircleHelp, Plus, Wallet, TrendingDown, TrendingUp, ChartNoAxesCombined } from "lucide-react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SetupBanner } from "@/components/setup-banner";

function currentMonth() {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Recife" }).format(new Date());
}

export default async function DashboardPage() {
  await connection();
  const localPreview = process.env.NODE_ENV === "development" && process.env.MINT_PREVIEW_MODE === "true";
  let balance = "—", income = "—", expenses = "—", recent: {id:string;description:string;date:Date;amount:{toString():string};type:string;status:string}[] = [];
  if (!localPreview) {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login");
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const profile = await prisma.userProfile.findUnique({ where: { id: user.id } });
    const allPaid = await prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", ...(profile?.openingBalanceDate ? { date: { gte: profile.openingBalanceDate } } : {}) }, select: { amount: true, type: true } });
    const monthTx = await prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", date: { gte: start, lt: next } }, select: { amount: true, type: true } });
    recent = await prisma.transaction.findMany({ where: { userId: user.id, status: { not: "CANCELED" } }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 5, select: { id: true, description: true, date: true, amount: true, type: true, status: true } });
    const signedTotal = allPaid.reduce((n, t) => n + (t.type === "INCOME" ? Number(t.amount.toString()) : -Number(t.amount.toString())), 0);
    const opened = profile?.openingBalanceDate ? Number(profile.openingBalance.toString()) : 0;
    balance = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(opened + signedTotal);
    income = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(monthTx.filter(t=>t.type === "INCOME").reduce((n,t)=>n+Number(t.amount.toString()),0));
    expenses = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(monthTx.filter(t=>t.type === "EXPENSE").reduce((n,t)=>n+Number(t.amount.toString()),0));
  }
  return (
    <>
      <header className="topbar">
        <div className="breadcrumb">Início <span style={{ margin: "0 7px", color: "#a5afa9" }}>/</span> <strong>Visão geral</strong></div>
        <div className="topbar-actions"><span className="period-chip"><CalendarDays size={14} />{currentMonth()}</span></div>
      </header>
      <div className="content">
        <div className="page-heading">
          <div><p className="eyebrow">{localPreview ? "Prévia local · conta de demonstração" : "Seu panorama financeiro"}</p><h1>Visão geral</h1><p>Um ponto de partida claro para acompanhar seu dinheiro.</p></div>
          <Link className="primary-button" href="/transactions"><Plus size={15} />Novo lançamento</Link>
        </div>

        <section className="overview-grid" aria-label="Resumo financeiro">
          <article className="overview-card"><div className="card-label"><Wallet size={15} />Saldo consolidado <CircleHelp size={12} /></div><div className="card-value">{balance}</div><div className="card-note">Saldo inicial e lançamentos concluídos</div></article>
          <article className="overview-card"><div className="card-label"><TrendingUp size={15} />Entradas no mês</div><div className="card-value">{income}</div><div className="card-note">Entradas concluídas neste mês</div></article>
          <article className="overview-card"><div className="card-label"><TrendingDown size={15} />Saídas no mês</div><div className="card-value">{expenses}</div><div className="card-note">Saídas concluídas neste mês</div></article>
        </section>

        <section className="section-card" aria-labelledby="activity-title">
          <div className="section-header"><h2 id="activity-title">Movimentação ao longo do tempo</h2><span>Este mês</span></div>
          {recent.length ? <div className="recent-list">{recent.map((t)=><div className="recent-row" key={t.id}><span className={t.type === "INCOME" ? "amount-income" : "amount-expense"}>{t.type === "INCOME" ? "+" : "−"}{new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(t.amount.toString()))}</span><div><strong>{t.description}</strong><small>{new Intl.DateTimeFormat("pt-BR",{dateStyle:"medium",timeZone:"UTC"}).format(t.date)} · {t.status === "PAID" ? "Concluído" : "Pendente"}</small></div></div>)}</div> : <div className="empty-chart"><div><div className="empty-icon"><ChartNoAxesCombined size={19} /></div><strong>Seu histórico começa com o primeiro lançamento</strong><p>Registre entradas e saídas para acompanhar a evolução do saldo.</p></div></div>}
        </section>

        <div className="setup-grid"><Link href="/settings" className="setup-step"><span className="step-number">1</span><div><strong>Defina seu saldo inicial</strong><p>Informe o valor e a data a partir dos quais o Mint vai acompanhar seu saldo.</p></div></Link><Link href="/transactions" className="setup-step"><span className="step-number">2</span><div><strong>Registre sua primeira movimentação</strong><p>Adicione uma entrada ou saída para começar a montar seu histórico.</p></div></Link></div>
        <SetupBanner />
      </div>
    </>
  );
}
