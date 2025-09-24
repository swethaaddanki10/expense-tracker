import { CircleDollarSign } from 'lucide-react';
import './Footer.css';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container footer-container">
        <div className="footer-logo">
          <CircleDollarSign size={24} />
          <span>ExpenseTracker</span>
        </div>
        <p className="copyright">© {currentYear} ExpenseTracker. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;