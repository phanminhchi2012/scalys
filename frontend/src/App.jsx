import { lazy } from 'react'
import AdminGate from './components/AdminGate.jsx'
import AdminReturnBanner from './components/AdminReturnBanner.jsx'
import ChatWidget from './components/ChatWidget.jsx'
import ScrollProgress from './components/ScrollProgress.jsx'
import ThemeSwitcher from './components/ThemeSwitcher.jsx'
import CatalogPage from './pages/CatalogPage.jsx'

const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage.jsx'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'))

const publicPages = {
  '/account': lazy(() => import('./pages/AccountPage.jsx')),
  '/cart': lazy(() => import('./pages/CartPage.jsx')),
  '/contact': lazy(() => import('./pages/ContactPage.jsx')),
  '/order-lookup': lazy(() => import('./pages/OrderLookupPage.jsx')),
  '/orders/payment-result': lazy(() => import('./pages/VnpayResultPage.jsx')),
  '/orders/thank-you': lazy(() => import('./pages/OrderThankYouPage.jsx')),
  '/orders/zalopay-result': lazy(() => import('./pages/ZalopayResultPage.jsx')),
  '/warranty': lazy(() => import('./pages/WarrantyPage.jsx')),
}

const adminPages = {
  '/admin': lazy(() => import('./pages/AdminHomePage.jsx')),
  '/admin/audit': lazy(() => import('./pages/AdminAuditPage.jsx')),
  '/admin/contacts': lazy(() => import('./pages/AdminContactsPage.jsx')),
  '/admin/orders': lazy(() => import('./pages/AdminOrdersPage.jsx')),
  '/admin/products': lazy(() => import('./pages/AdminProductsPage.jsx')),
  '/admin/promotions': lazy(() => import('./pages/AdminPromotionsPage.jsx')),
  '/admin/users': lazy(() => import('./pages/AdminUsersPage.jsx')),
  '/admin/warranties': lazy(() => import('./pages/AdminWarrantiesPage.jsx')),
}

// Login and registration open as a panel on the home page.
const loginPanels = { '/login': 'login', '/admin/login': 'login', '/register': 'register' }

function redirectTarget(path) {
  if (path === '/account/google-complete') return '/'
  if (!loginPanels[path]) return null
  const params = new URLSearchParams(window.location.search)
  params.set('auth', loginPanels[path])
  return `/?${params}`
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'

  const target = redirectTarget(path)
  if (target) {
    window.location.replace(target)
    return null
  }

  const AdminPage = adminPages[path]
  if (AdminPage)
    return (
      <AdminGate>
        <AdminPage />
      </AdminGate>
    )

  if (path === '/' || path === '/index.html')
    return (
      <PublicPage themeInHeader>
        <CatalogPage />
      </PublicPage>
    )

  const productId = path.match(/^\/products\/([^/]+)$/)?.[1]
  if (productId)
    return (
      <PublicPage>
        <ProductDetailPage id={productId} />
      </PublicPage>
    )

  const Page = publicPages[path] ?? NotFoundPage
  return (
    <PublicPage>
      <Page />
    </PublicPage>
  )
}

function PublicPage({ children, themeInHeader = false }) {
  return (
    <>
      <ScrollProgress />
      <AdminReturnBanner />
      {children}
      {!themeInHeader && <ThemeSwitcher />}
      <ChatWidget />
    </>
  )
}
