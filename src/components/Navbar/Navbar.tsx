import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { Sun, Moon, Menu, X, CircleDollarSign, LogOut } from 'lucide-react';
import './Navbar.css';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="container navbar-container">
        <Link to="/app" className="navbar-logo" onClick={closeMobileMenu}>
          <CircleDollarSign size={28} />
          <span>ExpenseTracker</span>
        </Link>
        
        <div className="navbar-toggle" onClick={toggleMobileMenu}>
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </div>
        
        <div className={`navbar-menu ${mobileMenuOpen ? 'active' : ''}`}>
          <ul className="navbar-nav">
            <li className="nav-item">
              <NavLink to="/app/dashboard" onClick={closeMobileMenu}>Dashboard</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/app/add-expense" onClick={closeMobileMenu}>Add Expense</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/app/expenses" onClick={closeMobileMenu}>View Expenses</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/app/statistics" onClick={closeMobileMenu}>Statistics</NavLink>
            </li>
            <li className="nav-item">
              <NavLink to="/app/settings" onClick={closeMobileMenu}>Settings</NavLink>
            </li>
          </ul>
          
          <div className="navbar-actions">
            <button 
              className="theme-toggle" 
              onClick={toggleTheme} 
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
            </button>
            
            {user && (
              <button className="logout-btn" onClick={logout}>
                <LogOut size={20} />
                <span className="logout-text">Logout</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;