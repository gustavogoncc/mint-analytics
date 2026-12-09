import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { AssistantFab } from "@/components/assistant-fab";

export default async function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const localPreview = process.env.NODE_ENV === "development" && process.env.MINT_PREVIEW_MODE === "true";
  let profileName = localPreview ? "Conta de demonstração" : "Seu espaço";
  const configured = isSupabaseConfigured();

  if (!localPreview && !configured && process.env.NODE_ENV === "production") redirect("/login?setup=required");

  if (configured && !localPreview) {
    const supabase = await createServerSupabaseClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/login");
    profileName = user.user_metadata?.full_name || user.email || "Minha conta";
  }

  return (
    <div className="app-frame">
      <AppSidebar profileName={profileName} />
      <main className="main-area">{children}</main>
      {!localPreview && <AssistantFab />}
    </div>
  );
}
