import { useState, useEffect, FormEvent } from 'react';
import { Save } from 'lucide-react';
import api from '../../utils/api';
import './Settings.css';

interface LimitSettings {
  daily_limit: string;
  weekly_limit: string;
}

const Settings: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<LimitSettings>({
    daily_limit: '',
    weekly_limit: ''
  });

  useEffect(() => {
    const fetchLimits = async () => {
      try {
        const response = await api.get('/limits');
        const limits = response.data;
        
        setFormData({
          daily_limit: limits.daily_limit ? limits.daily_limit.toString() : '',
          weekly_limit: limits.weekly_limit ? limits.weekly_limit.toString() : ''
        });
      } catch (error) {
        console.error('Error fetching limits:', error);
        setError('Failed to load spending limits');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchLimits();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccess(null);
    setError(null);

    try {
      const limitData = {
        daily_limit: formData.daily_limit ? parseFloat(formData.daily_limit) : null,
        weekly_limit: formData.weekly_limit ? parseFloat(formData.weekly_limit) : null
      };

      await api.post('/limits', limitData);
      setSuccess('Spending limits updated successfully');
    } catch (error) {
      console.error('Error updating limits:', error);
      setError('Failed to update spending limits');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="settings">
      <header className="page-header">
        <h1>Settings</h1>
      </header>

      <div className="card settings-card">
        <h2>Spending Limits</h2>
        <p className="settings-description">
          Set daily and weekly spending limits to help manage your expenses.
          You'll receive alerts when you exceed these limits.
        </p>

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

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-group">
            <label htmlFor="daily_limit">Daily Spending Limit ($)</label>
            <input
              type="number"
              id="daily_limit"
              name="daily_limit"
              className="form-control"
              placeholder="Enter daily limit"
              min="0"
              step="0.01"
              value={formData.daily_limit}
              onChange={handleChange}
            />
            <small>Leave empty to remove the limit</small>
          </div>

          <div className="form-group">
            <label htmlFor="weekly_limit">Weekly Spending Limit ($)</label>
            <input
              type="number"
              id="weekly_limit"
              name="weekly_limit"
              className="form-control"
              placeholder="Enter weekly limit"
              min="0"
              step="0.01"
              value={formData.weekly_limit}
              onChange={handleChange}
            />
            <small>Leave empty to remove the limit</small>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={isSubmitting}
          >
            <Save size={18} />
            {isSubmitting ? 'Saving...' : 'Save Limits'}
          </button>
        </form>
      </div>

      <div className="card settings-card">
        <h2>Account</h2>
        <div className="account-settings">
          <p className="account-info">
            Email: <strong>{localStorage.getItem('userEmail') || 'user@example.com'}</strong>
          </p>
          
          <div className="account-actions">
            <button className="btn btn-outline">Change Password</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;