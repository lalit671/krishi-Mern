"use client";

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Camera, X, Upload, DollarSign, Package, MapPin, 
  TrendingUp, Building2, Users, CheckCircle2, AlertCircle,
  CreditCard, Smartphone
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface SellCropProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function SellCrop({ onClose, onSuccess }: SellCropProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [mandiPrice, setMandiPrice] = useState<{avg: number, min: number, max: number} | null>(null);
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    crop_type: '',
    quantity_kg: '',
    quality_grade: 'B',
    price_per_kg: '',
    location: '',
    target_buyer: 'marketplace' as 'marketplace' | 'merchant',
    merchant_id: '',
    payment_method: 'upi' as 'upi' | 'bank',
    upi_id: '',
    bank_account: '',
    ifsc_code: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (formData.crop_type) {
      fetchMandiPrice(formData.crop_type);
    }
  }, [formData.crop_type]);

  const fetchMandiPrice = async (cropType: string) => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/mandi/${cropType}`);
      if (res.ok) {
        const data = await res.json();
        setMandiPrice(data);
      }
    } catch (err) {
      console.error('Failed to fetch mandi price:', err);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (err) {
      alert('Camera access denied');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], 'crop-image.jpg', { type: 'image/jpeg' });
      setImageFile(file);
      setImagePreview(canvas.toDataURL());
      stopCamera();
    }, 'image/jpeg');
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      setCameraActive(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const validateStep = () => {
    const newErrors: Record<string, string> = {};
    
    if (step === 1) {
      if (!imagePreview) newErrors.image = 'Crop image required';
      if (!formData.title) newErrors.title = 'Title required';
      if (!formData.crop_type) newErrors.crop_type = 'Crop type required';
    }
    
    if (step === 2) {
      if (!formData.quantity_kg || parseFloat(formData.quantity_kg) <= 0) newErrors.quantity_kg = 'Valid quantity required';
      if (!formData.price_per_kg || parseFloat(formData.price_per_kg) <= 0) newErrors.price_per_kg = 'Valid price required';
      
      if (formData.target_buyer === 'marketplace' && mandiPrice) {
        if (parseFloat(formData.price_per_kg) > mandiPrice.max) {
          newErrors.price_per_kg = `Cannot exceed mandi max ₹${mandiPrice.max}`;
        }
      }
    }
    
    if (step === 3) {
      if (formData.payment_method === 'upi' && !formData.upi_id) {
        newErrors.upi_id = 'UPI ID required';
      }
      if (formData.payment_method === 'bank') {
        if (!formData.bank_account) newErrors.bank_account = 'Account number required';
        if (!formData.ifsc_code) newErrors.ifsc_code = 'IFSC code required';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      setStep(step + 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;
    
    setLoading(true);
    try {
      // In production, upload image to cloud storage first
      const imageUrl = imagePreview; // Use cloud URL here
      
      const listingData = {
        farmer_id: user?.userId,
        title: formData.title,
        crop_type: formData.crop_type,
        quantity_kg: parseFloat(formData.quantity_kg),
        price_per_kg: parseFloat(formData.price_per_kg),
        quality_grade: formData.quality_grade,
        location: formData.location || (user as any)?.village || 'India',
        images: [imageUrl],
        target_buyer: formData.target_buyer,
        merchant_id: formData.merchant_id || null,
        upi_id: formData.payment_method === 'upi' ? formData.upi_id : null,
        bank_account: formData.payment_method === 'bank' ? formData.bank_account : null,
        ifsc_code: formData.payment_method === 'bank' ? formData.ifsc_code : null
      };

      const res = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/marketplace/listings`,
        {
          method: 'POST',
          body: JSON.stringify(listingData)
        }
      );

      if (res.ok) {
        onSuccess?.();
        onClose();
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to create listing');
      }
    } catch (err) {
      alert('Failed to create listing');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.95 }}
        className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto relative"
      >
        <div className="sticky top-0 bg-[#151b2b] border-b border-[#3c4a42] p-6 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-white">Sell Your Crop</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Steps */}
        <div className="flex justify-between px-6 py-4 bg-[#0d1322]">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                step >= s ? 'bg-[#10b981] text-black' : 'bg-[#3c4a42] text-zinc-500'
              }`}>
                {s}
              </div>
              {s < 3 && <div className={`flex-1 h-1 mx-2 ${step > s ? 'bg-[#10b981]' : 'bg-[#3c4a42]'}`} />}
            </div>
          ))}
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Image & Basic Info */}
            {step === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h3 className="text-xl font-bold text-white mb-4">Crop Details</h3>
                
                {/* Image Upload */}
                <div className="mb-6">
                  <label className="text-sm font-bold text-zinc-400 mb-2 block">Crop Image</label>
                  {!imagePreview ? (
                    <div className="space-y-3">
                      <Button
                        onClick={startCamera}
                        className="w-full h-32 border-2 border-dashed border-[#3c4a42] bg-[#0d1322] hover:border-[#4edea3] flex flex-col items-center justify-center gap-2"
                      >
                        <Camera className="w-8 h-8 text-[#4edea3]" />
                        <span className="text-white font-bold">Take Photo</span>
                      </Button>
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        variant="outline"
                        className="w-full border-[#3c4a42] text-white"
                      >
                        <Upload className="w-4 h-4 mr-2" />
                        Upload from Gallery
                      </Button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileSelect}
                      />
                    </div>
                  ) : (
                    <div className="relative">
                      <img src={imagePreview} alt="Crop" className="w-full h-64 object-cover rounded-xl" />
                      <button
                        onClick={() => { setImagePreview(null); setImageFile(null); }}
                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  {errors.image && <p className="text-red-400 text-sm mt-1">{errors.image}</p>}
                </div>

                {/* Camera View */}
                {cameraActive && (
                  <div className="fixed inset-0 z-50 bg-black flex flex-col">
                    <video ref={videoRef} autoPlay playsInline className="flex-1 object-cover" />
                    <div className="p-4 flex justify-center gap-4">
                      <Button onClick={capturePhoto} className="bg-[#10b981] text-black">
                        <Camera className="w-5 h-5 mr-2" />
                        Capture
                      </Button>
                      <Button onClick={stopCamera} variant="outline">Cancel</Button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Title</label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g., Premium Basmati Rice"
                      className="bg-[#0d1322] border-[#3c4a42] text-white"
                    />
                    {errors.title && <p className="text-red-400 text-sm mt-1">{errors.title}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Crop Type</label>
                    <select
                      value={formData.crop_type}
                      onChange={(e) => setFormData({...formData, crop_type: e.target.value})}
                      className="w-full bg-[#0d1322] border border-[#3c4a42] rounded-lg px-4 py-3 text-white"
                    >
                      <option value="">Select Crop</option>
                      <option value="Rice">Rice</option>
                      <option value="Wheat">Wheat</option>
                      <option value="Maize">Maize</option>
                      <option value="Cotton">Cotton</option>
                      <option value="Sugarcane">Sugarcane</option>
                      <option value="Vegetables">Vegetables</option>
                      <option value="Oilseeds">Oilseeds</option>
                    </select>
                    {errors.crop_type && <p className="text-red-400 text-sm mt-1">{errors.crop_type}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Quality Grade</label>
                    <div className="flex gap-2">
                      {['A', 'B', 'C'].map((grade) => (
                        <button
                          key={grade}
                          onClick={() => setFormData({...formData, quality_grade: grade})}
                          className={`flex-1 py-2 rounded-lg font-bold ${
                            formData.quality_grade === grade
                              ? 'bg-[#10b981] text-black'
                              : 'bg-[#0d1322] text-white border border-[#3c4a42]'
                          }`}
                        >
                          Grade {grade}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 2: Pricing & Target */}
            {step === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h3 className="text-xl font-bold text-white mb-4">Pricing & Quantity</h3>

                {mandiPrice && (
                  <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-xl p-4 mb-6">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-5 h-5 text-[#adc6ff]" />
                      <span className="font-bold text-[#adc6ff]">Current Mandi Price</span>
                    </div>
                    <div className="text-2xl font-bold text-white">₹{mandiPrice.avg} / quintal</div>
                    <div className="text-sm text-zinc-400">Range: ₹{mandiPrice.min} - ₹{mandiPrice.max}</div>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Quantity (kg)</label>
                    <Input
                      type="number"
                      value={formData.quantity_kg}
                      onChange={(e) => setFormData({...formData, quantity_kg: e.target.value})}
                      placeholder="Enter quantity in kg"
                      className="bg-[#0d1322] border-[#3c4a42] text-white"
                    />
                    {errors.quantity_kg && <p className="text-red-400 text-sm mt-1">{errors.quantity_kg}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Price per kg (₹)</label>
                    <Input
                      type="number"
                      value={formData.price_per_kg}
                      onChange={(e) => setFormData({...formData, price_per_kg: e.target.value})}
                      placeholder="Enter price per kg"
                      className="bg-[#0d1322] border-[#3c4a42] text-white"
                    />
                    {errors.price_per_kg && <p className="text-red-400 text-sm mt-1">{errors.price_per_kg}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-bold text-zinc-400 mb-2 block">Sell To</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => setFormData({...formData, target_buyer: 'marketplace'})}
                        className={`p-4 rounded-xl border-2 ${
                          formData.target_buyer === 'marketplace'
                            ? 'border-[#10b981] bg-[#10b981]/10'
                            : 'border-[#3c4a42] bg-[#0d1322]'
                        }`}
                      >
                        <Users className="w-6 h-6 text-[#4edea3] mb-2" />
                        <div className="font-bold text-white">Marketplace</div>
                        <div className="text-xs text-zinc-400">Direct to customers</div>
                      </button>
                      <button
                        onClick={() => setFormData({...formData, target_buyer: 'merchant'})}
                        className={`p-4 rounded-xl border-2 ${
                          formData.target_buyer === 'merchant'
                            ? 'border-[#10b981] bg-[#10b981]/10'
                            : 'border-[#3c4a42] bg-[#0d1322]'
                        }`}
                      >
                        <Building2 className="w-6 h-6 text-[#adc6ff] mb-2" />
                        <div className="font-bold text-white">Merchant</div>
                        <div className="text-xs text-zinc-400">Bulk sale</div>
                      </button>
                    </div>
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
                      <button
                        onClick={() => setFormData({...formData, payment_method: 'upi'})}
                        className={`p-4 rounded-xl border-2 ${
                          formData.payment_method === 'upi'
                            ? 'border-[#10b981] bg-[#10b981]/10'
                            : 'border-[#3c4a42] bg-[#0d1322]'
                        }`}
                      >
                        <Smartphone className="w-6 h-6 text-[#4edea3] mb-2" />
                        <div className="font-bold text-white">UPI</div>
                      </button>
                      <button
                        onClick={() => setFormData({...formData, payment_method: 'bank'})}
                        className={`p-4 rounded-xl border-2 ${
                          formData.payment_method === 'bank'
                            ? 'border-[#10b981] bg-[#10b981]/10'
                            : 'border-[#3c4a42] bg-[#0d1322]'
                        }`}
                      >
                        <CreditCard className="w-6 h-6 text-[#adc6ff] mb-2" />
                        <div className="font-bold text-white">Bank Account</div>
                      </button>
                    </div>
                  </div>

                  {formData.payment_method === 'upi' ? (
                    <div>
                      <label className="text-sm font-bold text-zinc-400 mb-2 block">UPI ID</label>
                      <Input
                        value={formData.upi_id}
                        onChange={(e) => setFormData({...formData, upi_id: e.target.value})}
                        placeholder="yourname@upi"
                        className="bg-[#0d1322] border-[#3c4a42] text-white"
                      />
                      {errors.upi_id && <p className="text-red-400 text-sm mt-1">{errors.upi_id}</p>}
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="text-sm font-bold text-zinc-400 mb-2 block">Account Number</label>
                        <Input
                          value={formData.bank_account}
                          onChange={(e) => setFormData({...formData, bank_account: e.target.value})}
                          placeholder="Enter account number"
                          className="bg-[#0d1322] border-[#3c4a42] text-white"
                        />
                        {errors.bank_account && <p className="text-red-400 text-sm mt-1">{errors.bank_account}</p>}
                      </div>
                      <div>
                        <label className="text-sm font-bold text-zinc-400 mb-2 block">IFSC Code</label>
                        <Input
                          value={formData.ifsc_code}
                          onChange={(e) => setFormData({...formData, ifsc_code: e.target.value})}
                          placeholder="Enter IFSC code"
                          className="bg-[#0d1322] border-[#3c4a42] text-white"
                        />
                        {errors.ifsc_code && <p className="text-red-400 text-sm mt-1">{errors.ifsc_code}</p>}
                      </div>
                    </>
                  )}

                  <div className="bg-[#10b981]/10 border border-[#10b981]/30 rounded-xl p-4 mt-6">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-5 h-5 text-[#4edea3]" />
                      <span className="font-bold text-[#4edea3]">Summary</span>
                    </div>
                    <div className="space-y-1 text-sm text-white">
                      <div className="flex justify-between">
                        <span>Quantity:</span>
                        <span className="font-bold">{formData.quantity_kg} kg</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Price per kg:</span>
                        <span className="font-bold">₹{formData.price_per_kg}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold text-[#4edea3] pt-2 border-t border-[#10b981]/30">
                        <span>Total Value:</span>
                        <span>₹{(parseFloat(formData.quantity_kg) * parseFloat(formData.price_per_kg)).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="sticky bottom-0 bg-[#151b2b] border-t border-[#3c4a42] p-6 flex gap-4">
          {step > 1 && (
            <Button
              onClick={() => setStep(step - 1)}
              variant="outline"
              className="flex-1 border-[#3c4a42] text-white"
            >
              Back
            </Button>
          )}
          {step < 3 ? (
            <Button
              onClick={handleNext}
              className="flex-1 bg-[#10b981] text-black hover:bg-[#4edea3]"
            >
              Next
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 bg-[#10b981] text-black hover:bg-[#4edea3]"
            >
              {loading ? 'Creating...' : 'List Crop'}
            </Button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
