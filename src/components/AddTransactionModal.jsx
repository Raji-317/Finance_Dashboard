import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

function getTodayLocalStr() {
  const tzDate = new Date();
  const pad = (n) => n.toString().padStart(2, '0');
  return `${tzDate.getFullYear()}-${pad(tzDate.getMonth() + 1)}-${pad(tzDate.getDate())}`;
}

const TransactionModalForm = ({ onClose, defaultType, initialData }) => {
  const { addTransaction, editTransaction, accounts, categories } = useFinance();
  const editingId = initialData?._id || initialData?.id;
  const isEditing = Boolean(editingId);

  const initialType = initialData?.type || defaultType;
  const initialCatList = categories.filter((c) => c.type === initialType);

  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState(initialData?.amount ?? '');
  const [date, setDate] = useState(initialData?.date || getTodayLocalStr());
  const [category, setCategory] = useState(
    initialData?.category || (initialCatList.length > 0 ? initialCatList[0].name : '')
  );
  const [account, setAccount] = useState(
    initialData?.account || initialData?.source || (accounts.length > 0 ? accounts[0].name : '')
  );

  const currentCategoriesList = categories.filter((c) => c.type === type);
  const selectedCategory = currentCategoriesList.some((c) => c.name === category)
    ? category
    : currentCategoriesList[0]?.name || category;
  const selectedAccount = account || accounts[0]?.name || '';

  const handleTypeChange = (nextType) => {
    setType(nextType);
    if (!isEditing) {
      const catOpts = categories.filter((c) => c.type === nextType);
      setCategory(catOpts.length > 0 ? catOpts[0].name : '');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || !selectedCategory || !selectedAccount) return;

    const parsedAmount = Math.abs(parseFloat(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return;

    const record = {
      type,
      amount: parsedAmount,
      date,
      category: selectedCategory,
      account: selectedAccount,
    };

    if (isEditing) {
      editTransaction({ ...record, id: editingId });
    } else {
      addTransaction(record);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-50">
        <div className="flex justify-between items-center p-6 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold">{isEditing ? 'Update Record' : 'Record Transaction'}</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Type Toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors ${type === 'expense' ? 'bg-white dark:bg-slate-900 shadow-sm text-rose-500' : 'text-slate-500'}`}
              onClick={() => handleTypeChange('expense')}
              disabled={isEditing}
            >
              Expense
            </button>
            <button
              type="button"
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors ${type === 'income' ? 'bg-white dark:bg-slate-900 shadow-sm text-emerald-500' : 'text-slate-500'}`}
              onClick={() => handleTypeChange('income')}
              disabled={isEditing}
            >
              Income
            </button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Amount Formatted
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-black text-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-slate-900 dark:text-white"
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-sm font-medium text-slate-900 dark:text-white"
                required
              >
                {currentCategoriesList.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                {selectedCategory && !currentCategoriesList.some((c) => c.name === selectedCategory) && (
                  <option value={selectedCategory}>{selectedCategory}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Account Source
              </label>
              <select
                value={selectedAccount}
                onChange={(e) => setAccount(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all text-sm font-medium text-slate-900 dark:text-white"
                required
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
                {initialData &&
                  initialData.account &&
                  !accounts.some((a) => a.name === initialData.account) && (
                    <option key="ghost-acc" value={initialData.account}>
                      {initialData.account} (Deleted)
                    </option>
                  )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium text-sm text-slate-900 dark:text-white"
              required
            />
          </div>

          <button
            type="submit"
            disabled={accounts.length === 0}
            className={`w-full mt-4 font-bold tracking-wide py-3.5 rounded-xl transition-all shadow-lg ${accounts.length === 0 ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none dark:bg-slate-800' : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'}`}
          >
            {accounts.length === 0
              ? 'Create an Account First'
              : isEditing
                ? 'Update Record'
                : 'Save Record To Ledger'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const AddTransactionModal = ({ isOpen, onClose, defaultType = 'expense', initialData = null }) => {
  if (!isOpen) return null;

  const formKey = `${defaultType}-${initialData?._id || initialData?.id || initialData?.category || 'new'}`;
  return (
    <TransactionModalForm
      key={formKey}
      onClose={onClose}
      defaultType={defaultType}
      initialData={initialData}
    />
  );
};
