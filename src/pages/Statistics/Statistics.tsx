import { useState, useEffect } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, AreaChart, Area
} from 'recharts';
import { Calendar, TrendingUp, PieChart as PieChartIcon, BarChart as BarChartIcon } from 'lucide-react';
import api from '../../utils/api';
import expenseCategories from '../../utils/expenseCategories';
import './Statistics.css';

interface Expense {
  id: number;
  title: string;
  amount: number;
  category: string;
  expense_date: string;
}

interface CategoryData {
  name: string;
  value: number;
  color: string;
}

interface TimeData {
  name: string;
  amount: number;
}

const Statistics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [monthlyData, setMonthlyData] = useState<TimeData[]>([]);
  const [weeklyData, setWeeklyData] = useState<TimeData[]>([]);
  const [activeTab, setActiveTab] = useState('category');

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        const response = await api.get('/expenses');
        setExpenses(response.data);
        
        // Process data for charts
        processData(response.data);
      } catch (error) {
        console.error('Error fetching expenses:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, []);

  const processData = (expenseData: Expense[]) => {
    // Process category data
    const categoryTotals: Record<string, number> = {};
    expenseData.forEach(expense => {
      if (!categoryTotals[expense.category]) {
        categoryTotals[expense.category] = 0;
      }
      categoryTotals[expense.category] += expense.amount;
    });
    
    const categoryChartData: CategoryData[] = Object.keys(categoryTotals).map(category => {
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
    
    // Sort by value (highest first)
    categoryChartData.sort((a, b) => b.value - a.value);
    setCategoryData(categoryChartData);
    
    // Process monthly data (last 6 months)
    const monthlyTotals: Record<string, number> = {};
    const today = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const month = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthKey = month.toLocaleString('default', { month: 'short', year: 'numeric' });
      monthlyTotals[monthKey] = 0;
    }
    
    expenseData.forEach(expense => {
      const expenseDate = new Date(expense.expense_date);
      const monthKey = expenseDate.toLocaleString('default', { month: 'short', year: 'numeric' });
      
      if (monthlyTotals[monthKey] !== undefined) {
        monthlyTotals[monthKey] += expense.amount;
      }
    });
    
    const monthlyChartData = Object.keys(monthlyTotals).map(month => ({
      name: month,
      amount: monthlyTotals[month]
    }));
    
    setMonthlyData(monthlyChartData);
    
    // Process weekly data (last 7 weeks)
    const weeklyTotals: Record<string, number> = {};
    const getWeekNumber = (date: Date) => {
      const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
      const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
      return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    };
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - (i * 7));
      const weekNum = getWeekNumber(date);
      const weekKey = `Week ${weekNum}`;
      weeklyTotals[weekKey] = 0;
    }
    
    expenseData.forEach(expense => {
      const expenseDate = new Date(expense.expense_date);
      const weekNum = getWeekNumber(expenseDate);
      const weekKey = `Week ${weekNum}`;
      
      if (weeklyTotals[weekKey] !== undefined) {
        weeklyTotals[weekKey] += expense.amount;
      }
    });
    
    const weeklyChartData = Object.keys(weeklyTotals).map(week => ({
      name: week,
      amount: weeklyTotals[week]
    }));
    
    setWeeklyData(weeklyChartData);
  };

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }: any) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    
    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Loading statistics...</p>
      </div>
    );
  }

  return (
    <div className="statistics">
      <header className="page-header">
        <h1>Expense Statistics</h1>
      </header>

      {expenses.length === 0 ? (
        <div className="card empty-stats">
          <p>No expense data available to generate statistics.</p>
          <p>Add some expenses to see insightful charts and trends!</p>
        </div>
      ) : (
        <>
          <div className="stats-tabs">
            <button 
              className={`stats-tab ${activeTab === 'category' ? 'active' : ''}`}
              onClick={() => setActiveTab('category')}
            >
              <PieChartIcon size={18} />
              Category Breakdown
            </button>
            <button 
              className={`stats-tab ${activeTab === 'monthly' ? 'active' : ''}`}
              onClick={() => setActiveTab('monthly')}
            >
              <Calendar size={18} />
              Monthly Trends
            </button>
            <button 
              className={`stats-tab ${activeTab === 'weekly' ? 'active' : ''}`}
              onClick={() => setActiveTab('weekly')}
            >
              <BarChartIcon size={18} />
              Weekly Analysis
            </button>
            <button 
              className={`stats-tab ${activeTab === 'comparison' ? 'active' : ''}`}
              onClick={() => setActiveTab('comparison')}
            >
              <TrendingUp size={18} />
              Spending Patterns
            </button>
          </div>

          <div className="stats-content">
            {activeTab === 'category' && (
              <div className="card chart-card">
                <h2>Expenses by Category</h2>
                <div className="chart-container">
                  <div className="pie-chart-wrapper">
                    <ResponsiveContainer width="100%" height={400}>
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={renderCustomizedLabel}
                          outerRadius={150}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, 'Amount']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  <div className="category-legend">
                    {categoryData.map((entry, index) => (
                      <div className="legend-item" key={index}>
                        <div className="legend-color" style={{ backgroundColor: entry.color }}></div>
                        <div className="legend-info">
                          <span className="legend-name">{entry.name}</span>
                          <span className="legend-value">${entry.value.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'monthly' && (
              <div className="card chart-card">
                <h2>Monthly Expense Trends</h2>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={400}>
                    <AreaChart
                      data={monthlyData}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, 'Amount']} />
                      <Legend />
                      <Area 
                        type="monotone" 
                        dataKey="amount" 
                        name="Monthly Expenses"
                        stroke="#6c5ce7" 
                        fill="rgba(108, 92, 231, 0.2)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="stats-insights">
                  <h3>Monthly Insights</h3>
                  <ul>
                    {monthlyData.length > 0 ? (
                      <>
                        <li>
                          <strong>Highest spending month:</strong> {
                            monthlyData.reduce((prev, current) => (prev.amount > current.amount) ? prev : current).name
                          } (${monthlyData.reduce((prev, current) => (prev.amount > current.amount) ? prev : current).amount.toFixed(2)})
                        </li>
                        <li>
                          <strong>Lowest spending month:</strong> {
                            monthlyData.reduce((prev, current) => (prev.amount < current.amount) ? prev : current).name
                          } (${monthlyData.reduce((prev, current) => (prev.amount < current.amount) ? prev : current).amount.toFixed(2)})
                        </li>
                        <li>
                          <strong>Average monthly spending:</strong> ${
                            (monthlyData.reduce((sum, item) => sum + item.amount, 0) / monthlyData.length).toFixed(2)
                          }
                        </li>
                      </>
                    ) : (
                      <li>Not enough data to generate insights.</li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'weekly' && (
              <div className="card chart-card">
                <h2>Weekly Expense Analysis</h2>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart
                      data={weeklyData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, 'Amount']} />
                      <Legend />
                      <Bar 
                        dataKey="amount" 
                        name="Weekly Expenses" 
                        fill="#6c5ce7" 
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="stats-insights">
                  <h3>Weekly Insights</h3>
                  <ul>
                    {weeklyData.length > 0 ? (
                      <>
                        <li>
                          <strong>Highest spending week:</strong> {
                            weeklyData.reduce((prev, current) => (prev.amount > current.amount) ? prev : current).name
                          } (${weeklyData.reduce((prev, current) => (prev.amount > current.amount) ? prev : current).amount.toFixed(2)})
                        </li>
                        <li>
                          <strong>Lowest spending week:</strong> {
                            weeklyData.reduce((prev, current) => (prev.amount < current.amount) ? prev : current).name
                          } (${weeklyData.reduce((prev, current) => (prev.amount < current.amount) ? prev : current).amount.toFixed(2)})
                        </li>
                        <li>
                          <strong>Weekly spending average:</strong> ${
                            (weeklyData.reduce((sum, item) => sum + item.amount, 0) / weeklyData.length).toFixed(2)
                          }
                        </li>
                      </>
                    ) : (
                      <li>Not enough data to generate insights.</li>
                    )}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'comparison' && (
              <div className="card chart-card">
                <h2>Expense Patterns Comparison</h2>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart
                      data={monthlyData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, 'Amount']} />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="amount" 
                        name="Actual Spending" 
                        stroke="#6c5ce7" 
                        activeDot={{ r: 8 }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="amount" 
                        name="Average" 
                        stroke="#00b894" 
                        strokeDasharray="5 5" 
                        activeDot={{ r: 8 }} 
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="stats-insights">
                  <h3>Spending Patterns</h3>
                  <p>This chart compares your actual spending with your average spending trend over time.</p>
                  <p>Understanding your spending patterns can help you make more informed financial decisions.</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Statistics;