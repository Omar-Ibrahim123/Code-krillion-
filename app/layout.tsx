import type { Metadata, Viewport } from "next";
import "@fontsource/jersey-10/latin-400.css";
import "@fontsource/jersey-15/latin-400.css";
import "@fontsource/departure-mono/latin-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bare Metal",
  description: "Six coding questions a day, twenty seconds each. The rarer your answer, the further you fall into the machine.",
};

export const viewport: Viewport = { themeColor: "#1b1426", colorScheme: "light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
