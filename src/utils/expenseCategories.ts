export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

// Define expense categories with colors for charts and UI
const expenseCategories: Category[] = [
  {
    id: 'food',
    name: 'Food & Dining',
    color: '#FF6384',
    icon: 'utensils'
  },
  {
    id: 'transportation',
    name: 'Transportation',
    color: '#36A2EB',
    icon: 'car'
  },
  {
    id: 'housing',
    name: 'Housing & Rent',
    color: '#FFCE56',
    icon: 'home'
  },
  {
    id: 'utilities',
    name: 'Utilities',
    color: '#4BC0C0',
    icon: 'lightbulb'
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    color: '#9966FF',
    icon: 'tv'
  },
  {
    id: 'shopping',
    name: 'Shopping',
    color: '#FF9F40',
    icon: 'shopping-bag'
  },
  {
    id: 'healthcare',
    name: 'Healthcare',
    color: '#C9CBCF',
    icon: 'heart-pulse'
  },
  {
    id: 'travel',
    name: 'Travel',
    color: '#7ED3B2',
    icon: 'plane'
  },
  {
    id: 'education',
    name: 'Education',
    color: '#B2A3FF',
    icon: 'book'
  },
  {
    id: 'personal',
    name: 'Personal Care',
    color: '#FFA3D7',
    icon: 'user'
  },
  {
    id: 'other',
    name: 'Other',
    color: '#808080',
    icon: 'more-horizontal'
  }
];

export default expenseCategories;