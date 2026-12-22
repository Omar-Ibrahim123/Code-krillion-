import type { Metadata, Viewport } from "next";
import "@fontsource/departure-mono/latin-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Core Dump",
  description: "Six coding questions a day, twenty seconds each. The rarer your answer, the deeper you fall into the computer.",
};

export const viewport: Viewport = { themeColor: "#14101f", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
