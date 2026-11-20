import { Navigate } from 'react-router-dom'
import { getSession } from '../api'

/**
 * ProtectedRoute Component
 * Guards routes to:
 * - Redirect unauthenticated users to /login
 * - Redirect unauthorized users to their default pages
 * 
 * Usage:
 *   <Route element={<ProtectedRoute requiredRoles={['SHOP_ADMIN']}><AdminPage /></ProtectedRoute>} />
 * 
 * Role Hierarchy:
 * - SHOP_ADMIN (OWNER) can access everything: admin, POS, etc.
 * - MANAGER can access admin and POS
 * - CASHIER, CHEF, WAITER can access POS
 * - AUDITOR has read-only admin access
 * - STOREKEEPER has dedicated storekeeper page
 */
export default function ProtectedRoute({ children, requiredRoles = ['SHOP_ADMIN', 'MANAGER', 'AUDITOR'] }) {
  const session = getSession()

  console.log('[ProtectedRoute] path=%s | role=%s | hasToken=%s | requiredRoles=%s',
    window.location.pathname,
    session?.role,
    !!session?.token,
    JSON.stringify(requiredRoles)
  )

  // Not authenticated
  if (!session?.token) {
    console.warn('[ProtectedRoute] ❌ No token → /login')
    return <Navigate to="/login" replace />
  }

  // Role hierarchy: SHOP_ADMIN (OWNER) can access any route that allows MANAGER or CASHIER
  const canAccess =
    requiredRoles.includes(session.role) ||
    (session.role === 'SHOP_ADMIN' && (requiredRoles.includes('MANAGER') || requiredRoles.includes('CASHIER') || requiredRoles.includes('CHEF'))) ||
    session.role === 'PLATFORM_ADMIN'

  console.log('[ProtectedRoute] canAccess=%s for role=%s', canAccess, session.role)

  // Not authorized for this route
  if (!canAccess) {
    const roleRoutes = {
      CASHIER: '/app/pos/new-order',
      CHEF: '/app/chef',
      STOREKEEPER: '/app/storekeeper',
      AUDITOR: '/app/auditor',
      WAITER: '/app/pos/new-order',
      PLATFORM_ADMIN: '/admin',
      SHOP_ADMIN: '/app/admin/overview',
      MANAGER: '/app/admin/overview',
    }
    const fallback = roleRoutes[session.role] || '/login'
    console.warn('[ProtectedRoute] ❌ Access denied for role=%s → redirecting to %s', session.role, fallback)
    return <Navigate to={fallback} replace />
  }

  console.log('[ProtectedRoute] ✅ Access granted for role=%s', session.role)
  return children
}
