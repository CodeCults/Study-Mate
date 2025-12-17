import './globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'StudyMate - AI Destekli Çalışma Asistanı',
  description: 'Yapay zeka destekli çalışma asistanınla başarıya giden yolu keşfet',
}

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
