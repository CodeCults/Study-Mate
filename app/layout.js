import './globals.css';

export const metadata = {
  title: 'Study Mate - AI Destekli Çalışma Asistanı',
  description: 'Yapay zeka destekli kişiselleştirilmiş çalışma planları, quiz ve not özetleme özellikleriyle başarıya ulaş',
}

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  )
}
