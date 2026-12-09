"use client";

import { FormEvent, useState } from "react";
import { Send, Sparkles } from "lucide-react";

type Entry = { role: "user"|"assistant"; text: string };
export function AssistantChat() {
  const [messages,setMessages]=useState<Entry[]>([]);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");if(!message.trim())return;
    const question=message.trim();setMessage("");setMessages(v=>[...v,{role:"user",text:question}]);setBusy(true);
    try{const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:question})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Não foi possível responder.");setMessages(v=>[...v,{role:"assistant",text:data.answer}]);}
    catch(e){setError(e instanceof Error?e.message:"O assistente está indisponível.");}
    finally{setBusy(false);}
  }
  const suggestions=["Como crio um lançamento?","Quanto gastei neste mês?","Como organizo por categorias?"];
  return <div className="assistant-shell"><div className="assistant-welcome"><span className="assistant-mark"><Sparkles size={20}/></span><h2>Como posso ajudar?</h2><p>Ajuda rápida sobre o Mint e respostas calculadas a partir dos seus lançamentos. Nenhum dado é enviado a uma IA externa.</p><div className="assistant-suggestions">{suggestions.map(text=><button type="button" key={text} onClick={()=>setMessage(text)}>{text}</button>)}</div></div>
    <div className="assistant-messages" aria-live="polite">{messages.map((m,i)=><div className={`assistant-message ${m.role}`} key={i}>{m.text}</div>)}{busy&&<div className="assistant-message assistant">Analisando seus dados…</div>}</div>
    <form className="assistant-compose" onSubmit={submit}><div className="assistant-input-row"><textarea value={message} onChange={e=>setMessage(e.target.value)} maxLength={500} placeholder="Ex.: quanto gastei por categoria este mês?" rows={2}/><button className="primary-button" disabled={busy||!message.trim()} aria-label="Enviar pergunta"><Send size={16}/></button></div>{error&&<p className="assistant-error" role="alert">{error}</p>}</form>
  </div>;
}
