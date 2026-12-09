import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createCategory, createSector } from "@/app/actions/finance";

export default async function SectorsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [sectors, categories] = await Promise.all([
    prisma.sector.findMany({ where: { userId: user.id, archived: false }, orderBy: { name: "asc" }, include: { categories: { where: { archived: false }, orderBy: { name: "asc" } } } }),
    prisma.category.findMany({ where: { userId: user.id, archived: false }, orderBy: { name: "asc" } }),
  ]);
  return <><header className="topbar"><div className="breadcrumb">Início / <strong>Setores e categorias</strong></div></header><div className="content"><div className="page-heading"><div><p className="eyebrow">Organização financeira</p><h1>Setores e categorias</h1><p>Agrupe seus lançamentos para entender melhor seus hábitos.</p></div></div>
    <div className="setup-grid"><section className="section-card finance-form"><div className="section-header"><h2>Novo setor</h2></div><form action={createSector} className="stack-form"><label className="field">Nome do setor<input name="name" required minLength={2} maxLength={80} placeholder="Ex.: Casa"/></label><button className="primary-button">Criar setor</button></form></section>
    <section className="section-card finance-form"><div className="section-header"><h2>Nova categoria</h2></div><form action={createCategory} className="stack-form"><label className="field">Nome da categoria<input name="name" required minLength={2} maxLength={80} placeholder="Ex.: Aluguel"/></label><label className="field">Setor<select name="sectorId"><option value="">Sem setor</option>{sectors.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label><button className="primary-button">Criar categoria</button></form></section></div>
    <section className="section-card"><div className="section-header"><h2>Seus setores e categorias</h2></div>{sectors.length || categories.some(c=>!c.sectorId) ? <div className="sector-list">{sectors.map(s=><article className="sector-item" key={s.id}><strong>{s.name}</strong><p>{s.categories.length ? s.categories.map(c=>c.name).join(" · ") : "Nenhuma categoria neste setor"}</p></article>)}{categories.filter(c=>!c.sectorId).map(c=><article className="sector-item" key={c.id}><strong>{c.name}</strong><p>Sem setor</p></article>)}</div> : <p className="empty-list">Crie setores e categorias para classificar seus lançamentos.</p>}</section>
  </div></>;
}
