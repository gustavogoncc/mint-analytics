"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CircleHelp,
  Compass,
  Leaf,
  MessageCircle,
  Repeat2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const featureCards = [
  {
    icon: BarChart3,
    title: "Veja o mês com clareza",
    description:
      "Acompanhe saldo, entradas, saídas e a evolução do seu dinheiro em uma visão simples.",
  },
  {
    icon: Compass,
    title: "Entenda para onde vai",
    description:
      "Organize movimentações por setor e categoria para enxergar seus hábitos sem planilhas soltas.",
  },
  {
    icon: Repeat2,
    title: "Lembre do que se repete",
    description:
      "Cadastre contas e receitas recorrentes, acompanhe vencimentos e planeje o mês com antecedência.",
  },
  {
    icon: MessageCircle,
    title: "Converse com o Mint",
    description:
      "Consulte seus registros, entenda seus números e prepare lançamentos para revisar antes de salvar.",
  },
];

const steps = [
  {
    number: "01",
    title: "Registre do seu jeito",
    description:
      "Adicione uma entrada ou saída com valor, data e categoria. Sem conectar seu banco.",
  },
  {
    number: "02",
    title: "Enxergue o que importa",
    description:
      "O Mint organiza os dados e transforma suas movimentações em uma visão mensal fácil de entender.",
  },
  {
    number: "03",
    title: "Escolha seu próximo passo",
    description:
      "Acompanhe limites, recorrências e insights para decidir com mais contexto — no seu ritmo.",
  },
];

function FinancePreview() {
  return (
    <div className="landing-preview-wrap" aria-label="Demonstração ilustrativa do painel Mint Analytics">
      <div className="landing-preview-orbit landing-preview-orbit-one" />
      <div className="landing-preview-orbit landing-preview-orbit-two" />
      <div className="landing-preview-card">
        <div className="landing-preview-topline">
          <div className="landing-preview-brand">
            <Image src="/brand/mint-isotipo-verde-profundo.svg" alt="" width={22} height={22} />
            <span>Seu panorama</span>
          </div>
          <span className="landing-preview-month">EXEMPLO</span>
        </div>
        <div className="landing-preview-balance">
          <span>Saldo consolidado</span>
          <strong>R$ 3.240,87</strong>
          <small><span className="landing-status-dot" />Dados fictícios para demonstração</small>
        </div>
        <div className="landing-preview-metrics">
          <div><span>Entradas</span><strong>R$ 5.200</strong><small><ArrowUpRight size={13} /> neste mês</small></div>
          <div><span>Saídas</span><strong>R$ 1.959</strong><small className="landing-preview-neutral">organizadas por categoria</small></div>
        </div>
        <div className="landing-preview-chart-card">
          <div className="landing-preview-chart-heading"><strong>Movimentação do mês</strong><span>últimas semanas</span></div>
          <div className="landing-preview-chart" role="img" aria-label="Gráfico ilustrativo de entradas e saídas ao longo do mês">
            <div className="landing-chart-grid"><i /><i /><i /></div>
            <svg viewBox="0 0 520 126" preserveAspectRatio="none" aria-hidden="true">
              <path className="landing-chart-area" d="M0 96 C40 88 54 72 89 80 S137 91 172 63 S231 74 262 53 S320 68 350 38 S404 55 434 28 S485 40 520 14 L520 126 L0 126Z" />
              <path className="landing-chart-line" d="M0 96 C40 88 54 72 89 80 S137 91 172 63 S231 74 262 53 S320 68 350 38 S404 55 434 28 S485 40 520 14" />
              <path className="landing-chart-line-muted" d="M0 112 C45 104 63 109 95 95 S149 103 182 91 S239 100 271 83 S327 97 359 75 S418 84 449 70 S493 74 520 62" />
            </svg>
          </div>
          <div className="landing-chart-legend"><span><i />Entradas</span><span><i />Saídas</span></div>
        </div>
        <div className="landing-preview-bottom">
          <div className="landing-preview-categories">
            <div className="landing-preview-chart-heading"><strong>Por setor</strong><span>do total de saídas</span></div>
            <div className="landing-category-row"><span><i className="landing-category-dot food" />Moradia</span><b>38%</b><div><i style={{ width: "38%" }} /></div></div>
            <div className="landing-category-row"><span><i className="landing-category-dot home" />Alimentação</span><b>27%</b><div><i style={{ width: "27%" }} /></div></div>
            <div className="landing-category-row"><span><i className="landing-category-dot mobility" />Transporte</span><b>16%</b><div><i style={{ width: "16%" }} /></div></div>
          </div>
          <div className="landing-insight-float">
            <span><Sparkles size={14} /> Um olhar do Mint</span>
            <strong>Moradia representa 38% das saídas neste exemplo.</strong>
            <small>Insight calculado a partir dos registros</small>
          </div>
        </div>
      </div>
      <div className="landing-preview-note"><ShieldCheck size={14} /> Demonstração com dados fictícios</div>
    </div>
  );
}

