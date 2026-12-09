import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createRecurringRule, generateDueOccurrences, setRecurringStatus } from "@/app/actions/finance";

const money=(v:{toString():string})=>new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(Number(v.toString()));
const date=(v:Date)=>new Intl.DateTimeFormat("pt-BR",{dateStyle:"short",timeZone:"UTC"}).format(v);
const frequencies={WEEKLY:"Semanal",MONTHLY:"Mensal",YEARLY:"Anual"};
const states={ACTIVE:"Ativa",PAUSED:"Pausada",CANCELED:"Cancelada",ENDED:"Finalizada"};

export default async function RecurringPage(){
  const supabase=await createServerSupabaseClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
  const [rules,categories]=await Promise.all([
    prisma.recurringRule.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},include:{category:true,occurrences:{orderBy:{scheduledDate:"desc"},take:3}}}),
    prisma.category.findMany({where:{userId:user.id,archived:false},orderBy:{name:"asc"}}),
  ]);
  return <><header className="topbar"><div className="breadcrumb">Organização / <strong>Recorrências</strong></div></header><div className="content"><div className="page-heading"><div><p className="eyebrow">Planejamento</p><h1>Recorrências</h1><p>Organize compromissos e gere as movimentações pendentes quando vencerem.</p></div></div>
    <section className="section-card finance-form"><div className="section-header"><h2>Nova recorrência</h2></div><form action={createRecurringRule} className="form-grid">
      <label className="field">Descrição<input name="description" required minLength={2} placeholder="Ex.: Aluguel"/></label><label className="field">Valor<input name="amount" inputMode="decimal" required placeholder="0,00"/></label><label className="field">Tipo<select name="type"><option value="EXPENSE">Despesa</option><option value="INCOME">Receita</option></select></label>
      <label className="field">Frequência<select name="frequency"><option value="MONTHLY">Mensal</option><option value="WEEKLY">Semanal</option><option value="YEARLY">Anual</option></select></label><label className="field">A cada<input name="interval" type="number" min="1" max="52" defaultValue="1" required/></label><label className="field">Início<input name="startDate" type="date" defaultValue={new Date().toISOString().slice(0,10)} required/></label>
      <label className="field">Termina em (opcional)<input name="endDate" type="date"/></label><label className="field">Categoria<select name="categoryId"><option value="">Sem categoria</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button className="primary-button">Criar recorrência</button>
    </form></section>
    <form action={generateDueOccurrences} className="generate-recurring"><div><strong>Movimentações vencidas</strong><p>Gera registros pendentes para recorrências ativas até hoje. Repetir a ação não duplica ocorrências.</p></div><button className="primary-button">Gerar vencidas</button></form>
    <section className="section-card"><div className="section-header"><h2>Suas recorrências</h2><span>{rules.length} regra(s)</span></div>{rules.length?<div className="rule-list">{rules.map(r=><article className="rule-card" key={r.id}><div className="rule-main"><strong>{r.description}</strong><span>{r.type==="EXPENSE"?"Despesa":"Receita"} · {frequencies[r.frequency as keyof typeof frequencies]} · {r.interval>1?`a cada ${r.interval} períodos`:"a cada período"}</span><span>{r.category?.name??"Sem categoria"} · Próxima: {r.status==="ACTIVE"?date(r.nextDate):"—"}</span><span>Valor: {money(r.amount)} · {states[r.status as keyof typeof states]}</span></div>{r.occurrences.length>0&&<div className="rule-history">Últimas datas geradas: {r.occurrences.map(o=>date(o.scheduledDate)).join(" · ")}</div>}{(r.status==="ACTIVE"||r.status==="PAUSED")&&<form action={setRecurringStatus} className="rule-action"><input type="hidden" name="id" value={r.id}/><button className="secondary-button" name="status" value={r.status==="ACTIVE"?"PAUSED":"ACTIVE"}>{r.status==="ACTIVE"?"Pausar":"Retomar"}</button><button className="secondary-button danger-button" name="status" value="CANCELED">Cancelar</button></form>}</article>)}</div>:<p className="empty-list">Nenhuma recorrência cadastrada.</p>}</section>
  </div></>;
}
