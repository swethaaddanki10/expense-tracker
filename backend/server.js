import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';

// Load environment variables
dotenv.config();

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const createDbConnection = async () => {
  try {
    // Prefer environment variables with sensible defaults for local dev
    return await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'expense_tracker',
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      decimalNumbers: true,
    });
  } catch (error) {
    console.error('Database connection error:', error);
    throw error;
  }
};

// Create database tables if they don't exist
const initDatabase = async () => {
  let connection;
  try {
    connection = await createDbConnection();
    
    // Create users table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) UNIQUE,
        password VARCHAR(255)
      )
    `);
    
    // Create expenses table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255),
        amount DECIMAL(10, 2),
        category VARCHAR(100),
        expense_date DATE,
        notes TEXT,
        user_id INT,
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    // Create limits table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS limits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        daily_limit DECIMAL(10, 2),
        weekly_limit DECIMAL(10, 2),
        FOREIGN KEY (user_id) REFERENCES users(id)
      )
    `);
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  } finally {
    if (connection) connection.end();
  }
};

// Initialize database
initDatabase();

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  
  jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid or expired token' });
    }
    
    req.user = user;
    next();
  });
};

// Auth routes
app.post('/api/auth/register', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], async (req, res) => {
  // Validate request
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { email, password } = req.body;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Check if user already exists
    const [existingUsers] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const [result] = await connection.execute(
      'INSERT INTO users (email, password) VALUES (?, ?)',
      [email, hashedPassword]
    );
    
    const userId = result.insertId;
    
    // Create default limits
    await connection.execute(
      'INSERT INTO limits (user_id, daily_limit, weekly_limit) VALUES (?, NULL, NULL)',
      [userId]
    );
    
    // Generate JWT token
    const token = jwt.sign(
      { id: userId, email },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: userId, email }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  } finally {
    if (connection) connection.end();
  }
});

app.post('/api/auth/login', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
], async (req, res) => {
  // Validate request
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { email, password } = req.body;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Find user
    const [users] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );
    
    if (users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const user = users[0];
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || 'your_jwt_secret',
      { expiresIn: '7d' }
    );
    
    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, email: user.email }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  } finally {
    if (connection) connection.end();
  }
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({
    id: req.user.id,
    email: req.user.email
  });
});

// Expense routes
app.get('/api/expenses', authenticateToken, async (req, res) => {
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Get all expenses for the authenticated user
    const [expenses] = await connection.execute(
      'SELECT * FROM expenses WHERE user_id = ? ORDER BY expense_date DESC',
      [req.user.id]
    );
    
    res.json(expenses);
  } catch (error) {
    console.error('Error fetching expenses:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

app.get('/api/expenses/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Get specific expense for the authenticated user
    const [expenses] = await connection.execute(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    
    if (expenses.length === 0) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    res.json(expenses[0]);
  } catch (error) {
    console.error('Error fetching expense:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

app.post('/api/expenses', [
  authenticateToken,
  body('title').notEmpty().withMessage('Title is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('category').notEmpty().withMessage('Category is required'),
  body('expense_date').isDate().withMessage('Valid date is required'),
], async (req, res) => {
  // Validate request
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { title, amount, category, expense_date, notes } = req.body;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Create expense
    const [result] = await connection.execute(
      'INSERT INTO expenses (title, amount, category, expense_date, notes, user_id) VALUES (?, ?, ?, ?, ?, ?)',
      [title, amount, category, expense_date, notes || '', req.user.id]
    );
    
    res.status(201).json({
      message: 'Expense created successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

app.put('/api/expenses/:id', [
  authenticateToken,
  body('title').notEmpty().withMessage('Title is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be a positive number'),
  body('category').notEmpty().withMessage('Category is required'),
  body('expense_date').isDate().withMessage('Valid date is required'),
], async (req, res) => {
  // Validate request
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  
  const { id } = req.params;
  const { title, amount, category, expense_date, notes } = req.body;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Check if expense exists and belongs to user
    const [expenses] = await connection.execute(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    
    if (expenses.length === 0) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    // Update expense
    await connection.execute(
      'UPDATE expenses SET title = ?, amount = ?, category = ?, expense_date = ?, notes = ? WHERE id = ?',
      [title, amount, category, expense_date, notes || '', id]
    );
    
    res.json({ message: 'Expense updated successfully' });
  } catch (error) {
    console.error('Error updating expense:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

app.delete('/api/expenses/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Check if expense exists and belongs to user
    const [expenses] = await connection.execute(
      'SELECT * FROM expenses WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );
    
    if (expenses.length === 0) {
      return res.status(404).json({ message: 'Expense not found' });
    }
    
    // Delete expense
    await connection.execute(
      'DELETE FROM expenses WHERE id = ?',
      [id]
    );
    
    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Error deleting expense:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

// Limits routes
app.get('/api/limits', authenticateToken, async (req, res) => {
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Get limits for the authenticated user
    const [limits] = await connection.execute(
      'SELECT daily_limit, weekly_limit FROM limits WHERE user_id = ?',
      [req.user.id]
    );
    
    if (limits.length === 0) {
      // Create default limits if not exists
      await connection.execute(
        'INSERT INTO limits (user_id, daily_limit, weekly_limit) VALUES (?, NULL, NULL)',
        [req.user.id]
      );
      
      return res.json({ daily_limit: null, weekly_limit: null });
    }
    
    res.json(limits[0]);
  } catch (error) {
    console.error('Error fetching limits:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

app.post('/api/limits', authenticateToken, async (req, res) => {
  const { daily_limit, weekly_limit } = req.body;
  let connection;
  
  try {
    connection = await createDbConnection();
    
    // Check if limits exist for user
    const [limits] = await connection.execute(
      'SELECT * FROM limits WHERE user_id = ?',
      [req.user.id]
    );
    
    if (limits.length === 0) {
      // Create limits
      await connection.execute(
        'INSERT INTO limits (user_id, daily_limit, weekly_limit) VALUES (?, ?, ?)',
        [req.user.id, daily_limit, weekly_limit]
      );
    } else {
      // Update limits
      await connection.execute(
        'UPDATE limits SET daily_limit = ?, weekly_limit = ? WHERE user_id = ?',
        [daily_limit, weekly_limit, req.user.id]
      );
    }
    
    res.json({ message: 'Spending limits updated successfully' });
  } catch (error) {
    console.error('Error updating limits:', error);
    res.status(500).json({ message: 'Server error' });
  } finally {
    if (connection) connection.end();
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});