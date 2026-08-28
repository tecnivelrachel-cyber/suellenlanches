import type { Metadata, Viewport } from 'next';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import { storeSettings } from '@/lib/catalog';
import './globals.css';
import './ui.css';

export const metadata: Metadata = {
  title: `${storeSettings.name} | Delivery`,
  description: `Peça online no ${storeSettings.name}. Lanches, pizzas, porções e bebidas com entrega rápida.`,
  manifest: '/manifest.webmanifest',
  icons: { icon: '/favicon.svg', apple: '/branding/logo-suellen.png' },
  openGraph: {
    title: `${storeSettings.name} | Delivery`,
    description: 'Cardápio completo, pedido rápido e entrega na sua casa.',
    type: 'website',
    locale: 'pt_BR',
    siteName: storeSettings.name,
  },
};

export const viewport: Viewport = {
  themeColor: '#d51f26',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="skip-link" href="#conteudo">Ir para o cardápio</a>
        <ToastProvider>
          <CartProvider>{children}</CartProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
