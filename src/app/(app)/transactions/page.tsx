import { redirect } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { cancelTransaction, createTransaction } from "@/app/actions/finance";

const money = (value: { toString(): string }) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(value.toString()));
const dateValue = (date: Date) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "UTC" }).format(date);

export default async function TransactionsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [transactions, categories] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: user.id, status: { not: "CANCELED" } }, orderBy: [{ date: "desc" }, { createdAt: "desc" }], take: 100, include: { category: true } }),
    prisma.category.findMany({ where: { userId: user.id, archived: false }, orderBy: { name: "asc" } }),
  ]);
  return <><header className="topbar"><div className="breadcrumb">Início / <strong>Lançamentos</strong></div></header><div className="content">
    <div className="page-heading"><div><p className="eyebrow">Organização financeira</p><h1>Lançamentos</h1><p>Registre e acompanhe suas entradas e saídas.</p></div></div>
    <section className="section-card finance-form"><div className="section-header"><h2><Plus size={15}/> Novo lançamento</h2></div><form action={createTransaction} className="form-grid">
      <label className="field">Descrição<input name="description" required minLength={2} maxLength={160} placeholder="Ex.: Mercado" /></label>
      <label className="field">Valor<input name="amount" inputMode="decimal" required placeholder="0,00" /></label>
      <label className="field">Tipo<select name="type"><option value="EXPENSE">Saída</option><option value="INCOME">Entrada</option></select></label>
      <label className="field">Data<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
      <label className="field">Situação<select name="status"><option value="PAID">Pago/recebido</option><option value="PENDING">Pendente</option></select></label>
      <label className="field">Categoria<select name="categoryId"><option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <button className="primary-button" type="submit">Salvar lançamento</button>
    </form></section>
    <section className="section-card"><div className="section-header"><h2>Histórico recente</h2><span>Últimos 100 lançamentos</span></div>
      {transactions.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Situação</th><th>Valor</th><th></th></tr></thead><tbody>{transactions.map((t) => <tr key={t.id}><td>{dateValue(t.date)}</td><td>{t.description}</td><td>{t.category?.name ?? "—"}</td><td>{t.status === "PAID" ? "Concluído" : "Pendente"}</td><td className={t.type === "INCOME" ? "amount-income" : "amount-expense"}>{t.type === "INCOME" ? "+" : "−"}{money(t.amount)}</td><td><form action={cancelTransaction}><input type="hidden" name="id" value={t.id}/><button className="icon-button" aria-label="Cancelar lançamento" title="Cancelar lançamento"><Trash2 size={14}/></button></form></td></tr>)}</tbody></table></div> : <p className="empty-list">Seus lançamentos aparecerão aqui após o primeiro registro.</p>}
    </section>
  </div></>;
}
