const Product = require('../models/Product');
const Category = require('../models/Category');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// Create product. Accepts multipart/form-data with field 'image' (optional) and other fields.
exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });

    // find or create category by name
    let categoryDoc = null;
    if (category) {
      categoryDoc = await Category.findOne({ name: category }) || await Category.create({ name: category });
    }

    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const product = new Product({
      name,
      description: description || '',
      price: price ? Number(price) : 0,
      category: categoryDoc ? categoryDoc._id : undefined,
      imageUrl
    });
  await product.save();
  // Mongoose 6+: document.populate returns a promise
  await product.populate('category');
  res.status(201).json(product);
  } catch (err) {
    console.error('createProduct err', err);
    res.status(500).json({ message: err.message });
  }
};

// List products with optional search and category filter
exports.listProducts = async (req, res) => {
  try {
    const { q, category, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (q) {
      filter.name = { $regex: q, $options: 'i' };
    }
    if (category) {
      // allow category id or name. Avoid casting errors by checking ObjectId validity first.
      let cat = null;
      if (mongoose.Types.ObjectId.isValid(category)) {
        cat = await Category.findById(category);
      }
      if (!cat) {
        cat = await Category.findOne({ name: category });
      }
      if (cat) filter.category = cat._id;
      else return res.json({ items: [], total: 0 });
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Product.find(filter).populate('category').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Product.countDocuments(filter)
    ]);
    res.json({ items, total });
  } catch (err) {
    console.error('listProducts err', err);
    res.status(500).json({ message: err.message });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const p = await Product.findById(req.params.id).populate('category');
    if (!p) return res.status(404).json({ message: 'Not found' });
    res.json(p);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update product (image optional)
exports.updateProduct = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });

    if (category) {
      const categoryDoc = await Category.findOne({ name: category }) || await Category.create({ name: category });
      product.category = categoryDoc._id;
    }
    if (name) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = Number(price);

    if (req.file) {
      // remove old image if present
      if (product.imageUrl) {
        const oldRel = product.imageUrl.replace(/^\//, '');
        const oldPath = path.join(__dirname, '..', oldRel);
        try { fs.unlinkSync(oldPath); } catch (e) { console.warn('failed remove old image', e); }
      }
      product.imageUrl = `/uploads/${req.file.filename}`;
    }

  await product.save();
  await product.populate('category');
  res.json(product);
  } catch (err) {
    console.error('updateProduct err', err);
    res.status(500).json({ message: err.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Not found' });
    if (product.imageUrl) {
      const imgRel = product.imageUrl.replace(/^\//, '');
      const imgPath = path.join(__dirname, '..', imgRel);
      try { fs.unlinkSync(imgPath); } catch (e) { console.warn('failed remove image', e); }
    }
    // Use findByIdAndDelete to ensure deletion works across mongoose versions
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error('deleteProduct err', err);
    res.status(500).json({ message: err.message });
  }
};
