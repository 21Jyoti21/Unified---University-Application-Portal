import './globals.css'
import { Inter } from 'next/font/google'
import ToasterComponent from '@/components/Toaster'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Unified University Application Portal',
  description: 'Apply to multiple universities with ease',
  icons: {
    icon: '/favicon.ico',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <ToasterComponent />
      </body>
    </html>
  )
}


