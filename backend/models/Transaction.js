const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  type: {
    type: String, // 'income' or 'expense'
    required: true
  },
  category: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  account: {
    type: String
  },
  source: { // some older transactions used source
    type: String
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
