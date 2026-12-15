const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');

// @route   GET api/accounts
// @desc    Get all accounts for user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const accounts = await Account.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(accounts);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// @route   POST api/accounts
// @desc    Add new account
// @access  Private
router.post('/', auth, async (req, res) => {
  const { name, type, initialAmount, date } = req.body || {};
  if (!name || !type || !date) {
    return res.status(400).json({ msg: 'Name, type, and date are required' });
  }
  const parsedAmount = initialAmount === undefined ? 0 : Number(initialAmount);
  if (!Number.isFinite(parsedAmount)) {
    return res.status(400).json({ msg: 'Initial amount must be a valid number' });
  }

  try {
    const newAccount = new Account({
      name: String(name).trim(),
      type: String(type).trim(),
      initialAmount: parsedAmount,
      date: String(date),
      user: req.user.id,
    });
    const account = await newAccount.save();
    res.json(account);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// @route   PUT api/accounts/:id
// @desc    Update account
// @access  Private
router.put('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid account ID' });
  }

  const { name, type, initialAmount, date } = req.body || {};
  const accountFields = {};
  if (name) accountFields.name = String(name).trim();
  if (type) accountFields.type = String(type).trim();
  if (initialAmount !== undefined) {
    const parsedAmount = Number(initialAmount);
    if (!Number.isFinite(parsedAmount)) {
      return res.status(400).json({ msg: 'Initial amount must be a valid number' });
    }
    accountFields.initialAmount = parsedAmount;
  }
  if (date) accountFields.date = String(date);

  try {
    let account = await Account.findById(req.params.id);
    if (!account) return res.status(404).json({ msg: 'Account not found' });
    if (account.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    const oldName = account.name;
    account = await Account.findByIdAndUpdate(req.params.id, { $set: accountFields }, { new: true });

    // Keep linked transactions in sync when an account is renamed
    if (accountFields.name && oldName && oldName !== accountFields.name) {
      await Promise.all([
        Transaction.updateMany({ user: req.user.id, account: oldName }, { $set: { account: accountFields.name } }),
        Transaction.updateMany({ user: req.user.id, source: oldName }, { $set: { source: accountFields.name } }),
      ]);
    }

    res.json(account);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

// @route   DELETE api/accounts/:id
// @desc    Delete account
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ msg: 'Invalid account ID' });
  }

  try {
    const account = await Account.findById(req.params.id);
    if (!account) return res.status(404).json({ msg: 'Account not found' });
    if (account.user.toString() !== req.user.id) return res.status(401).json({ msg: 'Not authorized' });

    await Account.findByIdAndDelete(req.params.id);
    res.json({ msg: 'Account removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ msg: 'Server Error' });
  }
});

module.exports = router;
