import { redirect } from "next/navigation";
import { AlertTriangle, Lightbulb, ShieldCheck } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatMoney, formatPercent, getMonthlyInsights } from "@/lib/finance/insights";

export default async function InsightsPage(){
  const supabase=await createServerSupabaseClient();const{data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
  const {insights,sectors,expenses}=await getMonthlyInsights(user.id);
  const icon={positive:ShieldCheck,warning:AlertTriangle,neutral:Lightbulb};
  return <><header className="topbar"><div className="breadcrumb">Análise / <strong>Insights</strong></div></header><div className="content"><div className="page-heading"><div><p className="eyebrow">Leitura do seu mês</p><h1>Insights</h1><p>Observações calculadas a partir dos seus registros. Valores são informativos, não aconselhamento financeiro.</p></div></div><div className="insight-grid">{insights.map((item,i)=>{const Icon=icon[item.kind];return <article className={`insight-card ${item.kind}`} key={`${item.title}-${i}`}><span className="insight-icon"><Icon size={17}/></span><div><strong>{item.title}</strong><p>{item.detail}</p></div></article>})}</div><section className="section-card"><div className="section-header"><h2>Distribuição das despesas</h2><span>Este mês · concluídas</span></div>{sectors.length?<div className="distribution-list">{sectors.map(([name,value])=><div className="distribution-item" key={name}><div><span>{name}</span><strong>{formatMoney(value)}{formatPercent(value,expenses)!==null&&<small> · {formatPercent(value,expenses)?.toLocaleString("pt-BR")}% do total</small>}</strong></div><div className="distribution-track"><i style={{width:`${formatPercent(value,expenses)??0}%`}}/></div></div>)}</div>:<p className="empty-list">Sem despesas concluídas para comparar neste mês.</p>}</section></div></>;
}
