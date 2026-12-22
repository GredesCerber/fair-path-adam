import { Html, Head, Main, NextScript } from 'next/document';

// Script to prevent flash of incorrect theme
const themeScript = `
(function() {
  try {
    var theme = localStorage.getItem('fairpath-theme');
    var resolved = theme;
    if (!theme || theme === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.classList.add(resolved);
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
  } catch (e) {}
})();
`;

export default function Document() {
  return (
    <Html suppressHydrationWarning>
      <Head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&subset=cyrillic,cyrillic-ext&display=swap"
          rel="stylesheet"
        />
        <meta name="color-scheme" content="light dark" />
      </Head>
      <body className="bg-background text-foreground antialiased">
        {/* Theme initialization script - runs before React hydration */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
