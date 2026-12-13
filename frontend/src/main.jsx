import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, Outlet } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import { useFetch, Status } from './api'
import * as C from './customer'
import * as A from './admin'

function Guard({ user, admin }) {
  if (!user) return <Navigate to="/login" />
  return !!user.is_staff === admin ? <Outlet /> : <Navigate to="/" />
}

function App() {
  const me = useFetch(localStorage.getItem('token') ? '/me/' : '/categories/')
  if (me.loading) return <Status loading />
  const user = me.data?.username ? me.data : null
  const links = !user ? [['/menu', 'Menu'], ['/login', 'Login'], ['/register', 'Register']]
    : user.is_staff ? [['/admin', 'Dashboard'], ['/admin/categories', 'Categories'], ['/admin/foods', 'Foods'],
        ['/admin/tables', 'Tables'], ['/admin/customers', 'Customers'], ['/admin/orders', 'Orders'],
        ['/admin/payments', 'Payments'], ['/admin/reports', 'Reports']]
    : [['/menu', 'Menu'], ['/cart', 'Cart'], ['/orders', 'My Orders'], ['/profile', 'Profile']]
  const logout = () => { localStorage.removeItem('token'); location.href = '/' }
  return <BrowserRouter>
    <nav className="navbar bg-dark" data-bs-theme="dark"><div className="container gap-2">
      <Link className="navbar-brand" to="/">Restaurant</Link>
      <div className="navbar-nav flex-row flex-wrap gap-3">
        {links.map(([to, text]) => <NavLink key={to} end className="nav-link" to={to}>{text}</NavLink>)}
        {user && <button className="btn btn-sm btn-outline-light" onClick={logout}>Logout</button>}
      </div>
    </div></nav>
    <main className="container py-4"><Routes>
      <Route path="/" element={user?.is_staff ? <Navigate to="/admin" /> : <C.Home />} />
      <Route path="/menu" element={<C.Menu user={user} />} />
      <Route path="/foods/:id" element={<C.FoodDetails user={user} />} />
      <Route path="/login" element={<C.Auth />} />
      <Route path="/register" element={<C.Auth register />} />
      <Route element={<Guard user={user} admin={false} />}>
        <Route path="/cart" element={<C.Cart />} />
        <Route path="/checkout" element={<C.Checkout />} />
        <Route path="/orders" element={<C.MyOrders />} />
        <Route path="/profile" element={<C.Profile />} />
      </Route>
      <Route path="/orders/:id" element={user ? <C.OrderDetails /> : <Navigate to="/login" />} />
      <Route element={<Guard user={user} admin />}>
        <Route path="/admin" element={<A.Dashboard />} />
        {['categories', 'foods', 'tables'].map(k => <Route key={k} path={`/admin/${k}`} element={<A.Manage key={k} kind={k} />} />)}
        <Route path="/admin/customers" element={<A.Customers />} />
        <Route path="/admin/orders" element={<A.Orders />} />
        <Route path="/admin/payments" element={<A.Orders payments />} />
        <Route path="/admin/reports" element={<A.Reports />} />
      </Route>
      <Route path="*" element={<p>Page not found.</p>} />
    </Routes></main>
  </BrowserRouter>
}
createRoot(document.getElementById('root')).render(<App />)