export function MarketingLanding() {
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    root.classList.add("landing-motion-ready");
    const nodes = root.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -36px 0px" },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <main className="marketing-page" ref={pageRef}>
      <a className="landing-skip" href="#conteudo">Pular para o conteúdo</a>
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link className="landing-brand" href="/" aria-label="MINT, início">
            <Image src="/brand/mint-logo-verde-profundo.svg" alt="MINT" width={75} height={31} priority />
          </Link>
          <nav className="landing-nav" aria-label="Navegação principal">
            <a href="#produto">O produto</a>
            <a href="#assistente">Assistente Mint</a>
            <a href="#como-funciona">Como funciona</a>
            <a href="#clareza">Clareza no dia a dia</a>
          </nav>
          <div className="landing-header-actions">
            <Link className="landing-login" href="/login">Entrar</Link>
            <Link className="landing-button landing-button-small" href="/signup">Criar conta <ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>

      <section className="landing-hero" id="conteudo">
        <div className="landing-hero-inner">
          <div className="landing-hero-copy" data-reveal>
            <p className="landing-eyebrow"><span /> FINANÇAS PESSOAIS, COM CLAREZA</p>
            <h1>Seu dinheiro mais claro. <em>Seu próximo passo também.</em></h1>
            <p className="landing-hero-description">Organize o que entra e sai, entenda seus hábitos e acompanhe seu mês sem complicar a sua rotina.</p>
            <div className="landing-hero-actions">
              <Link className="landing-button" href="/signup">Criar minha conta <ArrowRight size={17} /></Link>
              <a className="landing-text-link" href="#produto">Ver o produto em ação <ArrowDown size={15} /></a>
            </div>
            <div className="landing-hero-trust"><span><Check size={14} /> Sem conectar ao banco</span><span><Check size={14} /> Você no controle dos registros</span></div>
          </div>
          <div className="landing-hero-visual" data-reveal>
            <FinancePreview />
          </div>
        </div>
        <div className="landing-hero-bottom"><span>Uma relação mais leve com o seu dinheiro começa com clareza.</span><a href="#produto" aria-label="Rolar para conhecer o produto"><ArrowDown size={17} /></a></div>
      </section>

      <section className="landing-assistant" id="assistente">
        <div className="landing-assistant-inner">
          <div className="landing-assistant-copy" data-reveal>
            <p className="landing-eyebrow"><span /> INTELIGÊNCIA A FAVOR DA SUA ROTINA</p>
            <h2>Seu dinheiro em conversa com <em>o Assistente Mint.</em></h2>
            <p className="landing-assistant-lead">Pergunte sobre seus números. Peça um lançamento. Receba ajuda baseada no que você registrou — com você no controle de cada decisão.</p>
            <div className="landing-assistant-benefits">
              <div><span><BarChart3 size={16} /></span><p><strong>Entenda seus dados</strong><small>Consulte gastos por categoria, pendências, orçamento, recorrências e insights.</small></p></div>
              <div><span><MessageCircle size={16} /></span><p><strong>Peça do seu jeito</strong><small>Descreva uma entrada ou despesa em linguagem natural e revise o rascunho.</small></p></div>
              <div><span><ShieldCheck size={16} /></span><p><strong>Confirme antes de salvar</strong><small>O Mint pode sugerir setor e categoria; nada é gravado sem sua confirmação.</small></p></div>
            </div>
            <div className="landing-assistant-actions">
              <Link className="landing-button" href="/signup">Criar conta para usar o Assistente <ArrowRight size={16} /></Link>
              <Link className="landing-assistant-login" href="/login">Já tem conta? Entrar</Link>
            </div>
            <p className="landing-assistant-footnote">Respostas calculadas com base nos registros da sua conta. Sem depender de um modelo externo.</p>
          </div>
          <div className="landing-assistant-demo" data-reveal aria-label="Exemplo ilustrativo de conversa com o Assistente Mint">
            <div className="landing-assistant-demo-head"><span className="landing-assistant-avatar"><Sparkles size={17} /></span><div><strong>Assistente Mint</strong><small>Exemplo de conversa · dados fictícios</small></div><span className="landing-assistant-demo-dot" /></div>
            <div className="landing-chat-example">
              <div className="landing-chat-user">Registre uma despesa de R$ 42 com almoço hoje.</div>
              <div className="landing-chat-reply"><span className="landing-chat-reply-label"><Sparkles size={13} /> Rascunho preparado</span><p>Confira os dados antes de salvar:</p>
                <div className="landing-draft-example"><div><span>Descrição</span><strong>Almoço</strong></div><div><span>Valor</span><strong>R$ 42,00</strong></div><div><span>Setor</span><strong>Alimentação</strong></div><div><span>Categoria</span><strong>Restaurantes</strong></div></div>
                <div className="landing-chat-confirm"><Check size={14} /> Confirmar e salvar</div>
              </div>
              <div className="landing-chat-insight"><span><BarChart3 size={13} /> EXEMPLO DE INSIGHT</span><p>Moradia representa 32% das suas saídas neste mês.</p><small>Calculado a partir dos registros fictícios desta demonstração.</small></div>
            </div>
            <div className="landing-assistant-demo-foot"><ShieldCheck size={14} /><span>O assistente propõe. Você decide.</span></div>
          </div>
        </div>
      </section>

      <section className="landing-section landing-product" id="produto">
        <div className="landing-section-heading" data-reveal>
          <p className="landing-eyebrow">MENOS ACHISMO, MAIS VISÃO</p>
          <h2>Um lugar para ver o todo,<br /><em>sem perder os detalhes.</em></h2>
          <p>Uma visão simples das suas finanças, alimentada pelas movimentações que você registra.</p>
        </div>
        <div className="landing-product-row" data-reveal>
          <div className="landing-product-copy">
            <span className="landing-index">01 / VISÃO GERAL</span>
            <h3>Seu mês, organizado em um só olhar.</h3>
            <p>Saldo consolidado, entradas, saídas e gráficos ajudam você a perceber o que mudou e onde seu dinheiro está indo.</p>
            <a href="#como-funciona" className="landing-inline-link">Entenda como funciona <ArrowRight size={15} /></a>
          </div>
          <div className="landing-product-visual">
            <div className="landing-mini-dashboard">
              <div className="landing-mini-top"><span>Visão geral</span><span>Este mês⌄</span></div>
              <div className="landing-mini-stats"><div><span>Saldo consolidado</span><strong>R$ 3.240,87</strong><small>Exemplo ilustrativo</small></div><div><span>Entradas no mês</span><strong className="positive">R$ 5.200,00</strong><small>Movimentações registradas</small></div><div><span>Saídas no mês</span><strong>R$ 1.959,13</strong><small>Movimentações registradas</small></div></div>
              <div className="landing-mini-chart"><div className="landing-mini-chart-label"><strong>Movimentação ao longo do tempo</strong><span>Entradas&nbsp; Saídas</span></div><svg viewBox="0 0 700 155" preserveAspectRatio="none" role="img" aria-label="Exemplo ilustrativo de movimentação ao longo do mês"><path d="M0 125 C80 108 90 93 145 103 S235 124 278 67 S350 90 400 57 S478 71 520 40 S610 68 700 22" fill="none" stroke="#359F82" strokeWidth="4" strokeLinecap="round"/><path d="M0 144 C65 130 110 135 155 117 S238 135 286 106 S360 117 409 96 S492 111 541 84 S633 103 700 72" fill="none" stroke="#a8c8bb" strokeWidth="3" strokeLinecap="round"/></svg><div className="landing-mini-axis"><span>01</span><span>07</span><span>14</span><span>21</span><span>31</span></div></div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section landing-how" id="como-funciona">
        <div className="landing-section-heading" data-reveal>
          <p className="landing-eyebrow">SIMPLES DE MANTER</p>
          <h2>Três passos para sair<br /><em>do automático.</em></h2>
        </div>
        <div className="landing-steps">
          {steps.map((step, index) => (
            <article className="landing-step" data-reveal key={step.number} style={{ "--reveal-delay": `${index * 100}ms` } as React.CSSProperties}>
              <span className="landing-step-number">{step.number}</span>
              <div className="landing-step-line"><i /></div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-section landing-features" id="clareza">
        <div className="landing-features-intro" data-reveal>
          <div><p className="landing-eyebrow">CLAREZA QUE ACOMPANHA VOCÊ</p><h2>Pequenos registros.<br /><em>Decisões mais conscientes.</em></h2></div>
          <p>Sem fórmula mágica. Só informação organizada para você construir uma rotina que faça sentido.</p>
        </div>
        <div className="landing-feature-grid">
          {featureCards.map(({ icon: Icon, title, description }, index) => (
            <article className="landing-feature-card" data-reveal key={title} style={{ "--reveal-delay": `${index * 75}ms` } as React.CSSProperties}>
              <span className="landing-feature-icon"><Icon size={19} strokeWidth={1.7} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="landing-feature-arrow"><ArrowUpRight size={16} /></span>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-clarity-band">
        <div className="landing-clarity-inner" data-reveal>
          <span className="landing-clarity-icon"><Leaf size={22} /></span>
          <div><p className="landing-eyebrow">NO SEU TEMPO, DO SEU JEITO</p><h2>Seu dinheiro não precisa<br />ser um mistério.</h2><p>Comece com o que você já sabe. Cada registro deixa seu panorama um pouco mais completo.</p></div>
          <div className="landing-clarity-points"><span><Check size={16} /> Sem conectar ao banco</span><span><Check size={16} /> Insights baseados nos seus registros</span><span><Check size={16} /> Confirmação antes de salvar pelo assistente</span></div>
          <Link className="landing-button landing-button-light" href="/signup">Organizar minhas finanças <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="landing-section landing-faq" id="duvidas">
        <div className="landing-faq-heading" data-reveal><p className="landing-eyebrow">ANTES DE COMEÇAR</p><h2>Ficou com alguma dúvida?</h2><p>Veja como o Mint funciona no dia a dia.</p></div>
        <div className="landing-faq-list" data-reveal>
          <details><summary>Preciso conectar minha conta bancária?<CircleHelp size={16} /></summary><p>Não. No momento, você registra suas movimentações manualmente e o Mint organiza os dados que você adiciona.</p></details>
          <details><summary>Como o Mint calcula os insights?<CircleHelp size={16} /></summary><p>Os números são calculados a partir das movimentações, categorias, orçamentos e recorrências registradas na sua conta. O assistente ajuda a consultar e entender esses dados.</p></details>
          <details><summary>O assistente pode criar lançamentos?<CircleHelp size={16} /></summary><p>Ele pode preparar um rascunho para você revisar. Setor, categoria e movimentação só são salvos depois da sua confirmação.</p></details>
          <details><summary>Posso começar aos poucos?<CircleHelp size={16} /></summary><p>Sim. Adicione seu saldo inicial e registre as movimentações que quiser acompanhar. A visão vai ficando mais completa conforme você usa.</p></details>
        </div>
      </section>

      <section className="landing-final-cta" data-reveal>
        <div className="landing-final-mark"><Image src="/brand/mint-isotipo-verde-profundo.svg" alt="" width={28} height={28} /></div>
        <p className="landing-eyebrow">O PRIMEIRO PASSO É SEU</p>
        <h2>Um pouco mais de clareza<br /><em>muda o jeito de seguir.</em></h2>
        <p>Comece a organizar sua vida financeira com o Mint Analytics.</p>
        <Link className="landing-button" href="/signup">Criar minha conta <ArrowRight size={17} /></Link>
        <span className="landing-final-login">Já tem uma conta? <Link href="/login">Entrar</Link></span>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-main">
          <div className="landing-footer-brand-column">
            <Link className="landing-footer-logo" href="/" aria-label="MINT, início"><Image src="/brand/mint-logo-verde-profundo.svg" alt="MINT" width={78} height={32} /></Link>
            <p>Mais clareza para cuidar do seu dinheiro, um passo de cada vez.</p>
            <Link className="landing-footer-cta" href="/signup">Comece por aqui <ArrowRight size={15} /></Link>
          </div>
          <nav className="landing-footer-column" aria-label="Produto">
            <strong>Produto</strong>
            <a href="#produto">Visão geral</a>
            <a href="#assistente">Assistente Mint</a>
            <a href="#como-funciona">Como funciona</a>
          </nav>
          <nav className="landing-footer-column" aria-label="Ajuda">
            <strong>Ajuda</strong>
            <a href="#duvidas">Perguntas frequentes</a>
            <a href="#clareza">Organização financeira</a>
          </nav>
          <nav className="landing-footer-column" aria-label="Acesso à conta">
            <strong>Sua conta</strong>
            <Link href="/signup">Criar conta</Link>
            <Link href="/login">Entrar</Link>
          </nav>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} Vero Softwares</span>
          <p><ShieldCheck size={14} /> Seus registros ficam sob seu controle.</p>
          <a href="#conteudo">Voltar ao início <ArrowUpRight size={14} /></a>
        </div>
      </footer>
    </main>
  );
}
