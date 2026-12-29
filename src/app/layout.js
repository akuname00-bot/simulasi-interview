import './globals.css';

export const metadata = {
  title: 'Interview AI - Solusi Cerdas Wawancara Anda',
  description: 'Simulasi wawancara kerja interaktif dengan AI dan NLP.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col font-sans antialiased bg-[#f6f5ef] text-[#111827]">
        {children}
      </body>
    </html>
  );
}