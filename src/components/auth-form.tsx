"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AuthFormProps = { mode: "login" | "signup"; initialError?: string };

export function AuthForm({ mode, initialError }: AuthFormProps) {
  const isSignup = mode === "signup";
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState(initialError ?? "");
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  const callbackUrl = () => `${window.location.origin}/auth/callback?next=%2Fdashboard`;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (isSignup && password !== confirmPassword) {
      setMessage("As senhas não coincidem.");
      return;
    }

    setBusy(true);
    try {
      const supabase = createClient();
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: callbackUrl(),
            data: { full_name: name.trim() },
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          setComplete(true);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/dashboard");
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir. Confira seus dados e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  if (complete) {
    return (
      <div className="auth-complete" role="status">
        <span className="auth-step">Etapa 2 de 2</span>
        <h3>Confirme seu e-mail</h3>
        <p>Enviamos um link para <strong>{email}</strong>. Abra a mensagem para confirmar seu cadastro e acessar sua conta.</p>
        <Link className="auth-text-link" href="/login">Voltar para entrar</Link>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit}>
        {isSignup && <div className="field"><label htmlFor="full-name">Nome</label><input id="full-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos chamar você?" /></div>}
        <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" /></div>
        <div className="field"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? "Pelo menos 8 caracteres" : "Sua senha"} /></div>
        {isSignup && <div className="field"><label htmlFor="confirm-password">Confirme sua senha</label><input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Digite a senha novamente" /></div>}
        {message && <div className="auth-message" role="alert">{message}</div>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Aguarde…" : isSignup ? "Criar conta" : "Entrar"}</button>
      </form>
      <p className="auth-switch">{isSignup ? "Já tem uma conta?" : "Ainda não tem conta?"} <Link className="auth-text-link" href={isSignup ? "/login" : "/signup"}>{isSignup ? "Entrar" : "Criar conta"}</Link></p>
    </>
  );
}
