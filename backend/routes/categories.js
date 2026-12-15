const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');

router.get('/', auth, async (req, res) => {
  try {
    const categories = await Category.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(categories);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.post('/', auth, async (req, res) => {
  const { name, type } = req.body || {};
  if (!name || !type) {
    return res.status(400).json({ msg: 'Name and type are required' });
  }

  try {
    const newCategory = new Category({
      name: String(name).trim(),
      type: String(type).trim(),
      user: req.user.id,
    });
    const category = await newCategory.save();
    res.json(category);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.put('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid category ID' });
  }

  const { name, type } = req.body || {};
  const categoryFields = {};
  if (name) categoryFields.name = String(name).trim();
  if (type) categoryFields.type = String(type).trim();

  try {
    let category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ msg: 'Category not found' });
    if (category.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    const oldName = category.name;
    const oldType = category.type;
    category = await Category.findByIdAndUpdate(req.params.id, { $set: categoryFields }, { new: true });

    // Keep linked transactions in sync when a category is renamed
    if (categoryFields.name && oldName && oldName !== categoryFields.name) {
      await Transaction.updateMany(
        { user: req.user.id, category: oldName, type: oldType },
        { $set: { category: categoryFields.name } }
      );
    }

    res.json(category);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid category ID' });
  }

  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ msg: 'Category not found' });
    if (category.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    await Category.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Category removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

module.exports = router;
