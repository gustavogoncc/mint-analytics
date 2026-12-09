import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatMoney, formatPercent, getMonthlyInsights, toCents } from "@/lib/finance/insights";

const inputSchema = z.object({
  message: z.string().trim().min(1).max(500),
  history: z.array(z.object({ role: z.enum(["user","assistant"]), text: z.string().max(500) })).max(8).optional(),
});
const normalize = (text: string) => text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const dateLabel = (date: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeZone: "UTC" }).format(date);
const frequencyLabel: Record<string,string> = { WEEKLY:"semanal", MONTHLY:"mensal", YEARLY:"anual" };

function faqAnswer(question: string) {
  if (/\b(oi|ola|bom dia|boa tarde|boa noite|ajuda)\b/.test(question)) return "Olá! Posso explicar os recursos do Mint e consultar seus insights, despesas, orçamento, recorrências, pendências e comparação mensal.";
  if (/(como|onde).*(lancamento|registr|adicion|criar).*(entrada|saida|despesa|receita)?/.test(question) || /novo lancamento/.test(question)) return "Para registrar uma movimentação, abra **Lançamentos** no menu ou clique em **Novo lançamento** na Visão geral. Informe descrição, valor, tipo, data e situação. A categoria é opcional.";
  if (/(saldo inicial|saldo de abertura)/.test(question)) return "Abra **Configurações** no menu lateral. Em Saldo inicial, informe o valor e a data de referência. O painel soma as movimentações concluídas a partir dessa data.";
  if (/(categoria|categorias|setor|setores)/.test(question) && /(criar|crio|adicionar|adiciono|organizar|classificar|como)/.test(question)) return "Em **Setores e categorias**, crie um setor (por exemplo, Casa) e depois uma categoria (por exemplo, Aluguel), associando-a ao setor. Ao criar um lançamento, escolha a categoria para aparecer na distribuição.";
  if (/(pendente|pendentes)/.test(question) && /(nao entra|nao conta|como funciona|o que e)/.test(question)) return "Movimentações pendentes aparecem no histórico, mas não entram no saldo consolidado nem nos totais concluídos. Posso listar as suas pendências se você pedir.";
  if (/(cancelar|cancelei|excluir|apagar).*(lancamento|movimentacao)/.test(question)) return "Na lista de Lançamentos, use o ícone de cancelar na linha. O registro é preservado no histórico e deixa de contar nos totais.";
  if (/(como|onde).*(recorrencia|recorrente)/.test(question)) return "Em **Recorrências**, cadastre uma receita ou despesa com frequência, intervalo e data inicial. Use **Gerar vencidas** para criar lançamentos pendentes; a ação não duplica ocorrências. Você pode pausar, retomar ou cancelar a regra.";
  if (/(como|onde).*(orcamento|limite)/.test(question)) return "Em **Orçamentos**, escolha mês, ano e setor, informe o limite e salve. O uso considera despesas concluídas daquele setor no período.";
  if (/(como|onde).*(relatorio|insight)/.test(question)) return "Abra **Relatórios** para comparar meses ou **Insights** para ver alertas calculados de gastos, renda, recorrências e orçamentos. Você também pode me perguntar sobre eles aqui.";
  return null;
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para usar o assistente." }, { status: 401 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Escreva uma pergunta de até 500 caracteres." }, { status: 400 });
  const history = parsed.data.history ?? [];
  const latest = normalize(parsed.data.message);
  const previousQuestion = [...history].reverse().find(item=>item.role==="user")?.text ?? "";
  const isFollowUp = /^(e agora|e a renda|e as despesas|por que|porque|qual deles|qual setor|me explica|explique melhor|detalhe|mais detalhes|e no mes passado)\??$/.test(latest);
  const question = isFollowUp && previousQuestion ? `${normalize(previousQuestion)} ${latest}` : latest;
  const faq = faqAnswer(question);
  if (faq) return NextResponse.json({ answer: faq });

  if (/(insight|analise|visao geral|como estou|resumo do mes|resuma)/.test(question) || (isFollowUp && history.some(item=>item.role==="assistant"&&/insight|despesas|renda/.test(normalize(item.text))))) {
    const data=await getMonthlyInsights(user.id);
    return NextResponse.json({answer:`Seus insights deste mês:\n${data.insights.map(i=>`• ${i.title} — ${i.detail}`).join("\n")}`});
  }

  if (/(recorrencia|recorrente|compromisso fixo|divida fixa)/.test(question)) {
    const data=await getMonthlyInsights(user.id);
    const rules=await prisma.recurringRule.findMany({where:{userId:user.id,status:"ACTIVE"},orderBy:{nextDate:"asc"},take:10});
    const commitments=rules.filter(r=>r.type==="EXPENSE");
    const rows=commitments.map(r=>`• ${r.description}: ${formatMoney(toCents(r.amount))} · ${frequencyLabel[r.frequency]??r.frequency} · próximo vencimento ${dateLabel(r.nextDate)}`);
    const share=formatPercent(data.recurringMonthly,data.income);
    return NextResponse.json({answer:commitments.length?`Seus compromissos recorrentes ativos representam cerca de ${formatMoney(data.recurringMonthly)} por mês${share===null?". Ainda não há entradas concluídas neste mês para calcular o percentual da renda.":` (${share.toLocaleString("pt-BR")}% das entradas concluídas do mês).`}\n${rows.join("\n")}`:"Você não tem despesas recorrentes ativas cadastradas."});
  }

  if (/(orcamento|limite)/.test(question)) {
    const data=await getMonthlyInsights(user.id);
    const expensesBySector=new Map<string,bigint>();
    for(const t of data.transactions.filter(t=>t.type==="EXPENSE")){const name=t.category?.sector?.name??"Sem setor";expensesBySector.set(name,(expensesBySector.get(name)??BigInt(0))+toCents(t.amount));}
    const rows=data.budgets.map(b=>{const used=expensesBySector.get(b.sector.name)??BigInt(0);const limit=toCents(b.amount);const pct=formatPercent(used,limit);return `• ${b.sector.name}: ${formatMoney(used)} de ${formatMoney(limit)}${pct===null?"":" · "+pct.toLocaleString("pt-BR")+"%"}`;});
    return NextResponse.json({answer:rows.length?`Orçamentos deste mês, pelo gasto concluído:\n${rows.join("\n")}`:"Nenhum orçamento foi cadastrado para este mês. Abra **Orçamentos** para definir limites por setor."});
  }

  if (/(saldo atual|saldo consolidado|quanto tenho|meu saldo)/.test(question)) {
    const profile=await prisma.userProfile.findUnique({where:{id:user.id}});
    const transactions=await prisma.transaction.findMany({where:{userId:user.id,status:"PAID",...(profile?.openingBalanceDate?{date:{gte:profile.openingBalanceDate}}:{})},select:{amount:true,type:true}});
    const movement=transactions.reduce((sum,t)=>sum+(t.type==="INCOME"?toCents(t.amount):-toCents(t.amount)),BigInt(0));
    const opening=profile?.openingBalanceDate?toCents(profile.openingBalance):BigInt(0);
    return NextResponse.json({answer:profile?.openingBalanceDate?`Seu saldo estimado é ${formatMoney(opening+movement)}. O cálculo considera o saldo inicial e as movimentações concluídas desde ${dateLabel(profile.openingBalanceDate)}.`:"Ainda não há data de saldo inicial configurada. Defina-a em Configurações para calcular o saldo consolidado."});
  }

  if (/(maiores gastos|maiores despesas|maior gasto|maior despesa|top gastos)/.test(question)) {
    const now=new Date();const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
    const rows=await prisma.transaction.findMany({where:{userId:user.id,status:"PAID",type:"EXPENSE",date:{gte:start,lt:end}},orderBy:{amount:"desc"},take:5,include:{category:{include:{sector:true}}}});
    return NextResponse.json({answer:rows.length?`Maiores despesas concluídas neste mês:\n${rows.map(t=>`• ${t.description}: ${formatMoney(toCents(t.amount))} · ${t.category?.sector?.name??"Sem setor"} / ${t.category?.name??"Sem categoria"}`).join("\n")}`:"Ainda não há despesas concluídas neste mês."});
  }

  if (/(ultimos lancamentos|movimentacoes recentes|ultimos gastos)/.test(question)) {
    const rows=await prisma.transaction.findMany({where:{userId:user.id,status:{not:"CANCELED"}},orderBy:[{date:"desc"},{createdAt:"desc"}],take:8,include:{category:{include:{sector:true}}}});
    return NextResponse.json({answer:rows.length?`Movimentações recentes:\n${rows.map(t=>`• ${dateLabel(t.date)} · ${t.description} · ${t.type==="INCOME"?"entrada":"saída"} · ${formatMoney(toCents(t.amount))} · ${t.category?.sector?.name??"Sem setor"} / ${t.category?.name??"Sem categoria"} · ${t.status==="PAID"?"concluído":"pendente"}`).join("\n")}`:"Você ainda não tem movimentações cadastradas."});
  }

  if (/(pendente|pendentes|a pagar|a receber|vencid)/.test(question)) {
    const rows=await prisma.transaction.findMany({where:{userId:user.id,status:"PENDING"},orderBy:{date:"asc"},take:10,include:{category:{include:{sector:true}}}});
    const total=rows.reduce((n,t)=>n+toCents(t.amount),BigInt(0));
    return NextResponse.json({answer:rows.length?`Encontrei ${rows.length} movimentação(ões) pendente(s)${formatMoney(total)} no recorte exibido:\n${rows.map(t=>`• ${dateLabel(t.date)} · ${t.description} · ${t.type==="INCOME"?"entrada":"saída"} · ${formatMoney(toCents(t.amount))} · ${t.category?.sector?.name??"Sem setor"}`).join("\n")}`:"Você não tem movimentações pendentes cadastradas."});
  }

  if (/(mes passado|compar|aument|diminui|variacao|cresceu)/.test(question)) {
    const now=new Date();const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));const previousStart=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-1,1));
    const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
    const [current,previous]=await Promise.all([prisma.transaction.findMany({where:{userId:user.id,status:"PAID",date:{gte:start,lt:end}},select:{amount:true,type:true}}),prisma.transaction.findMany({where:{userId:user.id,status:"PAID",date:{gte:previousStart,lt:start}},select:{amount:true,type:true}})]);
    const sum=(rows:typeof current,type:string)=>rows.filter(t=>t.type===type).reduce((n,t)=>n+toCents(t.amount),BigInt(0));
    return NextResponse.json({answer:`Comparando este mês com o mês passado (lançamentos concluídos):\n• Entradas: ${formatMoney(sum(current,"INCOME"))} neste mês; ${formatMoney(sum(previous,"INCOME"))} no anterior.\n• Saídas: ${formatMoney(sum(current,"EXPENSE"))} neste mês; ${formatMoney(sum(previous,"EXPENSE"))} no anterior.`});
  }

  if (/(quanto|total|soma|valor|gastei|gastos|saidas|despesas|recebi|entradas|receitas|saldo)/.test(question)) {
    const now=new Date();const start=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1));const end=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1));
    const transactions=await prisma.transaction.findMany({where:{userId:user.id,status:"PAID",date:{gte:start,lt:end}},include:{category:{include:{sector:true}}}});
    const incomes=transactions.filter(t=>t.type==="INCOME").reduce((n,t)=>n+toCents(t.amount),BigInt(0));
    const expenses=transactions.filter(t=>t.type==="EXPENSE").reduce((n,t)=>n+toCents(t.amount),BigInt(0));
    if(/(categoria|setor)/.test(question)){
      const groups=new Map<string,bigint>();for(const t of transactions.filter(t=>t.type==="EXPENSE")){const label=`${t.category?.sector?.name??"Sem setor"} / ${t.category?.name??"Sem categoria"}`;groups.set(label,(groups.get(label)??BigInt(0))+toCents(t.amount));}
      const top=[...groups].sort((a,b)=>a[1]>b[1]?-1:1).slice(0,8);
      return NextResponse.json({answer:top.length?`Despesas concluídas neste mês por setor e categoria:\n${top.map(([name,value])=>`• ${name}: ${formatMoney(value)} (${formatPercent(value,expenses)?.toLocaleString("pt-BR")}%)`).join("\n")}`:"Ainda não há despesas concluídas e classificadas neste mês."});
    }
    return NextResponse.json({answer:`Neste mês, suas entradas concluídas somam ${formatMoney(incomes)} e suas saídas concluídas somam ${formatMoney(expenses)}. Movimentações pendentes não entram nesses totais.`});
  }
  return NextResponse.json({answer:"Ainda não encontrei uma resposta para isso. Posso explicar o Mint, resumir seus insights, consultar gastos por setor/categoria, orçamento, recorrências, pendências ou comparar meses. Experimente: “Quais são meus insights?”"});
}
