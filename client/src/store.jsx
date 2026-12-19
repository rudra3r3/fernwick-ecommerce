import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const Auth = createContext();
const Cart = createContext();
export const useAuth = () => useContext(Auth);
export const useCart = () => useContext(Cart);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('token')) return setReady(true);
    api('/auth/me').then((d) => setUser(d.user)).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  const start = ({ token, user }) => { localStorage.setItem('token', token); setUser(user); };
  const logout = () => { localStorage.removeItem('token'); setUser(null); };
  return <Auth.Provider value={{ user, ready, start, logout }}>{children}</Auth.Provider>;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));
  useEffect(() => localStorage.setItem('cart', JSON.stringify(items)), [items]);

  const add = (product, qty = 1) => setItems((cur) => {
    const found = cur.find((i) => i.product._id === product._id);
    if (found) return cur.map((i) => i === found ? { ...i, qty: Math.min(i.qty + qty, product.stock) } : i);
    return [...cur, { product, qty }];
  });
  const setQty = (id, qty) => setItems((cur) => cur.map((i) => i.product._id === id ? { ...i, qty: Math.max(1, Math.min(qty, i.product.stock)) } : i));
  const remove = (id) => setItems((cur) => cur.filter((i) => i.product._id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const total = items.reduce((n, i) => n + i.qty * i.product.price, 0);

  return <Cart.Provider value={{ items, add, setQty, remove, clear, count, total }}>{children}</Cart.Provider>;
}
