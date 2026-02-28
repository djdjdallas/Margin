import "./globals.css";

export const metadata = {
  title: "Margin Lens",
  description: "Per-product profit margin analyzer for Shopify merchants",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
