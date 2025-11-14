import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { 
  Package, 
  AlertTriangle, 
  DollarSign, 
  Receipt, 
  TrendingUp,
  TrendingDown,
  Loader2,
  Box,
  Layers,
  Circle
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../utils/api';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [salesData, setSalesData] = useState([]);
  const [stockActivity, setStockActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, salesRes, stockRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/sales-chart?period=week'),
        api.get('/dashboard/stock-activity?period=week')
      ]);
      setStats(statsRes.data);
      setSalesData(salesRes.data);
      setStockActivity(stockRes.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon, color, bgColor }) => (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
      <CardContent className="p-6">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
            <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          </div>
          <div className={`${bgColor} rounded-full p-3`}>
            <Icon className={`h-6 w-6 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your inventory.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={stats?.overview?.totalProducts || 0}
          icon={Package}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
        <StatCard
          title="Low Stock Items"
          value={stats?.overview?.lowStockProducts || 0}
          icon={AlertTriangle}
          color="text-orange-600"
          bgColor="bg-orange-50"
        />
        <StatCard
          title="Inventory Value"
          value={`PKR ${(parseFloat(stats?.overview?.inventoryValue) || 0).toLocaleString()}`}
          icon={DollarSign}
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <StatCard
          title="Total Transactions"
          value={stats?.overview?.totalTransactions || 0}
          icon={Receipt}
          color="text-purple-600"
          bgColor="bg-purple-50"
        />
      </div>

      {/* Stock Report - Boxes, Trays, Eggs */}
      <Card className="overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50">
          <CardTitle className="flex items-center space-x-2">
            <Package className="h-5 w-5 text-blue-600" />
            <span>Total Stock Report</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-blue-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total in Boxes</p>
                  <h3 className="text-2xl font-bold text-blue-600">
                    {stats?.stockReport?.totalInBoxes || '0.00'}
                  </h3>
                </div>
                <Box className="h-10 w-10 text-blue-400" />
              </div>
            </div>
            
            <div className="bg-white border-2 border-green-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Boxes</p>
                  <h3 className="text-2xl font-bold text-green-600">
                    {stats?.stockReport?.totalBoxes || 0}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">360 eggs each</p>
                </div>
                <Box className="h-10 w-10 text-green-400" />
              </div>
            </div>
            
            <div className="bg-white border-2 border-purple-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Trays</p>
                  <h3 className="text-2xl font-bold text-purple-600">
                    {stats?.stockReport?.totalTrays || 0}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">30 eggs each</p>
                </div>
                <Layers className="h-10 w-10 text-purple-400" />
              </div>
            </div>
            
            <div className="bg-white border-2 border-orange-100 rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Eggs</p>
                  <h3 className="text-2xl font-bold text-orange-600">
                    {stats?.stockReport?.totalEggs || 0}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Individual eggs</p>
                </div>
                <Circle className="h-10 w-10 text-orange-400" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payables and Receivables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Receivables</p>
                <h3 className="text-2xl font-bold text-green-600">
                  PKR {(stats?.overview?.receivables || 0).toLocaleString()}
                </h3>
                <p className="text-xs text-gray-500 mt-1">Pending payments from customers</p>
              </div>
              <div className="bg-green-50 rounded-full p-3">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="overflow-hidden hover:shadow-lg transition-shadow duration-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">Payables</p>
                <h3 className="text-2xl font-bold text-red-600">
                  PKR {(stats?.overview?.payables || 0).toLocaleString()}
                </h3>
                <p className="text-xs text-gray-500 mt-1">Pending payments to suppliers</p>
              </div>
              <div className="bg-red-50 rounded-full p-3">
                <TrendingDown className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5 text-gray-700" />
              <span>Sales & Purchases Overview</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Sales (PKR)" 
                />
                <Line 
                  type="monotone" 
                  dataKey="purchases" 
                  stroke="#f97316" 
                  strokeWidth={2}
                  name="Purchases (PKR)" 
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Stock Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Package className="h-5 w-5 text-gray-700" />
              <span>Stock Activity (Boxes)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis stroke="#6b7280" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="stockIn" 
                  fill="#10b981" 
                  name="Stock In (Boxes)" 
                  radius={[8, 8, 0, 0]}
                />
                <Bar 
                  dataKey="stockOut" 
                  fill="#ef4444" 
                  name="Stock Out (Boxes)" 
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alerts */}
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-orange-600" />
            <span>Low Stock Alerts</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {stats?.lowStockAlerts?.length > 0 ? (
              stats.lowStockAlerts.map((item, index) => (
                <div 
                  key={index} 
                  className="p-3 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors"
                >
                  <p className="font-semibold text-gray-900 text-sm">{item.productName}</p>
                  <p className="text-xs text-gray-600 mt-1">SKU: {item.sku}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-600">Stock: {item.currentStock.toFixed(2)} boxes</span>
                    <span className="text-xs text-orange-600 font-medium">
                      Min: {item.minStock} boxes
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No low stock items</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Receipt className="h-5 w-5 text-gray-700" />
            <span>Recent Transactions</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-semibold">Transaction #</TableHead>
                  <TableHead className="font-semibold">Customer/Supplier</TableHead>
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Total</TableHead>
                  <TableHead className="font-semibold">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats?.recentTransactions?.map((transaction) => (
                  <TableRow key={transaction.id} className="hover:bg-gray-50">
                    <TableCell className="font-mono text-sm">
                      {transaction.id?.slice(-8)}
                    </TableCell>
                    <TableCell>{transaction.customer}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        transaction.type === 'sale' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {transaction.type === 'sale' ? (
                          <TrendingDown className="h-3 w-3 mr-1" />
                        ) : (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        )}
                        {transaction.type}
                      </span>
                    </TableCell>
                    <TableCell className="font-semibold">
                      PKR {transaction.amount.toFixed(2)}
                    </TableCell>
                    <TableCell className="text-gray-600">
                      {new Date(transaction.date).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
