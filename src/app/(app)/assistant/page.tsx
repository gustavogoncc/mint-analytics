import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AssistantChat } from "@/components/assistant-chat";

export default async function AssistantPage() {
  const supabase=await createServerSupabaseClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user)redirect("/login");
  return <><header className="topbar"><div className="breadcrumb">Análise / <strong>Assistente</strong></div></header><div className="content assistant-page"><div className="page-heading"><div><p className="eyebrow">Ajuda local</p><h1>Assistente Mint</h1><p>Respostas frequentes e consultas simples, sem serviços externos.</p></div></div><AssistantChat/></div></>;
}
