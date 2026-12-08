import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";

export const metadata: Metadata = { title: "Criar conta" };

export default function SignupPage() {
  return <AuthPage eyebrow="Etapa 1 de 2" title="Crie sua conta" description="Comece com seu nome, e-mail e uma senha segura."><AuthForm mode="signup" /><p className="auth-note">Depois, confirme seu e-mail para acessar o Mint Analytics.</p></AuthPage>;
}
