import { ThemeProvider } from "@/components/theme-provider"
import "./globals.css"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="min-h-screen antialiased font-sans transition-colors duration-300 
        bg-gradient-to-br from-[#55b8be] to-white 
        dark:from-black dark:to-gray-100">
        
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <main className="w-full">
              {children}
            </main>
        </ThemeProvider>
        
      </body>
    </html>
  )
}