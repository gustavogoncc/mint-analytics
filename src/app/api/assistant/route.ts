import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const inputSchema = z.object({ message: z.string().trim().min(1).max(500) });
const normalize = (text: string) => text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const cents = (amount: { toString(): string }) => {
  const [whole, fraction = ""] = amount.toString().split(".");
  return BigInt(whole) * BigInt(100) + BigInt((fraction + "00").slice(0, 2));
};
const currency = (value: bigint) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) / 100);

function faqAnswer(question: string) {
  if (/\b(oi|ola|bom dia|boa tarde|boa noite|ajuda)\b/.test(question)) return "Olá! Posso ajudar com lançamentos, saldo inicial e categorias. Você também pode perguntar quanto entrou ou saiu neste mês.";
  if (/(como|onde).*(lancamento|registr|adicion|criar).*(entrada|saida|despesa|receita)?/.test(question) || /novo lancamento/.test(question)) return "Para registrar uma movimentação, abra **Lançamentos** no menu ou clique em **Novo lançamento** na Visão geral. Informe descrição, valor, tipo, data e situação. A categoria é opcional.";
  if (/(saldo inicial|saldo de abertura)/.test(question)) return "Abra **Configurações** no menu lateral. Em Saldo inicial, informe o valor que tinha e a data de referência. O painel soma as movimentações concluídas a partir dessa data.";
  if (/(categoria|categorias|setor|setores)/.test(question) && /(criar|crio|adicionar|adiciono|organizar|classificar|como)/.test(question)) return "Em **Setores e categorias**, crie um setor (por exemplo, Casa) e depois uma categoria (por exemplo, Aluguel), associando-a ao setor. Ao criar um lançamento, escolha a categoria para aparecer na distribuição do painel.";
  if (/(pendente|pendentes)/.test(question)) return "Movimentações pendentes aparecem no histórico, mas não entram no saldo consolidado nem nos totais de entradas e saídas concluídas.";
  if (/(cancelar|cancelei|excluir|apagar).*(lancamento|movimentacao)/.test(question)) return "Na lista de Lançamentos, use o ícone de cancelar na linha. O registro é preservado como histórico e deixa de contar nos totais.";
  if (/(recorrencia|orcamento|relatorio|assistente|notificacao)/.test(question)) return "Esse recurso ainda está sendo desenvolvido. No momento, o Mint já permite configurar o saldo inicial, criar lançamentos e organizar setores e categorias.";
  return null;
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Entre na sua conta para usar o assistente." }, { status: 401 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Escreva uma pergunta de até 500 caracteres." }, { status: 400 });
  const question = normalize(parsed.data.message);
  const answer = faqAnswer(question);
  if (answer) return NextResponse.json({ answer });

  if (/(quanto|total|soma|valor).*(gastei|gastos|saidas|despesas|recebi|entradas|receitas|saldo)/.test(question) || /(gastos|despesas|entradas|receitas|saidas).*(mes|categoria|setor)/.test(question)) {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const transactions = await prisma.transaction.findMany({ where: { userId: user.id, status: "PAID", date: { gte: start, lt: end } }, include: { category: { include: { sector: true } } } });
    const incomes = transactions.filter(t => t.type === "INCOME").reduce((n,t)=>n+cents(t.amount),BigInt(0));
    const expenses = transactions.filter(t => t.type === "EXPENSE").reduce((n,t)=>n+cents(t.amount),BigInt(0));
    if (/(categoria|setor)/.test(question)) {
      const groups = new Map<string,bigint>();
      for (const t of transactions.filter(t=>t.type==="EXPENSE")) {
        const label = `${t.category?.sector?.name ?? "Sem setor"} / ${t.category?.name ?? "Sem categoria"}`;
        groups.set(label,(groups.get(label)??BigInt(0))+cents(t.amount));
      }
      const top=[...groups].sort((a,b)=>a[1]>b[1]?-1:1).slice(0,6);
      return NextResponse.json({answer:top.length?`Despesas concluídas neste mês por setor e categoria:\n${top.map(([name,value])=>`• ${name}: ${currency(value)}`).join("\n")}`:"Ainda não há despesas concluídas e classificadas neste mês."});
    }
    return NextResponse.json({answer:`Neste mês, suas entradas concluídas somam ${currency(incomes)} e suas saídas concluídas somam ${currency(expenses)}. Movimentações pendentes não entram nesses totais.`});
  }
  return NextResponse.json({answer:"Ainda não sei responder isso. Posso orientar sobre lançamentos, saldo inicial, setores/categorias, situação pendente e totais deste mês. Experimente perguntar: “Como crio uma categoria?” ou “Quanto gastei este mês por setor?”"});
}
