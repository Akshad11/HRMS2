import type { Metadata } from "next";
import { BrandingProvider } from "@/components/providers/BrandingProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ThemeSync } from "@/components/providers/ThemeSync";
import { AuthGuard } from "@/components/guards/guards";
import { ToastContainer } from "@/components/ui/ToastContainer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rostryx — Enterprise HRMS & Workforce Platform",
  description: "Rostryx Multi-Tenant HRMS, Payroll, Attendance, and Compliance Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full">
        <QueryProvider>
          <ThemeSync>
            <BrandingProvider>
              <AuthGuard>
                {children}
                <ToastContainer />
              </AuthGuard>
            </BrandingProvider>
          </ThemeSync>
        </QueryProvider>
      </body>
    </html>
  );
}
