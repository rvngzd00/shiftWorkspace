import './style.css'
export const metadata = {
  icons: { icon: 'data:,' },
  title: 'SHIFT WORKSHOP · Editor',
  robots: { index: false, follow: false },
}
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
