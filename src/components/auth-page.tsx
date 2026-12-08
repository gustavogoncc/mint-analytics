import Image from "next/image";

type AuthPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
};

export function AuthPage({ eyebrow, title, description, children }: AuthPageProps) {
  return (
    <main className="auth-page">
      <section className="auth-aside">
        <div className="auth-brand">
          <Image src="/brand/mint-logo-verde-profundo.svg" alt="MINT" width={88} height={36} priority />
          <span>Analytics</span>
        </div>
        <div><p className="auth-aside-kicker">Finanças pessoais, com clareza</p><h1>Um jeito mais claro de cuidar do seu dinheiro.</h1><p>Organize sua vida financeira com informações simples, confiáveis e feitas para você.</p></div>
        <small>© 2026 Vero Softwares</small>
      </section>
      <section className="auth-main"><div className="auth-card"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p>{children}</div></section>
    </main>
  );
}
