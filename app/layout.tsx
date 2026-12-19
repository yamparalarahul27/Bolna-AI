import "@fontsource/allo/400.css";
import "@fontsource/allo/500.css";
import "@fontsource/allo/600.css";
import "@fontsource/allo/700.css";
import "./globals.css";
export const metadata = {
  title: "Mantri Energia | Bolna CRM",
  description:
    "A real estate CRM that turns Bolna voice agent calls into buyer profiles, scheduled follow-ups and site visits.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
