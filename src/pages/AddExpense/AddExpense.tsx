import { useState, useEffect, FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Save, Trash2 } from 'lucide-react';
import api from '../../utils/api';
import expenseCategories from '../../utils/expenseCategories';
import './AddExpense.css';

interface ExpenseForm {
  title: string;
  amount: string;
  category: string;
  expense_date: Date;
  notes: string;
}

const AddExpense: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<ExpenseForm>({
    title: '',
    amount: '',
    category: '',
    expense_date: new Date(),
    notes: ''
  });

  // Check if in edit mode
  const isEditMode = !!id;

  useEffect(() => {
    // If in edit mode, fetch expense data
    if (isEditMode) {
      const fetchExpense = async () => {
        setIsLoading(true);
        try {
          const response = await api.get(`/expenses/${id}`);
          const expense = response.data;
          
          setFormData({
            title: expense.title,
            amount: expense.amount.toString(),
            category: expense.category,
            expense_date: new Date(expense.expense_date),
            notes: expense.notes || ''
          });
        } catch (error) {
          setError('Failed to load expense data');
          console.error('Error fetching expense:', error);
        } finally {
          setIsLoading(false);
        }
      };
      
      fetchExpense();
    }
  }, [id, isEditMode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (date: Date | null) => {
    if (date) {
      setFormData(prev => ({ ...prev, expense_date: date }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const expenseData = {
        title: formData.title,
        amount: parseFloat(formData.amount),
        category: formData.category,
        expense_date: formData.expense_date.toISOString().split('T')[0],
        notes: formData.notes
      };

      if (isEditMode) {
        await api.put(`/expenses/${id}`, expenseData);
        setSuccess('Expense updated successfully');
      } else {
        await api.post('/expenses', expenseData);
        setSuccess('Expense added successfully');
        
        // Reset form after successful submission (only for add mode)
        setFormData({
          title: '',
          amount: '',
          category: '',
          expense_date: new Date(),
          notes: ''
        });
      }
      
      // Navigate back to expenses list after a brief delay
      setTimeout(() => {
        navigate('/expenses');
      }, 1500);
    } catch (err) {
      setError('Failed to save expense. Please try again.');
      console.error('Error saving expense:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditMode || !window.confirm('Are you sure you want to delete this expense?')) {
      return;
    }

    setIsSubmitting(true);
    try {
      await api.delete(`/expenses/${id}`);
      setSuccess('Expense deleted successfully');
      
      // Navigate back to expenses list after a brief delay
      setTimeout(() => {
        navigate('/expenses');
      }, 1500);
    } catch (err) {
      setError('Failed to delete expense');
      console.error('Error deleting expense:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading expense data...</p>
      </div>
    );
  }

  return (
    <div className="add-expense">
      <header className="page-header">
        <h1>{isEditMode ? 'Edit Expense' : 'Add New Expense'}</h1>
      </header>

      <div className="card expense-form-card">
        {success && (
          <div className="alert alert-success">
            {success}
          </div>
        )}
        
        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="expense-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="title">Expense Title</label>
              <input
                type="text"
                id="title"
                name="title"
                className="form-control"
                placeholder="e.g., Grocery Shopping"
                value={formData.title}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="amount">Amount ($)</label>
              <input
                type="number"
                id="amount"
                name="amount"
                className="form-control"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                value={formData.amount}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                className="form-control"
                value={formData.category}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select a category</option>
                {expenseCategories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label htmlFor="expense_date">Date</label>
              <DatePicker
                selected={formData.expense_date}
                onChange={handleDateChange}
                className="form-control"
                dateFormat="yyyy-MM-dd"
                maxDate={new Date()}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes (optional)</label>
            <textarea
              id="notes"
              name="notes"
              className="form-control"
              placeholder="Add any additional details here..."
              rows={4}
              value={formData.notes}
              onChange={handleChange}
            ></textarea>
          </div>

          <div className="form-actions">
            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={isSubmitting}
            >
              <Save size={18} />
              {isSubmitting ? 'Saving...' : 'Save Expense'}
            </button>
            
            {isEditMode && (
              <button 
                type="button" 
                className="btn btn-danger" 
                onClick={handleDelete}
                disabled={isSubmitting}
              >
                <Trash2 size={18} />
                Delete
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddExpense;