import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  isAdmin: { type: Boolean, default: false },
}, { timestamps: true }));

export const Product = model('Product', new Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  category: { type: String, required: true, index: true },
  price: { type: Number, required: true, min: 0 },   // stored in cents
  stock: { type: Number, required: true, min: 0, default: 0 },
  image: { type: String, default: '' },
}, { timestamps: true }));

export const Order = model('Order', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{ product: Schema.Types.ObjectId, name: String, price: Number, qty: Number }],
  total: { type: Number, required: true },
  status: { type: String, enum: ['paid', 'shipped', 'delivered', 'cancelled'], default: 'paid' },
}, { timestamps: true }));
