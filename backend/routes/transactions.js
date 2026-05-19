const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Transaction = require('../models/Transaction');

router.get('/', auth, async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1, createdAt: -1 });
    res.json(transactions);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.post('/', auth, async (req, res) => {
  const { type, category, amount, date, account, source } = req.body;
  try {
    const newTransaction = new Transaction({
      type, category, amount, date, account, source,
      user: req.user.id
    });
    const transaction = await newTransaction.save();
    res.json(transaction);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.put('/:id', auth, async (req, res) => {
  const { type, category, amount, date, account, source } = req.body;
  const transactionFields = {};
  if (type) transactionFields.type = type;
  if (category) transactionFields.category = category;
  if (amount !== undefined) transactionFields.amount = amount;
  if (date) transactionFields.date = date;
  if (account) transactionFields.account = account;
  if (source) transactionFields.source = source;

  try {
    let transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ msg: 'Transaction not found' });
    if (transaction.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    transaction = await Transaction.findByIdAndUpdate(req.params.id, { $set: transactionFields }, { new: true });
    res.json(transaction);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    let transaction = await Transaction.findById(req.params.id);
    if (!transaction) return res.status(404).json({ msg: 'Transaction not found' });
    if (transaction.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    await Transaction.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Transaction removed' });
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

module.exports = router;
