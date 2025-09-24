import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, ResponsiveContainer, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { PlusCircle, TrendingUp, AlertTriangle } from 'lucide-react';
import api from '../../utils/api';
import expenseCategories from '../../utils/expenseCategories';
import './Dashboard.css';

interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  expense_date: string;
}

interface Limit {
  daily_limit: number | null;
  weekly_limit: number | null;
}

interface ChartData {
  name: string;
  value: number;
  color: string;
}

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [totalExpense, setTotalExpense] = useState(0);
  const [limits, setLimits] = useState<Limit>({ daily_limit: null, weekly_limit: null });
  const [dailyTotal, setDailyTotal] = useState(0);
  const [weeklyTotal, setWeeklyTotal] = useState(0);
  const [categoryData, setCategoryData] = useState<ChartData[]>([]);
  const [timeData, setTimeData] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch expenses
        const expensesRes = await api.get('/expenses');
        const normalizedExpenses = (expensesRes.data || []).map((expense: any) => ({
          ...expense,
          amount: Number(expense.amount),
        }));
        setExpenses(normalizedExpenses);
        
        // Fetch limits
        const limitsRes = await api.get('/limits');
        setLimits(limitsRes.data);
        
        // Calculate totals and prepare chart data
        calculateTotals(normalizedExpenses);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const calculateTotals = (expenseData: Expense[]) => {
    // Calculate total expense
    const total = expenseData.reduce((sum, expense) => sum + Number(expense.amount), 0);
    setTotalExpense(total);
    
    // Calculate daily total (today's expenses)
    const today = new Date().toISOString().split('T')[0];
    const dailySum = expenseData
      .filter(expense => expense.expense_date === today)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);
    setDailyTotal(dailySum);
    
    // Calculate weekly total (last 7 days expenses)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const weeklySum = expenseData
      .filter(expense => new Date(expense.expense_date) >= sevenDaysAgo)
      .reduce((sum, expense) => sum + Number(expense.amount), 0);
    setWeeklyTotal(weeklySum);
    
    // Prepare category data for pie chart
    const categoryTotals: Record<string, number> = {};
    expenseData.forEach(expense => {
      if (!categoryTotals[expense.category]) {
        categoryTotals[expense.category] = 0;
      }
      categoryTotals[expense.category] += expense.amount;
    });
    
    const categoryChartData: ChartData[] = Object.keys(categoryTotals).map(category => {
      const categoryInfo = expenseCategories.find(c => c.id === category) || {
        name: 'Other',
        color: '#808080'
      };
      
      return {
        name: categoryInfo.name,
        value: categoryTotals[category],
        color: categoryInfo.color
      };
    });
    
    setCategoryData(categoryChartData);
    
    // Prepare time-based data for bar chart (last 7 days)
    const timeBasedData = [];
    const labels = [];
    const currentDate = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(currentDate.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      labels.push(dayName);
      
      const dayTotal = expenseData
        .filter(expense => expense.expense_date === dateStr)
        .reduce((sum, expense) => sum + Number(expense.amount), 0);
      
      timeBasedData.push({
        name: dayName,
        amount: dayTotal
      });
    }
    
    setTimeData(timeBasedData);
  };

  const isDailyLimitExceeded = limits.daily_limit !== null && dailyTotal > limits.daily_limit;
  const isWeeklyLimitExceeded = limits.weekly_limit !== null && weeklyTotal > limits.weekly_limit;

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading your financial data...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Dashboard</h1>
        <Link to="/add-expense" className="btn btn-primary">
          <PlusCircle size={18} /> Add Expense
        </Link>
      </header>

      <div className="summary-cards">
        <div className="card summary-card">
          <h2>Total Expenses</h2>
          <p className="amount">${totalExpense.toFixed(2)}</p>
        </div>
        
        <div className={`card summary-card ${isDailyLimitExceeded ? 'limit-exceeded' : ''}`}>
          <h2>Today's Expenses</h2>
          <p className="amount">${dailyTotal.toFixed(2)}</p>
          {limits.daily_limit && (
            <div className="limit-info">
              <div className="limit-bar">
                <div 
                  className="limit-progress" 
                  style={{ width: `${Math.min(100, (dailyTotal / limits.daily_limit) * 100)}%` }}
                ></div>
              </div>
              <p>
                {isDailyLimitExceeded && <AlertTriangle size={16} className="limit-icon" />}
                Daily limit: ${limits.daily_limit}
              </p>
            </div>
          )}
        </div>
        
        <div className={`card summary-card ${isWeeklyLimitExceeded ? 'limit-exceeded' : ''}`}>
          <h2>Weekly Expenses</h2>
          <p className="amount">${weeklyTotal.toFixed(2)}</p>
          {limits.weekly_limit && (
            <div className="limit-info">
              <div className="limit-bar">
                <div 
                  className="limit-progress" 
                  style={{ width: `${Math.min(100, (weeklyTotal / limits.weekly_limit) * 100)}%` }}
                ></div>
              </div>
              <p>
                {isWeeklyLimitExceeded && <AlertTriangle size={16} className="limit-icon" />}
                Weekly limit: ${limits.weekly_limit}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-charts">
        <div className="card chart-card">
          <h2>Expenses by Category</h2>
          {categoryData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-chart">
              <p>No category data available yet</p>
              <Link to="/add-expense" className="btn btn-outline">Add your first expense</Link>
            </div>
          )}
        </div>
        
        <div className="card chart-card">
          <h2>Daily Spending (Last 7 Days)</h2>
          {timeData.length > 0 ? (
            <div className="chart-container">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={timeData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`$${value}`, 'Amount']} />
                  <Legend />
                  <Bar dataKey="amount" fill={isDailyLimitExceeded ? '#d63031' : '#6c5ce7'} name="Daily Spending" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty-chart">
              <p>No data available for the last 7 days</p>
              <Link to="/add-expense" className="btn btn-outline">Add your first expense</Link>
            </div>
          )}
        </div>
      </div>

      <div className="recent-expenses">
        <div className="card">
          <div className="card-header">
            <h2>Recent Expenses</h2>
            <Link to="/expenses" className="view-all">
              <TrendingUp size={16} /> View All
            </Link>
          </div>
          
          {expenses.length > 0 ? (
            <div className="recent-expenses-list">
              {expenses.slice(0, 5).map(expense => {
                const category = expenseCategories.find(c => c.id === expense.category);
                return (
                  <div key={expense.id} className="expense-item">
                    <div className="expense-details">
                      <h3>{expense.title}</h3>
                      <p>{new Date(expense.expense_date).toLocaleDateString()}</p>
                      <span className="category-tag" style={{ backgroundColor: category?.color || '#808080' }}>
                        {category?.name || 'Other'}
                      </span>
                    </div>
                    <p className="expense-amount">${expense.amount.toFixed(2)}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-expenses">
              <p>No expenses added yet</p>
              <Link to="/add-expense" className="btn btn-outline">Add your first expense</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;