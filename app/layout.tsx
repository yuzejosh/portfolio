import type { Metadata, Viewport } from "next";
import { Host_Grotesk } from "next/font/google";
import Shell from "@/components/Shell";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Host_Grotesk({ subsets: ["latin"], weight: "400", variable: "--font-host" });

export const metadata: Metadata = {
  title: { default: `${site.name}, software engineer`, template: `%s, ${site.name}` },
  description: site.statement.join(" "),
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

/* Runs before first paint, so a visitor who left the lights off does not get a white flash. */
const restoreLights = `try{if(localStorage.getItem("lights")==="off")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: restoreLights }} />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
