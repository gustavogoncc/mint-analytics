import { prisma } from "@/lib/prisma";

export type Insight = { title: string; detail: string; kind: "positive" | "warning" | "neutral" };
export const toCents = (value: { toString(): string }) => {
  const [whole, fraction = ""] = value.toString().split(".");
  return BigInt(whole) * BigInt(100) + BigInt((fraction + "00").slice(0, 2));
};
export const formatMoney = (value: bigint) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value) / 100);
export const formatPercent = (part: bigint, total: bigint) => total > BigInt(0) ? Number(part * BigInt(10000) / total) / 100 : null;

export async function getMonthlyInsights(userId: string, now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const [transactions, recurringRules, budgets] = await Promise.all([
    prisma.transaction.findMany({ where: { userId, status: "PAID", date: { gte: start, lt: end } }, include: { category: { include: { sector: true } } } }),
    prisma.recurringRule.findMany({ where: { userId, status: "ACTIVE", type: "EXPENSE" } }),
    prisma.monthlyBudget.findMany({ where: { userId, month: now.getUTCMonth() + 1, year: now.getUTCFullYear() }, include: { sector: true } }),
  ]);
  const income = transactions.filter(t => t.type === "INCOME").reduce((sum, t) => sum + toCents(t.amount), BigInt(0));
  const expenses = transactions.filter(t => t.type === "EXPENSE").reduce((sum, t) => sum + toCents(t.amount), BigInt(0));
  const sectorTotals = new Map<string, bigint>();
  for (const t of transactions.filter(t => t.type === "EXPENSE")) {
    const name = t.category?.sector?.name ?? "Sem setor";
    sectorTotals.set(name, (sectorTotals.get(name) ?? BigInt(0)) + toCents(t.amount));
  }
  const sectors = [...sectorTotals].sort((a, b) => a[1] > b[1] ? -1 : 1);
  const recurringMonthly = recurringRules.reduce((sum, rule) => {
    const divisor = rule.frequency === "WEEKLY" ? BigInt(12 * rule.interval) : rule.frequency === "YEARLY" ? BigInt(12 * rule.interval) : BigInt(rule.interval);
    const multiplier = rule.frequency === "WEEKLY" ? BigInt(52) : BigInt(1);
    return sum + toCents(rule.amount) * multiplier / divisor;
  }, BigInt(0));

  const insights: Insight[] = [];
  if (transactions.length === 0) insights.push({ title: "Ainda faltam dados para analisar este mês", detail: "Registre entradas e saídas concluídas para receber comparações e recomendações baseadas no seu histórico.", kind: "neutral" });
  if (income > BigInt(0) && expenses > income) insights.push({ title: "As despesas superam as entradas neste mês", detail: `Você gastou ${formatMoney(expenses - income)} a mais do que recebeu.`, kind: "warning" });
  else if (income > BigInt(0) && transactions.length > 0) insights.push({ title: "As entradas cobrem as despesas registradas", detail: `Sobra ${formatMoney(income - expenses)} entre entradas e saídas concluídas neste mês.`, kind: "positive" });
  if (sectors.length) {
    const [name, value] = sectors[0]; const share = formatPercent(value, expenses);
    if (share !== null) insights.push({ title: `${name} concentra ${share.toLocaleString("pt-BR")}% das despesas`, detail: `Foram ${formatMoney(value)} de ${formatMoney(expenses)} em despesas concluídas neste mês.`, kind: share >= 50 ? "warning" : "neutral" });
  }
  if (recurringRules.length) {
    const ratio = formatPercent(recurringMonthly, income);
    insights.push({ title: ratio === null ? "Você tem despesas recorrentes ativas" : `Compromissos recorrentes representam ${ratio.toLocaleString("pt-BR")}% da renda mensal`, detail: `${formatMoney(recurringMonthly)} por mês estimados em despesas recorrentes${ratio === null ? ". Registre entradas para calcular o percentual da renda." : `, comparados a ${formatMoney(income)} em entradas concluídas neste mês.`}`, kind: (ratio ?? 0) >= 50 ? "warning" : "neutral" });
  }
  for (const budget of budgets) {
    const used = sectorTotals.get(budget.sector.name) ?? BigInt(0); const limit = toCents(budget.amount); const usage = formatPercent(used, limit);
    if (usage !== null && usage >= 80) insights.push({ title: usage >= 100 ? `Orçamento de ${budget.sector.name} ultrapassou o limite` : `Orçamento de ${budget.sector.name} está perto do limite`, detail: `Uso de ${usage.toLocaleString("pt-BR")}%: ${formatMoney(used)} de ${formatMoney(limit)} neste mês.`, kind: "warning" });
  }
  if (insights.length === 0) insights.push({ title: "Tudo acompanhado", detail: "Ainda não há sinais de concentração alta ou limites de orçamento próximos neste período.", kind: "positive" });
  return { income, expenses, recurringMonthly, sectors, insights, transactions, recurringRules, budgets, start, end };
}
