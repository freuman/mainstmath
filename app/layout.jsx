import "./globals.css";

export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://mainstmath.com"),
  title: "Main Street Math | Math tutoring and enrichment in Nyack",
  description: "Small-group math tutoring and hands-on enrichment for students in grades 2–6, Mondays at 70 Main St, Nyack, NY.",
  icons: {
    icon: [{ url: "/favicon-32.png", sizes: "32x32" }, { url: "/favicon-16.png", sizes: "16x16" }],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Main Street Math",
    description: "Small-group math tutoring and enrichment for grades 2–6 in Nyack, NY.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Main Street Math" }],
    url: "https://www.mainstmath.com",
    siteName: "Main Street Math",
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/og-image.png"] },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500&display=swap" rel="stylesheet" />
      </head>
      <body>
        <nav aria-label="Main">
          <div className="wrap">
            <a className="mark" href="/"><img src="/mainstmath-oneline.svg" alt="Main Street Math" /></a>
            <ul>
              <li><a href="/#programs">Programs</a></li>
              <li><a href="/#schedule">Schedule</a></li>
              <li><a href="/#pricing">Pricing</a></li>
              <li><a href="/#faq">Questions</a></li>
            </ul>
            <a className="btn p" href="/register">Register</a>
          </div>
        </nav>
        {children}
        <footer>
          <div className="wrap">
            <img src="/mainstmath-oneline.svg" alt="Main Street Math" />
            <span>© {new Date().getFullYear()} Main Street Math</span>
            <span>70 Main St, 3rd floor, Nyack, NY</span>
            <span>Questions? Call or text <a href="tel:+19173649949">917-364-9949</a> or email <a href="mailto:hello@mainstmath.com">hello@mainstmath.com</a></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
