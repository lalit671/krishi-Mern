"use client";

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X, Upload, Package, CheckCircle2, Smartphone, CreditCard } from 'lucide-react';
import { authFetch } from '@/lib/api';

const CATEGORIES = ["Seeds", "Fertilizers", "Equipment", "Pesticides", "Tools", "Irrigation", "Other"];

export default function AddProduct({ onClose, onSuccess }: { onClose: () => void; onSuccess?: () => void }) {
  const [step, setStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    stock: '',
    unit: 'kg',
    description: '',
    payment_method: 'upi',
    upi_id: '',
    bank_account: '',
    ifsc_code: ''
  });

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      alert('Camera access denied');
    }
  };

  const capturePhoto = () => {
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current!.videoWidth;
    canvas.height = videoRef.current!.videoHeight;
    canvas.getContext('2d')!.drawImage(videoRef.current!, 0, 0);
    setImagePreview(canvas.toDataURL());
    stopCamera();
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      setCameraActive(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setImagePreview(URL.createObjectURL(file));
  };

  const validateStep = () => {
    const newErrors: Record<string, string> = {};
    
    if (step === 1) {
      if (!imagePreview) newErrors.image = 'Product image required';
      if (!formData.name) newErrors.name = 'Product name required';
      if (!formData.category) newErrors.category = 'Category required';
      if (!formData.description) newErrors.description = 'Description required';
    }
    
    if (step === 2) {
      if (!formData.price || parseFloat(formData.price) <= 0) newErrors.price = 'Valid price required';
      if (!formData.stock || parseInt(formData.stock) <= 0) newErrors.stock = 'Valid stock required';
    }
    
    if (step === 3) {
      if (formData.payment_method === 'upi' && !formData.upi_id) newErrors.upi_id = 'UPI ID required';
      if (formData.payment_method === 'bank') {
        if (!formData.bank_account) newErrors.bank_account = 'Account number required';
        if (!formData.ifsc_code) newErrors.ifsc_code = 'IFSC code required';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) setStep(step + 1);
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    
    setLoading(true);
    try {
      const productData = {
        name: formData.name,
        category: formData.category,
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock),
        unit: formData.unit,
        description: formData.description,
        image: imagePreview,
        upi_id: formData.payment_method === 'upi' ? formData.upi_id : null,
        bank_account: formData.payment_method === 'bank' ? formData.bank_account : null,
        ifsc_code: formData.payment_method === 'bank' ? formData.ifsc_code : null
      };

      const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/merchant/products`, {
        method: 'POST',
        body: JSON.stringify(productData)
      });

      if (res.ok) {
        onSuccess?.();
        onClose();
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to add product');
      }
    } catch (err) {
      alert('Failed to add product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
        className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        
        <div className="sticky top-0 bg-[#0a1020] border-b border-[#1e2a3a] p-6 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-white">Add Product to Marketplace</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-between px-6 py-4 bg-[#060d1a]">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                step >= s ? 'bg-[#0566d9] text-white' : 'bg-[#1e2a3a] text-zinc-500'
              }`}>{s}</div>
              {s < 3 && <div className={`flex-1 h-1 mx-2 ${step > s ? 'bg-[#0566d9]' : 'bg-[#1e2a3a]'}`} />}
            </div>
          ))}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Image & Basic Info */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h3 className="text-xl font-bold text-white mb-4">Product Details</h3>
                
                <div className="mb-6">
                  <label className="text-sm font-bold text-zinc-400 mb-2 block">Product Image</label>
                  {!imagePreview ? (
                    <div className="space-y-3">
                      <button onClick={startCamera}
                        className="w-full h-32 border-2 border-dashed border-[#1e2a3a] bg-[#060d1a] hover:border-[#0566d9] flex flex-col items-center justify-center gap-2 rounded-xl transition-colors">
                        <Camera className="w-8 h-8 text-[#4edea3]" />
                        <span className="text-white font-bold">Take Photo</span>
                      </button>
                      <button onClick={() => fileInputRef.current?.click()}
                        className="w-full border border-[#1e2a3a] text-white py-2 rounded-xl hover:bg-[#060d1a] transition-colors">
                        <Upload className="w-4 h-4 inline mr-2" />Upload from Gallery
                      </button>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />
                    </div>
                  ) : (
                    <div className="relative">
                      <img src={imagePreview} alt="Product" className="w-full h-64 object-cover rounded-xl" />
                      <button onClick={() => setImagePreview(null)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  {errors.image && <p className="text-red-400 text-sm mt-1">{errors.image}</p>}
                </div>

                {cameraActive && (
                  <div className="fixed inset-0 z-50 bg-black flex flex-col">
                    <video ref={videoRef} autoPlay playsInline className="flex-1 object-cover" />
                    <div className="p-4 flex justify-center gap-4">
                      <button onClick={capturePhoto} className="bg-[#0566d9] text-white px-6 py-3 rounded-xl font-bold">
                        <Camera className="w-5 h-5 inline mr-2" />Capture
                      </button>
                      <button onClick={stopCamera} className="border border-white text-white px-6 py-3 rounded-xl">Cancel</button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Product Name</label>
                    <input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="e.g., Premium Urea Fertilizer"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                    {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Category</label>
                    <select value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white">
                      <option value="">Select Category</option>
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                    {errors.category && <p className="text-red-400 text-sm mt-1">{errors.category}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Description</label>
                    <textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Describe your product..." rows={3}
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white resize-none" />
                    {errors.description && <p className="text-red-400 text-sm mt-1">{errors.description}</p>}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 2: Pricing & Stock */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h3 className="text-xl font-bold text-white mb-4">Pricing & Inventory</h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Price (₹)</label>
                    <input type="number" value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})}
                      placeholder="Enter price"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                    {errors.price && <p className="text-red-400 text-sm mt-1">{errors.price}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-bold text-zinc-400 mb-2 block">Stock Quantity</label>
                      <input type="number" value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})}
                        placeholder="Available stock"
                        className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                      {errors.stock && <p className="text-red-400 text-sm mt-1">{errors.stock}</p>}
                    </div>

                    <div>
                      <label className="text-sm font-bold text-zinc-400 mb-2 block">Unit</label>
                      <select value={formData.unit} onChange={(e) => setFormData({...formData, unit: e.target.value})}
                        className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white">
                        <option value="kg">Kilogram (kg)</option>
                        <option value="bag">Bag</option>
                        <option value="liter">Liter</option>
                        <option value="piece">Piece</option>
                        <option value="box">Box</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-xl p-4 mt-6">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="w-5 h-5 text-[#4edea3]" />
                      <span className="font-bold text-[#4edea3]">Merchant Product</span>
                    </div>
                    <p className="text-sm text-zinc-400">
                      This product will be listed in the marketplace for farmers to purchase.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Payment Details */}
            {step === 3 && (
              <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h3 className="text-xl font-bold text-white mb-4">Payment Details</h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Payment Method</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button onClick={() => setFormData({...formData, payment_method: 'upi'})}
                        className={`p-4 rounded-xl border-2 ${formData.payment_method === 'upi' ? 'border-[#0566d9] bg-[#0566d9]/10' : 'border-[#1e2a3a] bg-[#060d1a]'}`}>
                        <Smartphone className="w-6 h-6 text-[#4edea3] mb-2" />
                        <div className="font-bold text-white">UPI</div>
                      </button>
                      <button onClick={() => setFormData({...formData, payment_method: 'bank'})}
                        className={`p-4 rounded-xl border-2 ${formData.payment_method === 'bank' ? 'border-[#0566d9] bg-[#0566d9]/10' : 'border-[#1e2a3a] bg-[#060d1a]'}`}>
                        <CreditCard className="w-6 h-6 text-[#4edea3] mb-2" />
                        <div className="font-bold text-white">Bank Account</div>
                      </button>
                    </div>
                  </div>

                  {formData.payment_method === 'upi' ? (
                    <div>
                      <label className="text-sm font-bold text-zinc-400 mb-2 block">UPI ID</label>
                      <input value={formData.upi_id} onChange={(e) => setFormData({...formData, upi_id: e.target.value})}
                        placeholder="yourname@upi"
                        className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                      {errors.upi_id && <p className="text-red-400 text-sm mt-1">{errors.upi_id}</p>}
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="text-sm font-bold text-zinc-400 mb-2 block">Account Number</label>
                        <input value={formData.bank_account} onChange={(e) => setFormData({...formData, bank_account: e.target.value})}
                          placeholder="Enter account number"
                          className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                        {errors.bank_account && <p className="text-red-400 text-sm mt-1">{errors.bank_account}</p>}
                      </div>
                      <div>
                        <label className="text-sm font-bold text-zinc-400 mb-2 block">IFSC Code</label>
                        <input value={formData.ifsc_code} onChange={(e) => setFormData({...formData, ifsc_code: e.target.value})}
                          placeholder="Enter IFSC code"
                          className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-3 text-white" />
                        {errors.ifsc_code && <p className="text-red-400 text-sm mt-1">{errors.ifsc_code}</p>}
                      </div>
                    </>
                  )}

                  <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-xl p-4 mt-6">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-5 h-5 text-[#4edea3]" />
                      <span className="font-bold text-[#4edea3]">Summary</span>
                    </div>
                    <div className="space-y-1 text-sm text-white">
                      <div className="flex justify-between">
                        <span>Product:</span>
                        <span className="font-bold">{formData.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Price:</span>
                        <span className="font-bold">₹{formData.price}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Stock:</span>
                        <span className="font-bold">{formData.stock} {formData.unit}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="sticky bottom-0 bg-[#0a1020] border-t border-[#1e2a3a] p-6 flex gap-4">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)}
              className="flex-1 border border-[#1e2a3a] text-white py-3 rounded-xl hover:bg-[#060d1a] transition-colors">
              Back
            </button>
          )}
          {step < 3 ? (
            <button onClick={handleNext}
              className="flex-1 bg-[#0566d9] text-white py-3 rounded-xl hover:bg-[#0566d9]/80 transition-colors font-bold">
              Next
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading}
              className="flex-1 bg-[#0566d9] text-white py-3 rounded-xl hover:bg-[#0566d9]/80 transition-colors font-bold disabled:opacity-50">
              {loading ? 'Adding...' : 'Add Product'}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
