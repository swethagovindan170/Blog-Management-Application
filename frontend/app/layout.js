import Link from "next/link";
import "./globals.css";

export const metadata = { title: "Blog Manager", description: "Manage your blog posts" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="nav">
          <div className="wrap nav-in">
            <Link href="/" className="logo"><span className="logo-mark">✎</span>Blog Manager</Link>
            <Link href="/posts/new" className="btn primary">+ New Post</Link>
          </div>
        </header>
        <main className="wrap">{children}</main>
      </body>
    </html>
  );
}
