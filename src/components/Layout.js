import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  ShoppingBag, 
  FolderOpen, 
  Users, 
  LogOut,
  Menu,
  UserCheck,
  Receipt,
  CreditCard,
  X,
  ChevronDown,
  User,
  Lock
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Products', path: '/products', icon: Package },
    { label: 'Sales', path: '/sales', icon: ShoppingCart },
    { label: 'Purchases', path: '/purchases', icon: ShoppingBag },
    { label: 'Categories', path: '/categories', icon: FolderOpen },
    { label: 'Suppliers', path: '/suppliers', icon: Users },
    { label: 'Customers', path: '/customers', icon: UserCheck },
    { label: 'Expenses', path: '/expenses', icon: Receipt },
    { label: 'Payments', path: '/payments', icon: CreditCard },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 fixed w-full z-30 top-0">
        <div className="px-3 py-3 lg:px-5 lg:pl-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center justify-start">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg lg:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200"
              >
                <Menu className="w-6 h-6" />
              </button>
              <Link to="/dashboard" className="flex ml-2 md:mr-24">
                <Package className="h-8 w-8 text-blue-600 mr-3" />
                <span className="self-center text-xl font-semibold sm:text-2xl whitespace-nowrap">
                  Inventory
                </span>
              </Link>
            </div>
            
            {user && (
              <div className="flex items-center">
                <div className="relative">
                  <button
                    onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                    className="flex items-center space-x-2 text-sm bg-gray-100 rounded-lg p-2 hover:bg-gray-200 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                      {user.username?.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden md:block font-medium text-gray-700">{user.username}</span>
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  </button>
                  
                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="text-sm font-medium text-gray-900">{user.username}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          // TODO: Add password change functionality
                          alert('Password change feature coming soon!');
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Change Password</span>
                      </button>
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center space-x-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Sidebar */}
      {user && (
        <>
          {/* Overlay for mobile */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 bg-gray-900 bg-opacity-50 z-20 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}
          
          {/* Sidebar */}
          <aside
            className={`fixed top-0 left-0 z-40 w-64 h-screen pt-20 transition-transform ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            } bg-white border-r border-gray-200 lg:translate-x-0`}
          >
            {/* Logo Section */}
            <div className="px-4 py-6 border-b border-gray-200 mt-2">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg flex items-center justify-center">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-gray-900">Inventory</h2>
                  <p className="text-xs text-gray-500">Management System</p>
                </div>
              </div>
            </div>

            <div className="h-full px-3 pb-4 overflow-y-auto">
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute top-4 right-4 p-2 text-gray-500 rounded-lg lg:hidden hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
              
              <ul className="space-y-2 font-medium pt-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center p-2 rounded-lg group transition-colors ${
                          isActive
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className={`w-5 h-5 transition duration-75 ${
                          isActive ? 'text-blue-700' : 'text-gray-500 group-hover:text-gray-900'
                        }`} />
                        <span className="ml-3">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </>
      )}

      {/* Main Content */}
      <div className={`p-4 ${user ? 'lg:ml-64' : ''} mt-14`}>
        <div className="rounded-lg">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Layout;
