import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexo · Agente de conocimiento interno",
  description: "Asistente corporativo fundamentado en documentos internos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
