import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, ChevronLeft, ChevronRight, Download, Eye } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import api from '../utils/api';

function Sales() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saleItems, setSaleItems] = useState([{ 
    productId: '', 
    boxes: 0, 
    trays: 0, 
    eggs: 0, 
    pricePerBox: 0, 
    discount: 0 
  }]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  });
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const rowsPerPage = 10;

  useEffect(() => {
    fetchSales();
    fetchProducts();
    fetchCustomers();
  }, []);

  const fetchSales = async () => {
    try {
      const response = await api.get('/sales');
      setSales(response.data);
    } catch (error) {
      console.error('Error fetching sales:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers');
      setCustomers(response.data);
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const handleCustomerSelect = (customerId) => {
    const customer = customers.find(c => c._id === customerId);
    if (customer) {
      setSelectedCustomerId(customerId);
      setCustomerInfo({
        name: customer.name,
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || ''
      });
    }
  };

  const addSaleItem = () => {
    setSaleItems([...saleItems, { 
      productId: '', 
      boxes: 0, 
      trays: 0, 
      eggs: 0, 
      pricePerBox: 0, 
      discount: 0 
    }]);
  };

  const removeSaleItem = (index) => {
    const newItems = saleItems.filter((_, i) => i !== index);
    setSaleItems(newItems);
  };

  const updateSaleItem = (index, field, value) => {
    const newItems = [...saleItems];
    
    if (field === 'productId') {
      const product = products.find(p => p._id === value);
      if (product) {
        newItems[index].pricePerBox = product.sellingPrice || 0;
      }
    }
    
    newItems[index][field] = value;
    setSaleItems(newItems);
  };

  // Helper function to calculate total eggs
  const calculateTotalEggs = (item) => {
    // 1 Box = 12 Trays, 1 Tray = 30 Eggs
    const boxEggs = (item.boxes || 0) * 12 * 30;
    const trayEggs = (item.trays || 0) * 30;
    const singleEggs = (item.eggs || 0);
    return boxEggs + trayEggs + singleEggs;
  };

  // Helper function to calculate boxes equivalent
  const calculateBoxesEquivalent = (item) => {
    const totalEggs = calculateTotalEggs(item);
    return totalEggs / (12 * 30); // Convert total eggs to boxes
  };

  // Helper function to calculate item total
  const calculateItemTotal = (item) => {
    const boxesEquivalent = calculateBoxesEquivalent(item);
    const pricePerBox = item.pricePerBox || 0;
    const discount = item.discount || 0;
    return (pricePerBox - discount) * boxesEquivalent;
  };

  const calculateTotal = () => {
    return saleItems.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const handleAddSale = async (e) => {
    e.preventDefault();
    
    if (isSubmitting) return; // Prevent double submission
    
    try {
      setIsSubmitting(true);
      const total = calculateTotal();
      
      // Validate items
      if (saleItems.filter(item => item.productId).length === 0) {
        alert('Please add at least one item');
        setIsSubmitting(false);
        return;
      }
      
      // Transform items to include all egg trading data
      const transformedItems = saleItems
        .filter(item => item.productId)
        .map(item => ({
          productId: item.productId,
          boxes: item.boxes || 0,
          trays: item.trays || 0,
          eggs: item.eggs || 0,
          pricePerBox: item.pricePerBox || 0,
          discount: item.discount || 0,
          total: calculateItemTotal(item)
        }));
      
      const saleData = {
        customer: {
          ...customerInfo,
          customerId: selectedCustomerId
        },
        items: transformedItems,
        total: total,
        type: 'sale',
        date: new Date().toISOString(),
        status: paymentAmount >= total ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending')
      };

      const response = await api.post('/sales', saleData);
      
      // Record payment if amount > 0
      if (paymentAmount > 0) {
        const paymentData = {
          type: 'received',
          amount: paymentAmount,
          paymentFor: 'sale',
          reference: response.data._id,
          customer: selectedCustomerId,
          paymentMethod: paymentMethod,
          date: new Date().toISOString(),
          notes: `Payment for Sale #${response.data._id}`
        };
        await api.post('/payments', paymentData);
      }
      
      setIsAddModalOpen(false);
      fetchSales();
      resetForm();
      alert('Sale created successfully!');
    } catch (error) {
      console.error('Error adding sale:', error);
      alert(error.response?.data?.message || 'Failed to create sale. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSale = async (id) => {
    if (window.confirm('Are you sure you want to delete this sale?')) {
      try {
        await api.delete(`/sales/${id}`);
        fetchSales();
      } catch (error) {
        console.error('Error deleting sale:', error);
      }
    }
  };

  const handleDownloadInvoice = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5001/api/sales/${id}/pdf`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to download invoice');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice');
    }
  };

  const resetForm = () => {
    setSaleItems([{ 
      productId: '', 
      boxes: 0, 
      trays: 0, 
      eggs: 0, 
      pricePerBox: 0, 
      discount: 0 
    }]);
    setSelectedCustomerId('');
    setCustomerInfo({
      name: '',
      email: '',
      phone: '',
      address: ''
    });
    setPaymentAmount(0);
    setPaymentMethod('cash');
  };

  const filteredSales = sales.filter((sale) =>
    sale.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredSales.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedSales = filteredSales.slice(startIndex, startIndex + rowsPerPage);

  const totalRevenue = sales.reduce((sum, sale) => sum + (sale.total || 0), 0);
  const totalPaid = sales.filter(s => s.status === 'paid').reduce((sum, sale) => sum + (sale.total || 0), 0);
  const totalPending = sales.filter(s => s.status === 'pending').reduce((sum, sale) => sum + (sale.total || 0), 0);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Sales</h1>
          <p className="text-gray-500">Manage your sales transactions</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> New Sale
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Total Revenue</CardTitle>
            <CardDescription>All sales</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">
              PKR {totalRevenue.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Paid Sales</CardTitle>
            <CardDescription>Completed payments</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">PKR {totalPaid.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pending Sales</CardTitle>
            <CardDescription>Awaiting payment</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-orange-600">
              PKR {totalPending.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales Records</CardTitle>
          <CardDescription>View and manage all sales transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search sales by customer or status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedSales.map((sale) => (
                <TableRow key={sale._id}>
                  <TableCell>{new Date(sale.date).toLocaleDateString()}</TableCell>
                  <TableCell>{sale.customer?.name || 'N/A'}</TableCell>
                  <TableCell>{sale.items?.length || 0} items</TableCell>
                  <TableCell className="font-medium">
                    PKR {sale.total?.toLocaleString() || 0}
                  </TableCell>
                  <TableCell className="text-green-600">
                    PKR {(sale.paidAmount || 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-red-600">
                    PKR {(sale.remainingAmount || sale.total || 0).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        sale.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : sale.status === 'partial'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {sale.status || 'pending'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDownloadInvoice(sale._id)}
                        title="Download Invoice"
                        className="text-green-600 hover:text-green-800"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteSale(sale._id)}
                        title="Delete Sale"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                Showing {startIndex + 1} to {Math.min(startIndex + rowsPerPage, filteredSales.length)} of {filteredSales.length} sales
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="flex items-center px-4">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Sale Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Sale</DialogTitle>
            <DialogDescription>Add a new sales transaction</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSale}>
            <div className="space-y-6 py-4">
              {/* Customer Selection */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Customer Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customer">Select Customer *</Label>
                    <Select value={selectedCustomerId} onValueChange={handleCustomerSelect}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((customer) => (
                          <SelectItem key={customer._id} value={customer._id}>
                            {customer.name} - PKR {customer.balance?.toLocaleString() || 0}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={customerInfo.phone} disabled className="bg-gray-100" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={customerInfo.email} disabled className="bg-gray-100" />
                  </div>
                  <div className="space-y-2">
                    <Label>Address</Label>
                    <Input value={customerInfo.address} disabled className="bg-gray-100" />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Sale Items</h3>
                <div className="text-xs text-gray-600 mb-2">1 Box = 12 Trays | 1 Tray = 30 Eggs | Price is per Box</div>
                {saleItems.map((item, index) => (
                  <div key={index} className="border rounded-lg p-3 mb-3">
                    <div className="grid grid-cols-12 gap-2 mb-2">
                      {/* Product Selection */}
                      <div className="col-span-12 md:col-span-4">
                        <Label className="text-xs">Product</Label>
                        <Select
                          value={item.productId}
                          onValueChange={(value) => updateSaleItem(index, 'productId', value)}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((product) => (
                              <SelectItem key={product._id} value={product._id}>
                                {product.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Boxes */}
                      <div className="col-span-3 md:col-span-2">
                        <Label className="text-xs">Boxes</Label>
                        <Input
                          type="number"
                          min="0"
                          value={item.boxes}
                          onChange={(e) => updateSaleItem(index, 'boxes', parseInt(e.target.value) || 0)}
                          onFocus={(e) => e.target.value === '0' && e.target.select()}
                          placeholder="0"
                          className="h-9"
                        />
                      </div>

                      {/* Trays */}
                      <div className="col-span-3 md:col-span-2">
                        <Label className="text-xs">Trays</Label>
                        <Input
                          type="number"
                          min="0"
                          max="11"
                          value={item.trays}
                          onChange={(e) => updateSaleItem(index, 'trays', parseInt(e.target.value) || 0)}
                          onFocus={(e) => e.target.value === '0' && e.target.select()}
                          placeholder="0"
                          className="h-9"
                        />
                      </div>

                      {/* Eggs */}
                      <div className="col-span-3 md:col-span-2">
                        <Label className="text-xs">Eggs</Label>
                        <Input
                          type="number"
                          min="0"
                          max="29"
                          value={item.eggs}
                          onChange={(e) => updateSaleItem(index, 'eggs', parseInt(e.target.value) || 0)}
                          onFocus={(e) => e.target.value === '0' && e.target.select()}
                          placeholder="0"
                          className="h-9"
                        />
                      </div>

                      {/* Delete Button */}
                      <div className="col-span-3 md:col-span-2 flex items-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeSaleItem(index)}
                          className="h-9 w-full text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      {/* Price per Box */}
                      <div className="col-span-3">
                        <Label className="text-xs">Price/Box (PKR)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.pricePerBox}
                          onChange={(e) => updateSaleItem(index, 'pricePerBox', parseFloat(e.target.value) || 0)}
                          onFocus={(e) => e.target.value === '0' && e.target.select()}
                          placeholder="0"
                          className="h-9"
                        />
                      </div>

                      {/* Discount */}
                      <div className="col-span-3">
                        <Label className="text-xs">Discount (PKR)</Label>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.discount}
                          onChange={(e) => updateSaleItem(index, 'discount', parseFloat(e.target.value) || 0)}
                          onFocus={(e) => e.target.value === '0' && e.target.select()}
                          placeholder="0"
                          className="h-9"
                        />
                      </div>

                      {/* Net Price per Box */}
                      <div className="col-span-3">
                        <Label className="text-xs">Net Price/Box</Label>
                        <Input
                          type="text"
                          value={`PKR ${((item.pricePerBox || 0) - (item.discount || 0)).toLocaleString()}`}
                          disabled
                          className="h-9 bg-green-50 font-medium"
                        />
                      </div>

                      {/* Item Total */}
                      <div className="col-span-3">
                        <Label className="text-xs">Total Amount</Label>
                        <Input
                          value={`PKR ${calculateItemTotal(item).toFixed(2)}`}
                          disabled
                          className="bg-blue-50 font-semibold h-9"
                        />
                      </div>
                    </div>

                    {/* Summary Row */}
                    <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded">
                      Total: {calculateTotalEggs(item)} eggs = {calculateBoxesEquivalent(item).toFixed(2)} boxes × (PKR {item.pricePerBox} - PKR {item.discount}) = PKR {calculateItemTotal(item).toFixed(2)}
                    </div>
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={addSaleItem} className="mt-2">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>

              {/* Payment */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Payment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="paymentAmount">Payment Amount (PKR)</Label>
                    <Input
                      id="paymentAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between mb-2">
                    <span className="font-medium">Total Amount:</span>
                    <span className="font-bold">PKR {calculateTotal().toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between mb-2">
                    <span className="font-medium">Payment:</span>
                    <span className="text-green-600 font-bold">PKR {paymentAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t">
                    <span className="font-medium">Balance:</span>
                    <span className={`font-bold ${(calculateTotal() - paymentAmount) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                      PKR {Math.abs(calculateTotal() - paymentAmount).toFixed(2)}
                      {(calculateTotal() - paymentAmount) < 0 && ' (Overpaid)'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating...' : 'Create Sale'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Sales;
