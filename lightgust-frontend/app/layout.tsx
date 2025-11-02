import type { Metadata } from "next";
import { Providers } from "./providers";
import Header from "@/components/Header";
import "./globals.css";
import "./layout.css";

export const metadata: Metadata = {
  title: "LightGust Timesheet",
  description: "Encrypted Time & Cost Aggregation for Teams using FHEVM",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans bg-gray-50 text-gray-900">
        <Providers>
          <Header />
          {children}
        </Providers>
      </body>
    </html>
  );
}

