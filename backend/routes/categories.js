const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Category = require('../models/Category');

router.get('/', auth, async (req, res) => {
  try {
    const categories = await Category.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(categories);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.post('/', auth, async (req, res) => {
  const { name, type } = req.body;
  try {
    const newCategory = new Category({ name, type, user: req.user.id });
    const category = await newCategory.save();
    res.json(category);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.put('/:id', auth, async (req, res) => {
  const { name, type } = req.body;
  const categoryFields = {};
  if (name) categoryFields.name = name;
  if (type) categoryFields.type = type;

  try {
    let category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ msg: 'Category not found' });
    if (category.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    category = await Category.findByIdAndUpdate(req.params.id, { $set: categoryFields }, { new: true });
    res.json(category);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    let category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ msg: 'Category not found' });
    if (category.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    await Category.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Category removed' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
