import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ authError?: string }> }) {
  const { authError } = await searchParams;
  const initialError = authError === "1" ? "Não foi possível concluir seu acesso. Tente novamente." : undefined;
  return <AuthPage eyebrow="Bem-vindo de volta" title="Entre na sua conta" description="Acesse seu espaço financeiro com segurança."><AuthForm mode="login" initialError={initialError} /><p className="auth-note">Ao continuar, seus dados permanecem protegidos pela sua conta pessoal.</p></AuthPage>;
}
