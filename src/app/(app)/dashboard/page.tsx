import Link from "next/link";
import { CalendarDays, CircleHelp, Plus, Wallet, TrendingDown, TrendingUp, ChartNoAxesCombined } from "lucide-react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SetupBanner } from "@/components/setup-banner";

const money = (cents: bigint) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(cents) / 100);
const toCents = (value: { toString(): string }) => {
  const [whole, fraction = ""] = value.toString().split(".");
  return BigInt(whole) * BigInt(100) + BigInt((fraction + "00").slice(0, 2));
};
const dateText = (date: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" }).format(date);
const palette = ["#359f82", "#5486c7", "#c58a32", "#8f6ab4", "#d06b68", "#559caa", "#77975d", "#d28e4d"];

export default async function DashboardPage() {
  await connection();
  const localPreview = process.env.NODE_ENV === "development" && process.env.MINT_PREVIEW_MODE === "true";
  let balance = "—", income = "—", expenses = "—";
  let recent: {id:string;description:string;date:Date;amount:{toString():string};type:string;status:string;category:{name:string;sector:{name:string}|null}|null}[] = [];
  let months: {label:string;income:bigint;expense:bigint}[] = [];
  let sectors: {name:string;cents:bigint;color:string}[] = [];
  let categories: {name:string;sector:string;cents:bigint;color:string}[] = [];
  if (!localPreview) {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login");
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const [profile, allPaid, monthTx, recentTx, chartTx, expenseDetails] = await Promise.all([
      prisma.userProfile.findUnique({ where: { id: user.id } }),
      prisma.transaction.findMany({ where: { userId: user.id, status: "PAID" }, select: { amount: true, type: true, date: true } }),
      prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", date: { gte: monthStart, lt: nextMonth } }, select: { amount: true, type: true } }),
      prisma.transaction.findMany({ where: { userId: user.id, status: { not: "CANCELED" } }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 8, include: { category: { include: { sector: true } } } }),
      prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", date: { gte: chartStart, lt: nextMonth } }, select: { amount: true, type: true, date: true } }),
      prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", type: "EXPENSE", date: { gte: monthStart, lt: nextMonth } }, include: { category: { include: { sector: true } } } }),
    ]);
    const openingDate = profile?.openingBalanceDate;
    const includedPaid = openingDate ? allPaid.filter(t => t.date >= openingDate) : [];
    const net = includedPaid.reduce((sum, t) => sum + (t.type === "INCOME" ? toCents(t.amount) : -toCents(t.amount)), BigInt(0));
    const opening = openingDate ? toCents(profile!.openingBalance) : BigInt(0);
    balance = money(opening + net);
    income = money(monthTx.filter(t => t.type === "INCOME").reduce((sum,t)=>sum+toCents(t.amount),BigInt(0)));
    expenses = money(monthTx.filter(t => t.type === "EXPENSE").reduce((sum,t)=>sum+toCents(t.amount),BigInt(0)));
    recent = recentTx;
    months = Array.from({length:6},(_,i)=>{
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1));
      const group = chartTx.filter(t=>t.date.getUTCFullYear()===d.getUTCFullYear() && t.date.getUTCMonth()===d.getUTCMonth());
      return {label:new Intl.DateTimeFormat("pt-BR",{month:"short",timeZone:"UTC"}).format(d).replace(".",""),income:group.filter(t=>t.type==="INCOME").reduce((n,t)=>n+toCents(t.amount),BigInt(0)),expense:group.filter(t=>t.type==="EXPENSE").reduce((n,t)=>n+toCents(t.amount),BigInt(0))};
    });
    const sectorGroups = new Map<string,bigint>();
    const categoryGroups = new Map<string,{sector:string;cents:bigint}>();
    for(const t of expenseDetails){
      const sector=t.category?.sector?.name ?? "Sem setor";
      const category=t.category?.name ?? "Sem categoria";
      sectorGroups.set(sector,(sectorGroups.get(sector)??BigInt(0))+toCents(t.amount));
      const key=`${sector}|${category}`;const prev=categoryGroups.get(key);categoryGroups.set(key,{sector,cents:(prev?.cents??BigInt(0))+toCents(t.amount)});
    }
    sectors=[...sectorGroups].sort((a,b)=>a[1]>b[1]?-1:1).map(([name,cents])=>({name,cents,color:palette[Array.from(sectorGroups.keys()).indexOf(name)%palette.length]}));
    categories=[...categoryGroups].sort((a,b)=>a[1].cents>b[1].cents?-1:1).slice(0,8).map(([key,val],i)=>({name:key.split("|")[1],sector:val.sector,cents:val.cents,color:palette[sectors.findIndex(s=>s.name===val.sector)%palette.length]??palette[i]}));
  }
  const maxBar=months.reduce((max,m)=>m.income>max?m.income:max>m.expense?max:m.expense,BigInt(1));
  const sectorTotal=sectors.reduce((sum,s)=>sum+s.cents,BigInt(0));
  return <>
    <header className="topbar"><div className="breadcrumb">Início <span style={{ margin: "0 7px", color: "#a5afa9" }}>/</span> <strong>Visão geral</strong></div><div className="topbar-actions"><span className="period-chip"><CalendarDays size={14} />{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Recife" }).format(new Date())}</span></div></header>
    <div className="content"><div className="page-heading"><div><p className="eyebrow">{localPreview ? "Prévia local · conta de demonstração" : "Seu panorama financeiro"}</p><h1>Visão geral</h1><p>Entradas, saídas e distribuição do seu dinheiro.</p></div><Link className="primary-button" href="/transactions"><Plus size={15}/>Novo lançamento</Link></div>
      <section className="overview-grid" aria-label="Resumo financeiro"><article className="overview-card"><div className="card-label"><Wallet size={15}/>Saldo consolidado <CircleHelp size={12}/></div><div className="card-value">{balance}</div><div className="card-note">Saldo inicial e movimentações concluídas</div></article><article className="overview-card"><div className="card-label"><TrendingUp size={15}/>Entradas no mês</div><div className="card-value">{income}</div><div className="card-note">Movimentações concluídas neste mês</div></article><article className="overview-card"><div className="card-label"><TrendingDown size={15}/>Saídas no mês</div><div className="card-value">{expenses}</div><div className="card-note">Movimentações concluídas neste mês</div></article></section>
      <section className="section-card"><div className="section-header"><h2>Entradas e saídas</h2><span>Últimos 6 meses · concluídas</span></div>{months.length?<div className="bar-chart" role="img" aria-label="Gráfico mensal de entradas e saídas">{months.map(m=><div className="bar-month" key={m.label}><div className="bar-pair"><span className="bar-income" style={{height:`${Math.max(3,Number(m.income*BigInt(100)/maxBar))}%`}} title={`Entradas ${money(m.income)}`}/><span className="bar-expense" style={{height:`${Math.max(3,Number(m.expense*BigInt(100)/maxBar))}%`}} title={`Saídas ${money(m.expense)}`}/></div><small>{m.label}</small></div>)}</div>:<div className="empty-chart"><ChartNoAxesCombined size={22}/><strong>Seu gráfico aparece com os primeiros lançamentos</strong></div>}<div className="chart-legend"><span><i className="legend-income"/>Entradas</span><span><i className="legend-expense"/>Saídas</span></div></section>
      <div className="analytics-grid"><section className="section-card"><div className="section-header"><h2>Saídas por setor</h2><span>Este mês</span></div>{sectors.length?<div className="distribution-list">{sectors.map(s=><div className="distribution-item" key={s.name}><div><span><i style={{background:s.color}}/>{s.name}</span><strong>{money(s.cents)}</strong></div><div className="distribution-track"><i style={{width:`${Number(s.cents*BigInt(100)/sectorTotal)}%`,background:s.color}}/></div></div>)}</div>:<p className="empty-list">Classifique despesas por setor para ver a distribuição.</p>}</section><section className="section-card"><div className="section-header"><h2>Saídas por categoria</h2><span>Este mês</span></div>{categories.length?<div className="distribution-list">{categories.map((c,i)=><div className="distribution-item" key={`${c.sector}-${c.name}`}><div><span><i style={{background:c.color}}/>{c.name}<small>{c.sector}</small></span><strong>{money(c.cents)}</strong></div><div className="distribution-track"><i style={{width:`${sectorTotal?Number(c.cents*BigInt(100)/sectorTotal):0}%`,background:c.color}}/></div></div>)}</div>:<p className="empty-list">Classifique despesas por categoria para ver a distribuição.</p>}</section></div>
      <section className="section-card"><div className="section-header"><h2>Movimentações recentes</h2><Link href="/transactions">Ver todas</Link></div>{recent.length?<div className="recent-list">{recent.map(t=><div className="recent-row" key={t.id}><span className={t.type==="INCOME"?"amount-income":"amount-expense"}>{t.type==="INCOME"?"+":"−"}{new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(t.amount.toString()))}</span><div><strong>{t.description}</strong><small>{dateText(t.date)} · {t.category?.sector?.name??"Sem setor"} / {t.category?.name??"Sem categoria"} · {t.status==="PAID"?"Concluído":"Pendente"}</small></div></div>)}</div>:<div className="empty-chart"><div><div className="empty-icon"><ChartNoAxesCombined size={19}/></div><strong>Seu histórico começa com o primeiro lançamento</strong><p>Registre entradas e saídas para acompanhar seu saldo.</p></div></div>}</section>
      <SetupBanner/>
    </div>
  </>;
}
