import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mint Analytics", template: "%s · Mint Analytics" },
  description: "Organize suas finanças pessoais com clareza e confiança.",
  applicationName: "Mint Analytics",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
