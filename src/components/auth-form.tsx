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

  async function handleGoogle() {
    setMessage("");
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl() },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível iniciar o acesso com Google.");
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
      <button className="google-button" type="button" onClick={handleGoogle} disabled={busy}>
        <GoogleMark />{busy ? "Conectando…" : "Continuar com Google"}
      </button>
      <div className="auth-divider"><span>ou use seu e-mail</span></div>
      <form onSubmit={handleSubmit}>
        {isSignup && <div className="field"><label htmlFor="full-name">Nome</label><input id="full-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Como podemos chamar você?" /></div>}
        <div className="field"><label htmlFor="email">E-mail</label><input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" /></div>
        <div className="field"><label htmlFor="password">Senha</label><input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? "Pelo menos 8 caracteres" : "Sua senha"} /></div>
        {isSignup && <div className="field"><label htmlFor="confirm-password">Confirme sua senha</label><input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Digite a senha novamente" /></div>}
        {message && <div className="auth-message" role="alert">{message}</div>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Aguarde…" : isSignup ? "Criar conta com e-mail" : "Entrar com e-mail"}</button>
      </form>
      <p className="auth-switch">{isSignup ? "Já tem uma conta?" : "Ainda não tem conta?"} <Link className="auth-text-link" href={isSignup ? "/login" : "/signup"}>{isSignup ? "Entrar" : "Criar conta"}</Link></p>
    </>
  );
}

function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.01 46.98 31.86 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.45-4.88 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>;
}
