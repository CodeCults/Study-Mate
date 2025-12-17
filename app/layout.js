import './globals.css'

export const metadata = {
  title: 'StudyMate - AI Destekli Çalışma Asistanı',
  description: 'Yapay zeka destekli çalışma asistanınla başarıya giden yolu keşfet',
}

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  )
}
