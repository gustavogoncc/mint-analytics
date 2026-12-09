import Link from "next/link";
import Image from "next/image";
import {
  ArrowDownUp, BarChart3, Bell, CircleHelp, LayoutDashboard,
  Lightbulb, LogOut, MessageCircle, Settings2, Tags, Wallet, WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { signOut } from "@/app/actions/auth";

type NavEntry = { label: string; icon: LucideIcon; href?: string; active?: boolean };
const sections: { title: string; links: NavEntry[] }[] = [
  { title: "INÍCIO", links: [{ label: "Visão geral", href: "/dashboard", icon: LayoutDashboard, active: true }] },
  { title: "ORGANIZAÇÃO", links: [
    { label: "Lançamentos", icon: ArrowDownUp, href: "/transactions" },
    { label: "Setores e categorias", icon: Tags, href: "/sectors" },
    { label: "Recorrências", icon: WalletCards, href: "/recurring" },
    { label: "Orçamentos", icon: Wallet, href: "/budgets" },
  ] },
  { title: "ANÁLISE", links: [
    { label: "Relatórios", icon: BarChart3, href: "/reports" },
    { label: "Insights", icon: Lightbulb, href: "/insights" },
    { label: "Assistente", icon: MessageCircle, href: "/assistant" },
  ] },
];

export function AppSidebar({ profileName }: { profileName: string }) {
  const initials = profileName.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "MA";

  return (
    <aside className="sidebar">
      <Link href="/dashboard" className="brand" aria-label="MINT, início">
        <Image className="brand-logo" src="/brand/mint-logo-verde-profundo.svg" alt="MINT" width={75} height={31} priority />
      </Link>

      <div className="sidebar-navigation">
      {sections.map((section) => (
        <div key={section.title} style={{ marginBottom: 23 }}>
          <div className="nav-label">{section.title}</div>
          <nav className="nav-list" aria-label={section.title}>
            {section.links.map((item) => {
              const Icon = item.icon;
              return item.href ? (
                <Link key={item.label} href={item.href} className={`nav-link${item.active ? " active" : ""}`} aria-current={item.active ? "page" : undefined}>
                  <Icon size={16} strokeWidth={1.8} />{item.label}
                </Link>
              ) : (
                <div key={item.label} className="nav-link disabled" aria-disabled="true" title="Disponível em uma próxima etapa">
                  <Icon size={16} strokeWidth={1.8} />{item.label}<span className="soon">em breve</span>
                </div>
              );
            })}
          </nav>
        </div>
      ))}
      </div>

      <div className="sidebar-footer">
        <div className="nav-list">
          <Link href="/settings" className="nav-link"><Settings2 size={16} strokeWidth={1.8} />Configurações</Link>
          <div className="nav-link disabled" aria-disabled="true"><Bell size={16} strokeWidth={1.8} />Notificações</div>
        </div>
        <div className="help-card"><strong>Precisa de ajuda?</strong><p>Estamos preparando uma experiência simples para organizar suas finanças.</p><span className="help-coming-soon"><CircleHelp size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />Canal de suporte em breve</span></div>
        <div className="profile-chip">
          <span className="profile-avatar">{initials}</span>
          <div className="profile-copy"><strong>{profileName}</strong><span>Conta pessoal</span></div>
          <form action={signOut}><button className="icon-button" type="submit" aria-label="Sair" title="Sair"><LogOut size={14} /></button></form>
        </div>
      </div>
    </aside>
  );
}
