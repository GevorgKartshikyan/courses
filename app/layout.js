import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import TopBar from "../components/TopBar";

export const metadata = {
  title: "Bitrix24 CRM ուսուցում",
  description: "Անվճար նախնական դասընթաց Bitrix24 CRM ներդրման մասնագետների համար",
};

export default function RootLayout({ children }) {
  return (
    <html lang="hy" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <TopBar />
          <main style={{ maxWidth: 1080, margin: "0 auto", padding: "0 18px 80px" }}>
            {children}
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
