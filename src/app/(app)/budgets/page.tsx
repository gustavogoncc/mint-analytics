import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { saveMonthlyBudget } from "@/app/actions/finance";

const money=(c:number)=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(c/100);
const cents=(v:{toString():string})=>{const [a,b=""]=v.toString().split(".");return Number(a)*100+Number((b+"00").slice(0,2));};
type Search={month?:string;year?:string};
export default async function BudgetsPage({searchParams}:{searchParams:Promise<Search>}){
  const supabase=await createServerSupabaseClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
  const params=await searchParams;const now=new Date();const month=Math.min(12,Math.max(1,Number(params.month)||now.getMonth()+1));const year=Math.min(2200,Math.max(2000,Number(params.year)||now.getFullYear()));
  const start=new Date(Date.UTC(year,month-1,1)),end=new Date(Date.UTC(year,month,1));
  const [sectors,budgets,tx]=await Promise.all([
    prisma.sector.findMany({where:{userId:user.id,archived:false},orderBy:{name:"asc"}}),
    prisma.monthlyBudget.findMany({where:{userId:user.id,month,year},include:{sector:true}}),
    prisma.transaction.findMany({where:{userId:user.id,type:"EXPENSE",status:"PAID",date:{gte:start,lt:end}},include:{category:true}}),
  ]);
  const spent=new Map<string,number>();for(const t of tx){if(t.category?.sectorId)spent.set(t.category.sectorId,(spent.get(t.category.sectorId)??0)+cents(t.amount));}
  const budgetBySector=new Map(budgets.map(b=>[b.sectorId,b]));
  return <><header className="topbar"><div className="breadcrumb">Organização / <strong>Orçamentos</strong></div></header><div className="content"><div className="page-heading"><div><p className="eyebrow">Planejamento mensal</p><h1>Orçamentos</h1><p>Defina limites por setor e acompanhe despesas concluídas.</p></div></div>
    <form method="get" className="period-filter"><label>Mês<select name="month" defaultValue={String(month)}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Intl.DateTimeFormat("pt-BR",{month:"long"}).format(new Date(2020,i,1))}</option>)}</select></label><label>Ano<input name="year" type="number" min="2000" max="2200" defaultValue={year}/></label><button className="secondary-button">Ver período</button></form>
    <section className="section-card finance-form"><div className="section-header"><h2>Definir ou atualizar orçamento</h2></div><form action={saveMonthlyBudget} className="form-grid"><label className="field">Setor<select name="sectorId" required>{sectors.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><input type="hidden" name="month" value={month}/><input type="hidden" name="year" value={year}/><label className="field">Limite do mês<input name="amount" inputMode="decimal" placeholder="0,00" required/></label><button className="primary-button">Salvar orçamento</button></form></section>
    <section className="section-card"><div className="section-header"><h2>Uso por setor</h2><span>{month.toString().padStart(2,"0")}/{year} · despesas concluídas</span></div>{sectors.length?<div className="distribution-list">{sectors.map(s=>{const b=budgetBySector.get(s.id),actual=spent.get(s.id)??0,pct=b?Math.round(actual/cents(b.amount)*100):null;return <article className="budget-row" key={s.id}><div><strong>{s.name}</strong><span>{b?`${money(actual)} de ${money(cents(b.amount))}`:`${money(actual)} · sem limite definido`}</span></div>{b?<><div className="distribution-track"><i className={pct!>=100?"over-budget":""} style={{width:`${Math.min(100,pct!)}%`}}/></div><small>{pct}% utilizado{pct!>=100?" · limite ultrapassado":pct!>=80?" · atenção ao limite":""}</small></>:<small>Adicione um orçamento para acompanhar este setor.</small>}</article>})}</div>:<p className="empty-list">Crie setores antes de definir orçamentos.</p>}</section>
  </div></>;
}
