"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Loader2, MapPin, User, Phone, CreditCard, Smartphone, Banknote, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: Array<{
    item: {
      id: string;
      title: string;
      price: number;
      image: string;
      unit: string;
    };
    quantity: number;
  }>;
  onSuccess: (orderId: string) => void;
  onCheckout: (orderData: any) => Promise<any>;
}

export default function CheckoutModal({ isOpen, onClose, items, onSuccess, onCheckout }: CheckoutModalProps) {
  const [step, setStep] = useState<'form' | 'payment' | 'success'>('form');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [deliveryCode, setDeliveryCodeState] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    recipientName: '',
    phone: '',
    address: '',
    pincode: '',
    paymentMethod: 'COD' as 'COD' | 'UPI' | 'CARD',
    upiId: '',
    upiTransactionId: ''
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Calculate totals
  const subtotal = items.reduce((acc, i) => acc + (i.item.price * i.quantity), 0);
  const deliveryFee = subtotal >= 1000 ? 0 : 50;
  const total = subtotal + deliveryFee;

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.recipientName.trim()) {
      errors.recipientName = 'Recipient name is required';
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      errors.phone = 'Enter valid 10-digit mobile number';
    }
    if (!formData.address.trim()) {
      errors.address = 'Delivery address is required';
    }
    if (!formData.pincode.trim()) {
      errors.pincode = 'Pincode is required';
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      errors.pincode = 'Enter valid 6-digit pincode';
    }

    if (formData.paymentMethod === 'UPI' && !formData.upiTransactionId.trim()) {
      errors.upiTransactionId = 'UPI Transaction ID is required';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleContinueToPayment = () => {
    if (validateForm()) {
      setStep('payment');
      setError(null);
    }
  };

  const handlePlaceOrder = async () => {
    setIsProcessing(true);
    setError(null);

    try {
      const farmerId = localStorage.getItem('activeFarmerId') || 'guest';
      
      const orderData = {
        buyer_id: farmerId,
        items: items.map(i => ({
          listing_id: i.item.id,
          quantity_kg: i.quantity
        })),
        recipient_name: formData.recipientName,
        delivery_address: formData.address,
        pincode: formData.pincode,
        phone: formData.phone,
        payment_method: formData.paymentMethod,
        upi_transaction_id: formData.paymentMethod === 'UPI' ? formData.upiTransactionId : null
      };

      const result = await onCheckout(orderData);
      
      if (result.success) {
        setOrderId(result.order.id);
        setDeliveryCodeState(result.delivery_code);
        setStep('success');
        onSuccess(result.order.id);
      } else {
        setError(result.error || 'Order placement failed');
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      setError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setStep('form');
    setFormData({
      recipientName: '',
      phone: '',
      address: '',
      pincode: '',
      paymentMethod: 'COD',
      upiId: '',
      upiTransactionId: ''
    });
    setFormErrors({});
    setError(null);
    setOrderId(null);
    setDeliveryCodeState(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }} 
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      >
        <motion.div 
          initial={{ scale: 0.9, y: 20 }} 
          animate={{ scale: 1, y: 0 }} 
          className="bg-[#151b2b] border border-[#3c4a42] rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.2)]"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#10b981]/20 to-[#0566d9]/20 p-6 border-b border-[#3c4a42] flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">
                {step === 'form' && 'Delivery Details'}
                {step === 'payment' && 'Payment & Confirmation'}
                {step === 'success' && 'Order Confirmed'}
              </h2>
              <p className="text-xs text-[#bbcabf]">
                {step === 'form' && 'Enter your delivery information'}
                {step === 'payment' && 'Review and complete your order'}
                {step === 'success' && `Order #${orderId?.slice(0, 8)}`}
              </p>
            </div>
            <button 
              onClick={handleClose} 
              className="bg-[#0d1322] p-2 rounded-full text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="overflow-y-auto max-h-[calc(90vh-100px)]">
            {/* STEP 1: Delivery Form */}
            {step === 'form' && (
              <div className="p-8 space-y-6">
                {/* Order Summary */}
                <div className="bg-[#0d1322] p-4 rounded-2xl border border-[#3c4a42]/50">
                  <h3 className="text-sm font-bold text-[#bbcabf] mb-3">Order Summary ({items.length} items)</h3>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {items.map((item) => (
                      <div key={item.item.id} className="flex justify-between text-sm">
                        <span className="text-white">{item.item.title} x {item.quantity}</span>
                        <span className="text-[#4edea3] font-mono">₹{(item.item.price * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery Information */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#bbcabf] uppercase tracking-wider flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Delivery Information
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-xs text-[#bbcabf] mb-2 block">Recipient Name *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#bbcabf]" />
                        <Input
                          value={formData.recipientName}
                          onChange={(e) => setFormData({ ...formData, recipientName: e.target.value })}
                          placeholder="Full name"
                          className={`bg-[#0d1322] border-[#3c4a42] h-12 pl-10 rounded-xl ${formErrors.recipientName ? 'border-red-500' : ''}`}
                        />
                      </div>
                      {formErrors.recipientName && <p className="text-red-400 text-xs mt-1">{formErrors.recipientName}</p>}
                    </div>

                    <div className="col-span-2">
                      <label className="text-xs text-[#bbcabf] mb-2 block">Phone Number *</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#bbcabf]" />
                        <Input
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                          placeholder="10-digit mobile number"
                          className={`bg-[#0d1322] border-[#3c4a42] h-12 pl-10 rounded-xl ${formErrors.phone ? 'border-red-500' : ''}`}
                        />
                      </div>
                      {formErrors.phone && <p className="text-red-400 text-xs mt-1">{formErrors.phone}</p>}
                    </div>

                    <div className="col-span-2">
                      <label className="text-xs text-[#bbcabf] mb-2 block">Delivery Address *</label>
                      <textarea
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        placeholder="House no., Street, Landmark, City, State"
                        rows={3}
                        className={`w-full bg-[#0d1322] border ${formErrors.address ? 'border-red-500' : 'border-[#3c4a42]'} rounded-xl p-3 text-white placeholder:text-[#bbcabf]/50 focus:outline-none focus:ring-2 focus:ring-[#10b981]/20`}
                      />
                      {formErrors.address && <p className="text-red-400 text-xs mt-1">{formErrors.address}</p>}
                    </div>

                    <div>
                      <label className="text-xs text-[#bbcabf] mb-2 block">Pincode *</label>
                      <Input
                        value={formData.pincode}
                        onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                        placeholder="6-digit pincode"
                        className={`bg-[#0d1322] border-[#3c4a42] h-12 rounded-xl ${formErrors.pincode ? 'border-red-500' : ''}`}
                      />
                      {formErrors.pincode && <p className="text-red-400 text-xs mt-1">{formErrors.pincode}</p>}
                    </div>
                  </div>
                </div>

                {/* Payment Method Selection */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-[#bbcabf] uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    Payment Method
                  </h3>

                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setFormData({ ...formData, paymentMethod: 'COD' })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.paymentMethod === 'COD'
                          ? 'border-[#10b981] bg-[#10b981]/10'
                          : 'border-[#3c4a42] bg-[#0d1322] hover:border-[#10b981]/50'
                      }`}
                    >
                      <Banknote className={`w-6 h-6 mx-auto mb-2 ${formData.paymentMethod === 'COD' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`} />
                      <p className={`text-xs font-bold ${formData.paymentMethod === 'COD' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`}>Cash on Delivery</p>
                    </button>

                    <button
                      onClick={() => setFormData({ ...formData, paymentMethod: 'UPI' })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.paymentMethod === 'UPI'
                          ? 'border-[#10b981] bg-[#10b981]/10'
                          : 'border-[#3c4a42] bg-[#0d1322] hover:border-[#10b981]/50'
                      }`}
                    >
                      <Smartphone className={`w-6 h-6 mx-auto mb-2 ${formData.paymentMethod === 'UPI' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`} />
                      <p className={`text-xs font-bold ${formData.paymentMethod === 'UPI' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`}>UPI</p>
                    </button>

                    <button
                      onClick={() => setFormData({ ...formData, paymentMethod: 'CARD' })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        formData.paymentMethod === 'CARD'
                          ? 'border-[#10b981] bg-[#10b981]/10'
                          : 'border-[#3c4a42] bg-[#0d1322] hover:border-[#10b981]/50'
                      }`}
                    >
                      <CreditCard className={`w-6 h-6 mx-auto mb-2 ${formData.paymentMethod === 'CARD' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`} />
                      <p className={`text-xs font-bold ${formData.paymentMethod === 'CARD' ? 'text-[#4edea3]' : 'text-[#bbcabf]'}`}>Card</p>
                    </button>
                  </div>

                  {formData.paymentMethod === 'UPI' && (
                    <div className="space-y-3 mt-4 p-4 bg-[#0d1322] rounded-xl border border-[#3c4a42]">
                      <p className="text-xs text-[#bbcabf]">Complete payment and enter transaction ID</p>
                      <Input
                        value={formData.upiTransactionId}
                        onChange={(e) => setFormData({ ...formData, upiTransactionId: e.target.value })}
                        placeholder="UPI Transaction ID"
                        className={`bg-[#151b2b] border-[#3c4a42] h-12 rounded-xl ${formErrors.upiTransactionId ? 'border-red-500' : ''}`}
                      />
                      {formErrors.upiTransactionId && <p className="text-red-400 text-xs">{formErrors.upiTransactionId}</p>}
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleContinueToPayment}
                  className="w-full h-14 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-bold text-lg rounded-xl shadow-[0_10px_30px_rgba(16,185,129,0.3)] hover:brightness-110"
                >
                  Continue to Review
                </Button>
              </div>
            )}

            {/* STEP 2: Payment Confirmation */}
            {step === 'payment' && (
              <div className="p-8 space-y-6">
                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 rounded-xl p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-red-400 font-bold text-sm">Order Failed</p>
                      <p className="text-red-300 text-xs mt-1">{error}</p>
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#bbcabf] uppercase tracking-wider">Order Items</h3>
                  {items.map((item) => (
                    <div key={item.item.id} className="flex gap-4 p-4 rounded-xl bg-[#0d1322] border border-[#3c4a42]/50">
                      <img src={item.item.image} className="w-16 h-16 rounded-lg object-cover" alt={item.item.title} />
                      <div className="flex-1">
                        <h4 className="font-bold text-white text-sm">{item.item.title}</h4>
                        <p className="text-[#bbcabf] text-xs">Quantity: {item.quantity} {item.item.unit}</p>
                        <p className="text-[#4edea3] font-mono text-sm mt-1">₹{(item.item.price * item.quantity).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Delivery Details */}
                <div className="bg-[#0d1322] p-4 rounded-xl border border-[#3c4a42]/50 space-y-2">
                  <h3 className="text-sm font-bold text-[#bbcabf] mb-3">Delivery Details</h3>
                  <div className="text-sm space-y-1">
                    <p className="text-white font-bold">{formData.recipientName}</p>
                    <p className="text-[#bbcabf]">{formData.phone}</p>
                    <p className="text-[#bbcabf]">{formData.address}</p>
                    <p className="text-[#bbcabf]">Pincode: {formData.pincode}</p>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="bg-[#0d1322] p-4 rounded-xl border border-[#3c4a42]/50">
                  <h3 className="text-sm font-bold text-[#bbcabf] mb-2">Payment Method</h3>
                  <div className="flex items-center gap-3">
                    {formData.paymentMethod === 'COD' && <Banknote className="w-5 h-5 text-[#4edea3]" />}
                    {formData.paymentMethod === 'UPI' && <Smartphone className="w-5 h-5 text-[#4edea3]" />}
                    {formData.paymentMethod === 'CARD' && <CreditCard className="w-5 h-5 text-[#4edea3]" />}
                    <span className="text-white font-bold">
                      {formData.paymentMethod === 'COD' && 'Cash on Delivery'}
                      {formData.paymentMethod === 'UPI' && `UPI (${formData.upiTransactionId})`}
                      {formData.paymentMethod === 'CARD' && 'Card Payment'}
                    </span>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="border-t border-[#3c4a42] pt-4 space-y-2">
                  <div className="flex justify-between text-[#bbcabf]">
                    <span>Subtotal</span>
                    <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-[#bbcabf]">
                    <span>Delivery Fee</span>
                    <span className={deliveryFee === 0 ? 'text-[#4edea3]' : ''}>
                      {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-white font-bold text-xl pt-2 border-t border-[#3c4a42]">
                    <span>Total</span>
                    <span>₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => setStep('form')}
                    variant="outline"
                    className="flex-1 h-14 border-[#3c4a42] text-white rounded-xl"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={handlePlaceOrder}
                    disabled={isProcessing}
                    className="flex-1 h-14 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-bold text-lg rounded-xl shadow-[0_10px_30px_rgba(16,185,129,0.3)] hover:brightness-110"
                  >
                    {isProcessing ? <Loader2 className="animate-spin" /> : 'Place Order'}
                  </Button>
                </div>

                <p className="text-center text-[10px] text-zinc-500 flex items-center justify-center gap-2">
                  🔒 Secure Checkout • Your data is protected
                </p>
              </div>
            )}

            {/* STEP 3: Success */}
            {step === 'success' && (
              <div className="p-8 py-12 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-20 h-20 bg-[#10b981]/20 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-[#10b981]"
                >
                  <CheckCircle2 className="w-10 h-10 text-[#4edea3]" />
                </motion.div>
                <h3 className="text-3xl font-extrabold text-white mb-2">Order Confirmed!</h3>
                <p className="text-[#bbcabf] mb-2">Order ID: {orderId?.slice(0, 13)}...</p>
                <p className="text-[#bbcabf] mb-8">
                  {formData.paymentMethod === 'COD' 
                    ? 'Your order will be delivered soon. Pay on delivery.' 
                    : 'Payment confirmed! Your order is being processed.'}
                </p>
                <div className="bg-[#0d1322] p-4 rounded-xl border border-[#3c4a42]/50 mb-8 text-left">
                  <p className="text-xs text-[#bbcabf] mb-2">Delivering to:</p>
                  <p className="text-white font-bold">{formData.recipientName}</p>
                  <p className="text-[#bbcabf] text-sm">{formData.address}</p>
                </div>
                
                {deliveryCode && (
                  <div className="bg-[#10b981]/10 border border-[#10b981]/30 p-4 rounded-xl mb-8">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-[#4edea3] rounded-full animate-pulse" />
                      <p className="text-xs text-[#4edea3] font-bold uppercase tracking-wider">Delivery Code</p>
                    </div>
                    <p className="text-[#4edea3] font-mono font-bold text-2xl text-center py-2">{deliveryCode}</p>
                    <p className="text-xs text-[#bbcabf] text-center">Share this code with the delivery person to confirm receipt</p>
                  </div>
                )}
                <Button
                  onClick={handleClose}
                  className="w-full h-12 bg-[#151b2b] border border-[#3c4a42] text-white rounded-xl hover:bg-[#1a2030]"
                >
                  Continue Shopping
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
