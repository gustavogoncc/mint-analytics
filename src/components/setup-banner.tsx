import { CircleAlert } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export function SetupBanner() {
  if (isSupabaseConfigured()) return null;
  return <div className="setup-banner"><CircleAlert size={15} /><span><strong>Configuração local:</strong> adicione as variáveis do Supabase no arquivo <code>.env</code> para ativar autenticação e proteger esta área.</span></div>;
}
