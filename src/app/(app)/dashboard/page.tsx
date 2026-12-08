import { CalendarDays, CircleHelp, Plus, Wallet, TrendingDown, TrendingUp, ChartNoAxesCombined } from "lucide-react";
import { connection } from "next/server";
import { SetupBanner } from "@/components/setup-banner";

function currentMonth() {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Recife" }).format(new Date());
}

export default async function DashboardPage() {
  await connection();
  const localPreview = process.env.NODE_ENV === "development" && process.env.MINT_PREVIEW_MODE === "true";
  return (
    <>
      <header className="topbar">
        <div className="breadcrumb">Início <span style={{ margin: "0 7px", color: "#a5afa9" }}>/</span> <strong>Visão geral</strong></div>
        <div className="topbar-actions"><span className="period-chip"><CalendarDays size={14} />{currentMonth()}</span></div>
      </header>
      <div className="content">
        <div className="page-heading">
          <div><p className="eyebrow">{localPreview ? "Prévia local · conta de demonstração" : "Seu panorama financeiro"}</p><h1>Visão geral</h1><p>Um ponto de partida claro para acompanhar seu dinheiro.</p></div>
          <button className="primary-button" type="button" disabled title="Disponível depois da configuração inicial"><Plus size={15} />Novo lançamento</button>
        </div>

        <section className="overview-grid" aria-label="Resumo financeiro">
          <article className="overview-card"><div className="card-label"><Wallet size={15} />Saldo consolidado <CircleHelp size={12} /></div><div className="card-value">—</div><div className="card-note">Configure seu saldo inicial para começar</div></article>
          <article className="overview-card"><div className="card-label"><TrendingUp size={15} />Entradas no mês</div><div className="card-value">—</div><div className="card-note">Os valores aparecem após seus lançamentos</div></article>
          <article className="overview-card"><div className="card-label"><TrendingDown size={15} />Saídas no mês</div><div className="card-value">—</div><div className="card-note">Os valores aparecem após seus lançamentos</div></article>
        </section>

        <section className="section-card" aria-labelledby="activity-title">
          <div className="section-header"><h2 id="activity-title">Movimentação ao longo do tempo</h2><span>Este mês</span></div>
          <div className="empty-chart"><div><div className="empty-icon"><ChartNoAxesCombined size={19} /></div><strong>Seu histórico começa com o primeiro lançamento</strong><p>Quando você registrar entradas e saídas, vamos mostrar aqui como seu saldo evolui.</p></div></div>
        </section>

        <div className="setup-grid">
          <article className="setup-step"><span className="step-number">1</span><div><strong>Defina seu saldo inicial</strong><p>Informe o valor e a data a partir dos quais o Mint vai acompanhar seu saldo.</p></div></article>
          <article className="setup-step"><span className="step-number">2</span><div><strong>Registre sua primeira movimentação</strong><p>Adicione uma entrada ou saída para começar a montar seu histórico.</p></div></article>
        </div>
        <SetupBanner />
      </div>
    </>
  );
}
