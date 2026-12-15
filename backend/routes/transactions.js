const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');

router.get('/', auth, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1, createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.post('/', auth, async (req, res) => {
  const { type, category, amount, date, account, source } = req.body || {};
  const parsedAmount = Number(amount);
  if (!type || !category || !date || !Number.isFinite(parsedAmount)) {
    return res.status(400).json({ msg: 'Type, category, date, and valid numeric amount are required' });
  }

  try {
    const newTransaction = new Transaction({
      type: String(type).trim(),
      category: String(category).trim(),
      amount: parsedAmount,
      date: String(date),
      account,
      source,
      user: req.user.id,
    });
    const transaction = await newTransaction.save();
    res.json(transaction);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.put('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid transaction ID' });
  }

  const { type, category, amount, date, account, source } = req.body || {};
  const transactionFields = {};
  if (type) transactionFields.type = String(type).trim();
  if (category) transactionFields.category = String(category).trim();
  if (amount !== undefined) {
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount)) {
      return res.status(400).json({ msg: 'Amount must be a valid number' });
    }
    transactionFields.amount = parsedAmount;
  }
  if (date) transactionFields.date = String(date);
  if (account !== undefined) transactionFields.account = account;
  if (source !== undefined) transactionFields.source = source;

  try {
    let transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ msg: 'Transaction not found' });
    if (transaction.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    transaction = await Transaction.findByIdAndUpdate(req.params.id, { $set: transactionFields }, { new: true });
    res.json(transaction);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid transaction ID' });
  }

  try {
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ msg: 'Transaction not found' });
    if (transaction.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Transaction removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

module.exports = router;
