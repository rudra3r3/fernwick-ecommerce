import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User, Product, Order } from './models.js';

const item = (name, category, dollars, stock, description) => ({
  name, category, price: dollars * 100, stock, description,
  image: `https://picsum.photos/seed/${encodeURIComponent(name)}/600/450`,
});

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany(), Product.deleteMany(), Order.deleteMany()]);

await User.create([
  { name: 'Admin', email: 'admin@fernwick.dev', password: await bcrypt.hash('admin12345', 10), isAdmin: true },
  { name: 'Demo Shopper', email: 'demo@fernwick.dev', password: await bcrypt.hash('demo12345', 10) },
]);

await Product.create([
  item('Monstera Deliciosa', 'Plants', 38, 12, 'A bold climber with split leaves. Bright, indirect light.'),
  item('Snake Plant', 'Plants', 24, 30, 'Nearly unkillable. Tolerates low light and missed waterings.'),
  item('Fiddle Leaf Fig', 'Plants', 54, 6, 'A tall statement plant that likes a steady spot by a window.'),
  item('Pothos Trailing', 'Plants', 16, 40, 'Fast-growing vine for shelves and hanging planters.'),
  item('Glazed Planter 6in', 'Pots', 22, 25, 'Hand-glazed stoneware with a drainage hole and saucer.'),
  item('Terracotta Duo', 'Pots', 18, 35, 'Two breathable clay pots that help prevent overwatering.'),
  item('Copper Watering Can', 'Tools', 32, 14, 'Long spout for precise watering around dense foliage.'),
  item('Pruning Shears', 'Tools', 20, 22, 'Stainless blades with a locking, comfortable grip.'),
]);

console.log('Seeded. Admin: admin@fernwick.dev / admin12345  |  Shopper: demo@fernwick.dev / demo12345');
await mongoose.disconnect();
