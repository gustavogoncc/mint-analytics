"use client";

import { FormEvent, useState } from "react";
import { Check, Send, Sparkles, X } from "lucide-react";

type Entry = { role: "user"|"assistant"; text: string };
type TransactionDraft = {
  description: string;
  amount: string;
  type: "INCOME"|"EXPENSE"|"";
  status: "PAID"|"PENDING";
  date: string;
  sectorName: string;
  categoryName: string;
};
const isTransactionRequest=(text:string)=>{
  const q=text.toLocaleLowerCase("pt-BR");
  if(/\b(quanto|qual|como|total|soma|resumo)\b/.test(q))return false;
  return /\b(crie|criar|registre|registrar|lance|lançar|adicione|adicionar|anote|anotar|paguei|recebi|gastei|comprei)\b/.test(q);
};

export function AssistantChat() {
  const [messages,setMessages]=useState<Entry[]>([]);
  const [message,setMessage]=useState("");
  const [draft,setDraft]=useState<TransactionDraft|null>(null);
  const [taxonomyNote,setTaxonomyNote]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");if(!message.trim()||draft)return;
    const question=message.trim();setMessage("");setMessages(v=>[...v,{role:"user",text:question}]);setBusy(true);
    try{
      if(isTransactionRequest(question)){
        const response=await fetch("/api/assistant/transactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"preview",message:question})});
        const data=await response.json();if(!response.ok)throw new Error(data.error||"Não consegui preparar o lançamento.");
        setDraft(data.draft);setTaxonomyNote(`Na confirmação, vou reutilizar setores/categorias existentes ou criar “${data.sectorWillBeCreated?data.draft.sectorName+" (novo)":data.draft.sectorName}” e “${data.categoryWillBeCreated?data.draft.categoryName+" (nova)":data.draft.categoryName}” se ainda não existirem.`);
        const missing:string[]=data.missing??[];
        setMessages(v=>[...v,{role:"assistant",text:missing.length?`Preparei o rascunho. Complete ou corrija: ${missing.join(", ")}. Nada será gravado até você confirmar.`:"Confira o rascunho abaixo. Setor, categoria e lançamento só serão salvos depois da sua confirmação."}]);
      }else{
        const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:question,history:messages.slice(-6)})});
        const data=await response.json();if(!response.ok)throw new Error(data.error||"Não foi possível responder.");setMessages(v=>[...v,{role:"assistant",text:data.answer}]);
      }
    }catch(e){setError(e instanceof Error?e.message:"O assistente está indisponível.");}
    finally{setBusy(false);}
  }

  function updateDraft(key:keyof TransactionDraft,value:string){setDraft(current=>current?{...current,[key]:value}:current);}
  async function confirmDraft(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!draft)return;setBusy(true);setError("");
    try{
      const response=await fetch("/api/assistant/transactions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode:"confirm",draft})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Não consegui salvar o lançamento.");
      const sectorAction=data.created.sectorCreated?"criado":"reutilizado";const categoryAction=data.created.categoryCreated?"criada":"reutilizada";
      setMessages(v=>[...v,{role:"assistant",text:`Lançamento de ${draft.type==="INCOME"?"entrada":"saída"} salvo: ${draft.description}, R$ ${draft.amount}, em ${draft.categoryName} / ${draft.sectorName}. Setor ${sectorAction}; categoria ${categoryAction}.`}]);
      setDraft(null);setTaxonomyNote("");
    }catch(e){setError(e instanceof Error?e.message:"Não foi possível confirmar o lançamento.");}
    finally{setBusy(false);}
  }
  function cancelDraft(){setDraft(null);setTaxonomyNote("");setError("");setMessages(v=>[...v,{role:"assistant",text:"Rascunho cancelado. Nenhum dado foi salvo."}]);}

  const suggestions=["Crie uma despesa de R$ 85: almoço no restaurante ontem","Mostre meus insights","Quanto da renda vai para recorrências?","Quais contas estão pendentes?"];
  return <div className="assistant-shell">
    <div className="assistant-welcome"><span className="assistant-mark"><Sparkles size={20}/></span><h2>Como posso ajudar?</h2><p>Consulte seus dados ou descreva um lançamento. Eu preparo setor, categoria e movimentação para você revisar antes de salvar. Sem IA externa.</p><div className="assistant-suggestions">{suggestions.map(text=><button type="button" key={text} onClick={()=>setMessage(text)} disabled={Boolean(draft)||busy}>{text}</button>)}</div></div>
    <div className="assistant-messages" aria-live="polite">{messages.map((m,i)=><div className={`assistant-message ${m.role}`} key={i}>{m.text}</div>)}{busy&&<div className="assistant-message assistant">Preparando…</div>}</div>
    {draft&&<form className="assistant-draft" onSubmit={confirmDraft}><div className="assistant-draft-heading"><strong>Revise antes de salvar</strong><button className="icon-button" type="button" onClick={cancelDraft} aria-label="Cancelar rascunho" title="Cancelar rascunho"><X size={15}/></button></div>
      <div className="assistant-draft-grid">
        <label>Descrição<input value={draft.description} onChange={e=>updateDraft("description",e.target.value)} required minLength={2} maxLength={160}/></label>
        <label>Valor (R$)<input value={draft.amount} onChange={e=>updateDraft("amount",e.target.value.replace(",","."))} inputMode="decimal" pattern="\d+(\.\d{1,2})?" required/></label>
        <label>Tipo<select value={draft.type} onChange={e=>updateDraft("type",e.target.value)} required><option value="">Selecione</option><option value="EXPENSE">Saída / despesa</option><option value="INCOME">Entrada / receita</option></select></label>
        <label>Data<input type="date" value={draft.date} onChange={e=>updateDraft("date",e.target.value)} required/></label>
        <label>Situação<select value={draft.status} onChange={e=>updateDraft("status",e.target.value)}><option value="PAID">Pago / recebido</option><option value="PENDING">Pendente</option></select></label>
        <label>Setor<input value={draft.sectorName} onChange={e=>updateDraft("sectorName",e.target.value)} required minLength={2} maxLength={80} placeholder="Ex.: Alimentação"/></label>
        <label>Categoria<input value={draft.categoryName} onChange={e=>updateDraft("categoryName",e.target.value)} required minLength={2} maxLength={80} placeholder="Ex.: Restaurantes"/></label>
      </div><p className="assistant-draft-note">{taxonomyNote}</p><div className="assistant-draft-actions"><button className="secondary-button" type="button" onClick={cancelDraft}>Cancelar</button><button className="primary-button" disabled={busy}><Check size={15}/>Confirmar e salvar</button></div>
    </form>}
    <form className="assistant-compose" onSubmit={submit}><div className="assistant-input-row"><textarea value={message} onChange={e=>setMessage(e.target.value)} maxLength={500} disabled={Boolean(draft)||busy} placeholder="Ex.: paguei R$ 120 de luz hoje" rows={2}/><button className="primary-button" disabled={busy||Boolean(draft)||!message.trim()} aria-label="Enviar pergunta"><Send size={16}/></button></div>{error&&<p className="assistant-error" role="alert">{error}</p>}</form>
  </div>;
}
