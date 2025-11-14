import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, ChevronLeft, ChevronRight, Download } from 'lucide-react';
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

function Purchases() {
  const [purchases, setPurchases] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [purchaseItems, setPurchaseItems] = useState([{ 
    productId: '', 
    boxes: 0, 
    trays: 0, 
    eggs: 0, 
    pricePerBox: 0, 
    discount: 0 
  }]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [supplierInfo, setSupplierInfo] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  });
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const rowsPerPage = 10;

  useEffect(() => {
    fetchPurchases();
    fetchProducts();
    fetchSuppliers();
  }, []);

  const fetchPurchases = async () => {
    try {
      const response = await api.get('/purchases');
      setPurchases(response.data);
    } catch (error) {
      console.error('Error fetching purchases:', error);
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

  const fetchSuppliers = async () => {
    try {
      const response = await api.get('/suppliers');
      setSuppliers(response.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const handleSupplierSelect = (supplierId) => {
    const supplier = suppliers.find(s => s._id === supplierId);
    if (supplier) {
      setSelectedSupplierId(supplierId);
      setSupplierInfo({
        name: supplier.name,
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || ''
      });
    }
  };

  const addPurchaseItem = () => {
    setPurchaseItems([...purchaseItems, { 
      productId: '', 
      boxes: 0, 
      trays: 0, 
      eggs: 0, 
      pricePerBox: 0, 
      discount: 0 
    }]);
  };

  const removePurchaseItem = (index) => {
    const newItems = purchaseItems.filter((_, i) => i !== index);
    setPurchaseItems(newItems);
  };

  const updatePurchaseItem = (index, field, value) => {
    const newItems = [...purchaseItems];
    
    if (field === 'productId') {
      const product = products.find(p => p._id === value);
      if (product) {
        newItems[index].pricePerBox = product.purchasePrice || 0;
      }
    }
    
    newItems[index][field] = value;
    setPurchaseItems(newItems);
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
    return purchaseItems.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  };

  const handleAddPurchase = async (e) => {
    e.preventDefault();
    
    if (isSubmitting) return; // Prevent double submission
    
    try {
      setIsSubmitting(true);
      const total = calculateTotal();
      
      // Validate items
      if (purchaseItems.filter(item => item.productId).length === 0) {
        alert('Please add at least one item');
        setIsSubmitting(false);
        return;
      }
      
      // Transform items to include all egg trading data
      const transformedItems = purchaseItems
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
      
      const purchaseData = {
        supplier: {
          ...supplierInfo,
          supplierId: selectedSupplierId
        },
        items: transformedItems,
        total: total,
        type: 'purchase',
        date: new Date().toISOString(),
        status: paymentAmount >= total ? 'paid' : (paymentAmount > 0 ? 'partial' : 'pending')
      };

      const response = await api.post('/purchases', purchaseData);
      
      // Record payment if amount > 0
      if (paymentAmount > 0) {
        const paymentData = {
          type: 'paid',
          amount: paymentAmount,
          paymentFor: 'purchase',
          reference: response.data._id,
          supplier: selectedSupplierId,
          paymentMethod: paymentMethod,
          date: new Date().toISOString(),
          notes: `Payment for Purchase #${response.data._id}`
        };
        await api.post('/payments', paymentData);
      }
      
      setIsAddModalOpen(false);
      fetchPurchases();
      resetForm();
      alert('Purchase created successfully!');
    } catch (error) {
      console.error('Error adding purchase:', error);
      alert(error.response?.data?.message || 'Failed to create purchase. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePurchase = async (id) => {
    if (window.confirm('Are you sure you want to delete this purchase?')) {
      try {
        await api.delete(`/purchases/${id}`);
        fetchPurchases();
      } catch (error) {
        console.error('Error deleting purchase:', error);
      }
    }
  };

  const handleDownloadPurchaseOrder = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5001/api/purchases/${id}/pdf`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to download purchase order');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchase_order_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading purchase order:', error);
      alert('Failed to download purchase order');
    }
  };

  const resetForm = () => {
    setPurchaseItems([{ 
      productId: '', 
      boxes: 0, 
      trays: 0, 
      eggs: 0, 
      pricePerBox: 0, 
      discount: 0 
    }]);
    setSelectedSupplierId('');
    setSupplierInfo({
      name: '',
      email: '',
      phone: '',
      address: ''
    });
    setPaymentAmount(0);
    setPaymentMethod('cash');
  };

  const filteredPurchases = purchases.filter((purchase) =>
    purchase.supplier?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    purchase.status?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredPurchases.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedPurchases = filteredPurchases.slice(startIndex, startIndex + rowsPerPage);

  const totalSpent = purchases.reduce((sum, purchase) => sum + (purchase.total || 0), 0);
  const totalPaid = purchases.filter(p => p.status === 'paid').reduce((sum, purchase) => sum + (purchase.total || 0), 0);
  const totalPending = purchases.filter(p => p.status === 'pending').reduce((sum, purchase) => sum + (purchase.total || 0), 0);

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Purchases</h1>
          <p className="text-gray-500">Manage your purchase orders</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> New Purchase
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Total Spent</CardTitle>
            <CardDescription>All purchases</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-blue-600">
              PKR {totalSpent.toLocaleString()}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Paid Purchases</CardTitle>
            <CardDescription>Completed payments</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-green-600">PKR {totalPaid.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pending Purchases</CardTitle>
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
          <CardTitle>Purchase Records</CardTitle>
          <CardDescription>View and manage all purchase orders</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search purchases by supplier or status..."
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
                <TableHead>Supplier</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedPurchases.map((purchase) => (
                <TableRow key={purchase._id}>
                  <TableCell>{new Date(purchase.date).toLocaleDateString()}</TableCell>
                  <TableCell>{purchase.supplier?.name || 'N/A'}</TableCell>
                  <TableCell>{purchase.items?.length || 0} items</TableCell>
                  <TableCell className="font-medium">
                    PKR {purchase.total?.toLocaleString() || 0}
                  </TableCell>
                  <TableCell className="text-green-600">
                    PKR {(purchase.paidAmount || 0).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-red-600">
                    PKR {(purchase.remainingAmount || purchase.total || 0).toLocaleString()}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        purchase.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : purchase.status === 'partial'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {purchase.status || 'pending'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDownloadPurchaseOrder(purchase._id)}
                        title="Download Purchase Order"
                        className="text-green-600 hover:text-green-800"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeletePurchase(purchase._id)}
                        title="Delete Purchase"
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
                Showing {startIndex + 1} to {Math.min(startIndex + rowsPerPage, filteredPurchases.length)} of {filteredPurchases.length} purchases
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

      {/* Add Purchase Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Purchase</DialogTitle>
            <DialogDescription>Add a new purchase order</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddPurchase}>
            <div className="space-y-6 py-4">
              {/* Supplier Selection */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Supplier Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="supplier">Select Supplier *</Label>
                    <Select value={selectedSupplierId} onValueChange={handleSupplierSelect}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose supplier" />
                      </SelectTrigger>
                      <SelectContent>
                        {suppliers.map((supplier) => (
                          <SelectItem key={supplier._id} value={supplier._id}>
                            {supplier.name} - PKR {supplier.balance?.toLocaleString() || 0}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input value={supplierInfo.phone} disabled className="bg-gray-100" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input value={supplierInfo.email} disabled className="bg-gray-100" />
                  </div>
                  <div className="space-y-2">
                    <Label>Address</Label>
                    <Input value={supplierInfo.address} disabled className="bg-gray-100" />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Purchase Items</h3>
                <div className="text-xs text-gray-600 mb-2">1 Box = 12 Trays | 1 Tray = 30 Eggs | Price is per Box</div>
                {purchaseItems.map((item, index) => (
                  <div key={index} className="border rounded-lg p-3 mb-3">
                    <div className="grid grid-cols-12 gap-2 mb-2">
                      {/* Product Selection */}
                      <div className="col-span-12 md:col-span-4">
                        <Label className="text-xs">Product</Label>
                        <Select
                          value={item.productId}
                          onValueChange={(value) => updatePurchaseItem(index, 'productId', value)}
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
                          onChange={(e) => updatePurchaseItem(index, 'boxes', parseInt(e.target.value) || 0)}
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
                          onChange={(e) => updatePurchaseItem(index, 'trays', parseInt(e.target.value) || 0)}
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
                          onChange={(e) => updatePurchaseItem(index, 'eggs', parseInt(e.target.value) || 0)}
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
                          onClick={() => removePurchaseItem(index)}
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
                          onChange={(e) => updatePurchaseItem(index, 'pricePerBox', parseFloat(e.target.value) || 0)}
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
                          onChange={(e) => updatePurchaseItem(index, 'discount', parseFloat(e.target.value) || 0)}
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
                <Button type="button" variant="outline" onClick={addPurchaseItem} className="mt-2">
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
                {isSubmitting ? 'Creating...' : 'Create Purchase'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Purchases;
