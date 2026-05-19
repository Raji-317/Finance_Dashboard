import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const API_URL = import.meta.env.VITE_API_URL || '';

const FinanceContext = createContext();

export const useFinance = () => useContext(FinanceContext);

export const FinanceProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchData();
    } else {
      setTransactions([]);
      setAccounts([]);
      setCategories([]);
    }
  }, [isAuthenticated, token]);

  const fetchData = async () => {
    try {
      const headers = { 'x-auth-token': token };
      
      const [txRes, accRes, catRes] = await Promise.all([
        fetch(`${API_URL}/api/transactions`, { headers }),
        fetch(`${API_URL}/api/accounts`, { headers }),
        fetch(`${API_URL}/api/categories`, { headers })
      ]);

      if (txRes.ok) setTransactions(await txRes.json());
      if (accRes.ok) {
        const fetchedAccounts = await accRes.json();
        
        // Auto-seed default accounts if user has none
        if (fetchedAccounts.length === 0) {
          const defaultAccounts = [
            { name: "Cash", initialAmount: 0, type: "Cash", date: new Date().toISOString().split('T')[0] },
            { name: "SBI", initialAmount: 0, type: "Savings", date: new Date().toISOString().split('T')[0] },
            { name: "HDFC", initialAmount: 0, type: "Bank Account", date: new Date().toISOString().split('T')[0] },
            { name: "ICICI", initialAmount: 0, type: "Credit Card", date: new Date().toISOString().split('T')[0] }
          ];
          for (let acc of defaultAccounts) {
            await fetch(`${API_URL}/api/accounts`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
              body: JSON.stringify(acc)
            });
          }
          const newAccRes = await fetch(`${API_URL}/api/accounts`, { headers });
          if (newAccRes.ok) setAccounts(await newAccRes.json());
        } else {
          setAccounts(fetchedAccounts);
        }
      }
      if (catRes.ok) {
        const fetchedCategories = await catRes.json();
        
        // Auto-seed default categories if user has none
        if (fetchedCategories.length === 0) {
          const defaults = [
            { name: "Salary", type: "income" },
            { name: "Freelance", type: "income" },
            { name: "Housing", type: "expense" },
            { name: "Food", type: "expense" },
            { name: "Transport", type: "expense" },
            { name: "Entertainment", type: "expense" }
          ];
          
          for (let cat of defaults) {
            await fetch(`${API_URL}/api/categories`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
              body: JSON.stringify(cat)
            });
          }
          // Refetch categories after seeding
          const newCatRes = await fetch(`${API_URL}/api/categories`, { headers });
          if (newCatRes.ok) setCategories(await newCatRes.json());
        } else {
          setCategories(fetchedCategories);
        }
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const addTransaction = async (transaction) => {
    try {
      const res = await fetch(`${API_URL}/api/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(transaction)
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(prev => [data, ...prev]);
      }
    } catch (err) { console.error(err); }
  };

  const deleteTransaction = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/transactions/${id}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': token }
      });
      if (res.ok) {
        setTransactions(prev => prev.filter(t => t._id !== id && t.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  const editTransaction = async (updated) => {
    try {
      const res = await fetch(`${API_URL}/api/transactions/${updated._id || updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        const data = await res.json();
        setTransactions(prev => prev.map(t => (t._id === data._id || t.id === data.id) ? data : t));
      }
    } catch (err) { console.error(err); }
  };

  const addAccount = async (account) => {
    try {
      // Check if account already exists
      const existing = accounts.find(a => a.name.toLowerCase() === account.name.toLowerCase());
      if (existing) {
        const newInitial = Number(existing.initialAmount) + Number(account.initialAmount);
        const res = await fetch(`${API_URL}/api/accounts/${existing._id || existing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
          body: JSON.stringify({ initialAmount: newInitial })
        });
        if (res.ok) {
          const data = await res.json();
          setAccounts(prev => prev.map(a => (a._id === data._id || a.id === data.id) ? data : a));
        }
        return;
      }

      const accountPayload = {
        ...account,
        date: account.date || new Date().toISOString().split('T')[0]
      };

      const res = await fetch(`${API_URL}/api/accounts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(accountPayload)
      });
      if (res.ok) {
        const data = await res.json();
        setAccounts(prev => [...prev, data]);
      }
    } catch (err) { console.error(err); }
  };

  const editAccount = async (updated) => {
    try {
      const res = await fetch(`${API_URL}/api/accounts/${updated._id || updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        const data = await res.json();
        
        // Also update transactions that used this account name
        const oldAccName = accounts.find(a => a._id === data._id || a.id === data.id)?.name;
        if (oldAccName && oldAccName !== data.name) {
          fetchData(); // Simplest way to sync cascading renames from backend if any, though we don't have backend cascading yet. 
                       // In real app, write backend logic to rename txns. Here we just re-fetch or do nothing for now.
        }
        
        setAccounts(prev => prev.map(a => (a._id === data._id || a.id === data.id) ? data : a));
      }
    } catch (err) { console.error(err); }
  };

  const deleteAccount = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/accounts/${id}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': token }
      });
      if (res.ok) {
        setAccounts(prev => prev.filter(a => a._id !== id && a.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  const addCategory = async (category) => {
    try {
      const existing = categories.find(c => c.type === category.type && c.name.toLowerCase() === category.name.toLowerCase());
      if (existing) return;

      const res = await fetch(`${API_URL}/api/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(category)
      });
      if (res.ok) {
        const data = await res.json();
        setCategories(prev => [...prev, data]);
      }
    } catch (err) { console.error(err); }
  };

  const editCategory = async (updated) => {
    try {
      const res = await fetch(`${API_URL}/api/categories/${updated._id || updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify(updated)
      });
      if (res.ok) {
        const data = await res.json();
        setCategories(prev => prev.map(c => (c._id === data._id || c.id === data.id) ? data : c));
      }
    } catch (err) { console.error(err); }
  };

  const deleteCategory = async (id) => {
    try {
      const res = await fetch(`${API_URL}/api/categories/${id}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': token }
      });
      if (res.ok) {
        setCategories(prev => prev.filter(c => c._id !== id && c.id !== id));
      }
    } catch (err) { console.error(err); }
  };

  // Calculate dynamic balances using transactions against indian banks natively
  const dynamicAccounts = accounts.map(acc => {
    const isCredit = acc.type === 'Credit Card' || acc.type === 'Credit';
    let currentBalance = Number(acc.initialAmount);
    let totalSpent = 0;
    
    transactions.forEach(t => {
      if (t.account === acc.name || t.source === acc.name) {
        if (t.type === "income") {
           if (isCredit) currentBalance -= Number(t.amount);
           else currentBalance += Number(t.amount);
        }
        if (t.type === "expense") {
           if (isCredit) currentBalance += Number(t.amount);
           else currentBalance -= Number(t.amount);
           totalSpent += Number(t.amount);
        }
      }
    });
    
    return { ...acc, currentBalance, totalSpent, isCredit, id: acc._id || acc.id };
  });

  const totals = dynamicAccounts.reduce(
    (acc, a) => {
      if (a.isCredit) acc.balance -= Number(a.currentBalance);
      else acc.balance += Number(a.currentBalance);
      return acc;
    },
    { balance: 0, income: 0, expense: 0 }
  );

  transactions.forEach(t => {
    if (t.type === 'income') totals.income += Number(t.amount);
    if (t.type === 'expense') totals.expense += Number(t.amount);
  });

  // Synthesize Account Initial Balances into Virtual Transactions so all graphs natively parse starting liquidities
  const virtualTransactions = React.useMemo(() => {
     const activeAccountNames = new Set(accounts.map(a => a.name.toLowerCase()));
     const validTxs = transactions.filter(t => 
        (t.account && activeAccountNames.has(t.account.toLowerCase())) || 
        (t.source && activeAccountNames.has(t.source.toLowerCase()))
     ).map(t => ({...t, id: t._id || t.id}));

     const initTxs = accounts.map(acc => {
        const isCredit = acc.type === 'Credit Card' || acc.type === 'Credit';
        return {
           id: `init-${acc._id || acc.id}`,
           type: isCredit ? 'expense' : 'income',
           category: acc.name,
           amount: Number(acc.initialAmount),
           date: acc.date || new Date().toISOString().split('T')[0],
           account: acc.name,
           isVirtual: true
        };
     }).filter(t => t.amount > 0);
     
     return [...validTxs, ...initTxs];
  }, [transactions, accounts]);

  return (
    <FinanceContext.Provider value={{ 
      transactions: virtualTransactions, 
      addTransaction, deleteTransaction, editTransaction, 
      accounts: dynamicAccounts, addAccount, editAccount, deleteAccount, 
      categories: categories.map(c => ({...c, id: c._id || c.id})), 
      addCategory, editCategory, deleteCategory, totals 
    }}>
      {children}
    </FinanceContext.Provider>
  );
};
