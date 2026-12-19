import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from './api';
import { useAuth, useCart } from './store';

const CATEGORIES = ['Plants', 'Pots', 'Tools'];

function useLoad(path, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const reload = () => api(path).then(setData).catch((e) => setError(e.message));
  useEffect(() => { reload(); }, deps); // eslint-disable-line
  return { data, error, reload };
}

export function Home() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 250); return () => clearTimeout(t); }, [q]);
  const { data, error } = useLoad(`/products?q=${encodeURIComponent(debounced)}&category=${category}`, [debounced, category]);
  const { add } = useCart();

  return (
    <>
      <h1>Plants that survive your apartment</h1>
      <div className="filters">
        <input placeholder="Search plants, pots, tools" value={q} onChange={(e) => setQ(e.target.value)} />
        {['', ...CATEGORIES].map((c) => (
          <button key={c} className={c === category ? 'chip on' : 'chip'} onClick={() => setCategory(c)}>{c || 'All'}</button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      {data && !data.length && <p>Nothing matches that search. Try a different word or clear the filter.</p>}
      <div className="grid">
        {data?.map((p) => (
          <article key={p._id} className="card">
            <Link to={`/product/${p._id}`}><img src={p.image} alt={p.name} /></Link>
            <h3>{p.name}</h3>
            <p className="muted">{p.category}</p>
            <div className="row">
              <strong>{money(p.price)}</strong>
              <button disabled={!p.stock} onClick={() => add(p)}>{p.stock ? 'Add to cart' : 'Sold out'}</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

export function ProductPage() {
  const { id } = useParams();
  const { data: p, error } = useLoad(`/products/${id}`, [id]);
  const { add } = useCart();
  const nav = useNavigate();
  if (error) return <p className="error">{error}</p>;
  if (!p) return <p>Loading</p>;
  return (
    <div className="detail">
      <img src={p.image} alt={p.name} />
      <div>
        <h1>{p.name}</h1>
        <p className="muted">{p.category} · {p.stock ? `${p.stock} in stock` : 'Sold out'}</p>
        <p>{p.description}</p>
        <h2>{money(p.price)}</h2>
        <button disabled={!p.stock} onClick={() => { add(p); nav('/cart'); }}>Add to cart</button>
      </div>
    </div>
  );
}

export function CartPage() {
  const { items, setQty, remove, clear, total } = useCart();
  const { user } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function checkout() {
    if (!user) return nav('/login');
    setBusy(true); setError('');
    try {
      await api('/orders', { method: 'POST', body: { items: items.map((i) => ({ productId: i.product._id, qty: i.qty })) } });
      clear(); nav('/orders');
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }

  if (!items.length) return <><h1>Your cart</h1><p>Your cart is empty. <Link to="/">Find a plant</Link></p></>;
  return (
    <>
      <h1>Your cart</h1>
      {items.map(({ product: p, qty }) => (
        <div className="line" key={p._id}>
          <img src={p.image} alt="" />
          <span className="grow">{p.name}</span>
          <input type="number" min="1" max={p.stock} value={qty} onChange={(e) => setQty(p._id, Number(e.target.value))} />
          <strong>{money(p.price * qty)}</strong>
          <button className="link" onClick={() => remove(p._id)}>Remove</button>
        </div>
      ))}
      <h2>Total {money(total)}</h2>
      {error && <p className="error">{error}</p>}
      <button disabled={busy} onClick={checkout}>{user ? (busy ? 'Placing order' : 'Place order') : 'Log in to check out'}</button>
    </>
  );
}

export function AuthPage({ mode }) {
  const { start } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const register = mode === 'register';

  async function submit(e) {
    e.preventDefault(); setError('');
    try { start(await api(`/auth/${mode}`, { method: 'POST', body: form })); nav('/'); }
    catch (err) { setError(err.message); }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>{register ? 'Create account' : 'Log in'}</h1>
      {register && <input placeholder="Name" value={form.name} onChange={set('name')} required />}
      <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
      <input type="password" placeholder="Password (8+ characters)" value={form.password} onChange={set('password')} required />
      {error && <p className="error">{error}</p>}
      <button>{register ? 'Create account' : 'Log in'}</button>
      <p className="muted">{register ? <Link to="/login">I already have an account</Link> : <Link to="/register">Create an account</Link>}</p>
    </form>
  );
}

export function Orders() {
  const { user, ready } = useAuth();
  const { data, error } = useLoad('/orders/mine', [user]);
  if (ready && !user) return <p><Link to="/login">Log in</Link> to see your orders.</p>;
  return (
    <>
      <h1>Your orders</h1>
      {error && <p className="error">{error}</p>}
      {data && !data.length && <p>No orders yet. <Link to="/">Start shopping</Link></p>}
      {data?.map((o) => (
        <div className="order" key={o._id}>
          <div className="row"><strong>{new Date(o.createdAt).toLocaleDateString()}</strong><span className="badge">{o.status}</span></div>
          {o.items.map((i) => <p key={i.product}>{i.qty} × {i.name}</p>)}
          <strong>{money(o.total)}</strong>
        </div>
      ))}
    </>
  );
}

const EMPTY = { name: '', category: 'Plants', price: '', stock: '', image: '', description: '' };

export function Admin() {
  const { user, ready } = useAuth();
  const prods = useLoad('/products');
  const ords = useLoad('/orders', [user]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  if (!ready) return <p>Loading</p>;
  if (!user?.isAdmin) return <p className="error">This page is for admins only.</p>;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function create(e) {
    e.preventDefault(); setError('');
    try {
      await api('/products', { method: 'POST', body: { ...form, price: Math.round(Number(form.price) * 100), stock: Number(form.stock) } });
      setForm(EMPTY); prods.reload();
    } catch (err) { setError(err.message); }
  }
  const del = async (id) => { await api(`/products/${id}`, { method: 'DELETE' }); prods.reload(); };
  const setStatus = async (id, status) => { await api(`/orders/${id}`, { method: 'PATCH', body: { status } }); ords.reload(); };

  return (
    <>
      <h1>Admin</h1>
      <h2>Add product</h2>
      <form className="form wide" onSubmit={create}>
        <input placeholder="Name" value={form.name} onChange={set('name')} required />
        <select value={form.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input type="number" step="0.01" min="0" placeholder="Price in dollars" value={form.price} onChange={set('price')} required />
        <input type="number" min="0" placeholder="Stock" value={form.stock} onChange={set('stock')} required />
        <input placeholder="Image URL" value={form.image} onChange={set('image')} />
        <input placeholder="Description" value={form.description} onChange={set('description')} />
        {error && <p className="error">{error}</p>}
        <button>Add product</button>
      </form>

      <h2>Products</h2>
      {prods.data?.map((p) => (
        <div className="line" key={p._id}><span className="grow">{p.name}</span><span>{money(p.price)}</span><span>{p.stock} left</span><button className="link" onClick={() => del(p._id)}>Delete</button></div>
      ))}

      <h2>Orders</h2>
      {ords.data?.map((o) => (
        <div className="line" key={o._id}>
          <span className="grow">{o.user?.name} · {money(o.total)}</span>
          <select value={o.status} onChange={(e) => setStatus(o._id, e.target.value)}>
            {['paid', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      ))}
    </>
  );
}
