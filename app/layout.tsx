import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ShellFrame } from "@/components/app-shell/shell-frame";
import { MotionProvider } from "@/components/motion/provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "OPTIDOSE: right demulsifier dose, right product",
  description:
    "Find the right demulsifier dose and product for each injection point, from lab results only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground tabular-nums">
        <MotionProvider>
          <ShellFrame>{children}</ShellFrame>
        </MotionProvider>
      </body>
    </html>
  );
}
