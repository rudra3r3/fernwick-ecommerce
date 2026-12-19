import { Link, NavLink, Route, Routes } from 'react-router-dom';
import { useAuth, useCart } from './store';
import { Home, ProductPage, CartPage, AuthPage, Orders, Admin } from './pages';

export default function App() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  return (
    <>
      <header className="bar">
        <Link to="/" className="logo">Fernwick</Link>
        <nav>
          <NavLink to="/cart">Cart ({count})</NavLink>
          {user ? (
            <>
              <NavLink to="/orders">Orders</NavLink>
              {user.isAdmin && <NavLink to="/admin">Admin</NavLink>}
              <button className="link" onClick={logout}>Log out</button>
            </>
          ) : (
            <NavLink to="/login">Log in</NavLink>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<p>Page not found. <Link to="/">Back to the shop</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
