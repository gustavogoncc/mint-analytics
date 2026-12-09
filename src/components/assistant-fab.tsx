import Link from "next/link";
import { MessageCircle, Sparkles } from "lucide-react";

export function AssistantFab(){return <Link href="/assistant" className="assistant-fab" aria-label="Abrir assistente financeiro"><Sparkles size={16}/><span>Assistente</span><MessageCircle size={15}/></Link>;}
