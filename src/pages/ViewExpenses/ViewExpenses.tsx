import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Edit, PlusCircle, Search, CalendarRange, X } from 'lucide-react';
import api from '../../utils/api';
import expenseCategories from '../../utils/expenseCategories';
import './ViewExpenses.css';

interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  expense_date: string;
  notes: string;
}

const ViewExpenses: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [startDate, endDate] = dateRange;

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const response = await api.get('/expenses');
        const normalized = (response.data || []).map((e: any) => ({
          ...e,
          amount: Number(e.amount),
        }));
        setExpenses(normalized);
        setFilteredExpenses(normalized);
      } catch (error) {
        console.error('Error fetching expenses:', error);
        setError('Failed to load expenses. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, []);

  useEffect(() => {
    // Apply filters whenever filter criteria change
    applyFilters();
  }, [searchTerm, selectedCategory, dateRange, expenses]);

  const applyFilters = () => {
    let filtered = [...expenses];

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(expense => 
        expense.title.toLowerCase().includes(term) || 
        (expense.notes && expense.notes.toLowerCase().includes(term))
      );
    }

    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter(expense => expense.category === selectedCategory);
    }

    // Filter by date range
    if (startDate && endDate) {
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      
      filtered = filtered.filter(expense => {
        const expenseDate = new Date(expense.expense_date);
        return expenseDate >= start && expenseDate <= end;
      });
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.expense_date).getTime() - new Date(a.expense_date).getTime());

    setFilteredExpenses(filtered);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setDateRange([null, null]);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getCategoryName = (categoryId: string) => {
    const category = expenseCategories.find(c => c.id === categoryId);
    return category ? category.name : 'Other';
  };

  const getCategoryColor = (categoryId: string) => {
    const category = expenseCategories.find(c => c.id === categoryId);
    return category ? category.color : '#808080';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading your expenses...</p>
      </div>
    );
  }

  return (
    <div className="view-expenses">
      <header className="page-header">
        <h1>Your Expenses</h1>
        <Link to="/add-expense" className="btn btn-primary">
          <PlusCircle size={18} /> Add Expense
        </Link>
      </header>

      <div className="card filter-card">
        <div className="filters">
          <div className="filter-group search-filter">
            <div className="search-input">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button className="clear-search" onClick={() => setSearchTerm('')}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="filter-group category-filter">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="form-control"
            >
              <option value="">All Categories</option>
              {expenseCategories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group date-filter">
            <div className="date-range-picker">
              <CalendarRange size={18} />
              <DatePicker
                selectsRange={true}
                startDate={startDate}
                endDate={endDate}
                onChange={(update) => setDateRange(update)}
                placeholderText="Date range"
                className="form-control"
                isClearable
              />
            </div>
          </div>

          {(searchTerm || selectedCategory || (startDate && endDate)) && (
            <button className="btn btn-outline clear-filters" onClick={clearFilters}>
              <X size={16} /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <div className="expenses-container">
        {filteredExpenses.length > 0 ? (
          <div className="expenses-list">
            {filteredExpenses.map(expense => (
              <div key={expense.id} className="expense-card card">
                <div className="expense-header">
                  <h2>{expense.title}</h2>
                  <Link to={`/expenses/${expense.id}`} className="edit-btn">
                    <Edit size={18} />
                  </Link>
                </div>
                
                <div className="expense-meta">
                  <span className="expense-date">{formatDate(expense.expense_date)}</span>
                  <span 
                    className="expense-category"
                    style={{ backgroundColor: getCategoryColor(expense.category) }}
                  >
                    {getCategoryName(expense.category)}
                  </span>
                </div>
                
                {expense.notes && (
                  <p className="expense-notes">{expense.notes}</p>
                )}
                
                <div className="expense-amount">${expense.amount.toFixed(2)}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-expenses card">
            <p>No expenses found matching your filters.</p>
            {(searchTerm || selectedCategory || (startDate && endDate)) ? (
              <button className="btn btn-outline" onClick={clearFilters}>Clear Filters</button>
            ) : (
              <Link to="/add-expense" className="btn btn-primary">Add Your First Expense</Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewExpenses;