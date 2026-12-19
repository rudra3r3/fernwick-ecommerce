import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Product, Order } from './models.js';
import { requireAuth, requireAdmin, wrap, fail } from './middleware.js';

const sign = (u) => jwt.sign({ id: u._id, isAdmin: u.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, isAdmin: u.isAdmin });

// ---------- Auth ----------
export const auth = Router();

auth.post('/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 8) throw fail(400, 'Name, email and a password of 8+ characters are required');
  if (await User.findOne({ email })) throw fail(409, 'That email is already registered');
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: pub(user) });
}));

auth.post('/login', wrap(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) throw fail(401, 'Wrong email or password');
  res.json({ token: sign(user), user: pub(user) });
}));

auth.get('/me', requireAuth, wrap(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw fail(401, 'Account not found');
  res.json({ user: pub(user) });
}));

// ---------- Products ----------
export const products = Router();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

products.get('/', wrap(async (req, res) => {
  const { q, category } = req.query;
  const filter = {};
  if (q) filter.name = new RegExp(escape(String(q)), 'i');
  if (category) filter.category = String(category);
  res.json(await Product.find(filter).sort('-createdAt'));
}));

products.get('/:id', wrap(async (req, res) => {
  const p = await Product.findById(req.params.id).catch(() => null);
  if (!p) throw fail(404, 'Product not found');
  res.json(p);
}));

const fields = ({ name, description, category, price, stock, image }) => ({ name, description, category, price, stock, image });

products.post('/', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.status(201).json(await Product.create(fields(req.body)));
}));

products.put('/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, fields(req.body), { new: true, runValidators: true });
  if (!p) throw fail(404, 'Product not found');
  res.json(p);
}));

products.delete('/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.status(204).end();
}));

// ---------- Orders ----------
export const orders = Router();

// Prices and totals come from the database, never from the client.
orders.post('/', requireAuth, wrap(async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || !items.length) throw fail(400, 'Your cart is empty');

  const taken = [];
  const lines = [];
  try {
    for (const { productId, qty } of items) {
      const n = Math.floor(Number(qty));
      if (!(n > 0)) throw fail(400, 'Quantity must be at least 1');
      // Atomic decrement: only succeeds if enough stock remains.
      const p = await Product.findOneAndUpdate({ _id: productId, stock: { $gte: n } }, { $inc: { stock: -n } });
      if (!p) throw fail(409, 'An item in your cart is out of stock');
      taken.push({ id: p._id, n });
      lines.push({ product: p._id, name: p.name, price: p.price, qty: n });
    }
  } catch (err) {
    await Promise.all(taken.map((t) => Product.updateOne({ _id: t.id }, { $inc: { stock: t.n } })));
    throw err;
  }

  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  // Payment hook: create a Stripe PaymentIntent for `total` here before saving the order.
  res.status(201).json(await Order.create({ user: req.user.id, items: lines, total }));
}));

orders.get('/mine', requireAuth, wrap(async (req, res) => {
  res.json(await Order.find({ user: req.user.id }).sort('-createdAt'));
}));

orders.get('/', requireAuth, requireAdmin, wrap(async (req, res) => {
  res.json(await Order.find().populate('user', 'name email').sort('-createdAt'));
}));

orders.patch('/:id', requireAuth, requireAdmin, wrap(async (req, res) => {
  const o = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  if (!o) throw fail(404, 'Order not found');
  res.json(o);
}));
