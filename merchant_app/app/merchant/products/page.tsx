"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, Loader2, X, Package, AlertTriangle } from "lucide-react";
import { authFetch, apiFetch } from "@/lib/api";
import AddProduct from "@/components/AddProduct";

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
const CATEGORIES = ["Seeds", "Fertilizers", "Equipment", "Pesticides", "Crops"];

const EMPTY_FORM = { title: "", category: "Seeds", price: "", unit: "Unit", stock: "", location: "", description: "", image: "" };

interface Product {
  id: string; title: string; category: string; price: number;
  unit: string; stock: number; location: string; description: string; image: string;
}

export default function MerchantProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState<"add" | "edit" | null>(null);
  const [editing, setEditing]   = useState<Product | null>(null);
  const [form, setForm]         = useState({ ...EMPTY_FORM });
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Product[]>(`${BASE}/api/marketplace/merchant/products`);
      setProducts(data);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openAdd = () => { setShowAddModal(true); };
  const openAddOld = () => { setForm({ ...EMPTY_FORM }); setEditing(null); setModal("add"); };
  const openEdit = (p: Product) => {
    setForm({ title: p.title, category: p.category, price: String(p.price), unit: p.unit, stock: String(p.stock), location: p.location, description: p.description, image: p.image });
    setEditing(p);
    setModal("edit");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, price: parseFloat(form.price), stock: parseInt(form.stock) };
      if (modal === "add") {
        const res = await authFetch(`${BASE}/api/marketplace/merchant/products`, { method: "POST", body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).error);
        const created = await res.json();
        setProducts(prev => [created, ...prev]);
      } else if (editing) {
        const res = await authFetch(`${BASE}/api/marketplace/merchant/products/${editing.id}`, { method: "PUT", body: JSON.stringify(body) });
        if (!res.ok) throw new Error((await res.json()).error);
        const updated = await res.json();
        setProducts(prev => prev.map(p => p.id === updated.id ? updated : p));
      }
      setModal(null);
    } catch (e: any) { setError(e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product?")) return;
    try {
      await apiFetch(`${BASE}/api/marketplace/merchant/products/${id}`, { method: "DELETE" });
      setProducts(prev => prev.filter(p => p.id !== id));
    } catch (e: any) { setError(e.message); }
  };

  const f = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [k]: e.target.value }));

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Products</h1>
          <p className="text-zinc-400 text-sm mt-1">{products.length} listings in your inventory</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-[#0566d9] hover:bg-[#0566d9]/80 text-white font-bold px-5 py-2.5 rounded-xl transition-all">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Add Product Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddProduct 
            onClose={() => setShowAddModal(false)} 
            onSuccess={() => { setShowAddModal(false); load(); }}
          />
        )}
      </AnimatePresence>

      <div className="hidden">
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
          <button onClick={() => setError("")} className="ml-auto"><X className="w-4 h-4" /></button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-[#0566d9] animate-spin" /></div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-[#0a1020] border border-dashed border-[#1e2a3a] rounded-2xl">
          <Package className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <p className="text-zinc-400 font-medium">No products yet</p>
          <button onClick={openAdd} className="mt-4 text-[#4edea3] text-sm hover:underline">Add your first product</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl overflow-hidden hover:border-[#0566d9]/40 transition-all group"
            >
              <div className="relative h-36 overflow-hidden">
                <img src={p.image || "https://images.unsplash.com/photo-1595292149461-a02b1ebcdaa7?auto=format&fit=crop&q=80&w=400"}
                  alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-2 left-2 bg-[#060d1a]/80 backdrop-blur-sm px-2 py-0.5 rounded-lg text-[10px] font-bold text-[#4edea3] uppercase">
                  {p.category}
                </div>
                <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-lg text-[10px] font-bold ${p.stock === 0 ? "bg-red-500/80 text-white" : p.stock <= 10 ? "bg-yellow-500/80 text-black" : "bg-emerald-500/80 text-black"}`}>
                  {p.stock === 0 ? "Out of Stock" : `${p.stock} left`}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-white text-sm truncate">{p.title}</h3>
                <p className="text-zinc-500 text-xs mt-0.5 truncate">{p.location}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[#4edea3] font-black text-lg">₹{p.price.toLocaleString("en-IN")}<span className="text-zinc-500 text-xs font-normal">/{p.unit}</span></span>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(p)} className="p-2 rounded-lg bg-[#0566d9]/10 hover:bg-[#0566d9]/20 text-[#4edea3] transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          >
            <motion.div initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }}
              className="bg-[#0a1020] border border-[#1e2a3a] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#1e2a3a]">
                <h2 className="font-bold text-white">{modal === "add" ? "Add Product" : "Edit Product"}</h2>
                <button onClick={() => setModal(null)} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Title *</label>
                    <input value={form.title} onChange={f("title")} required placeholder="Product name"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]" />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Category *</label>
                    <select value={form.category} onChange={f("category")}
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]">
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Unit</label>
                    <input value={form.unit} onChange={f("unit")} placeholder="e.g. Bag, Unit, kg"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]" />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Price (₹) *</label>
                    <input type="number" value={form.price} onChange={f("price")} required min="0" placeholder="0"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]" />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Stock *</label>
                    <input type="number" value={form.stock} onChange={f("stock")} required min="0" placeholder="0"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Location</label>
                    <input value={form.location} onChange={f("location")} placeholder="City, State"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9]" />
                  </div>
                  <div className="col-span-2">
                    <label className="text-xs text-zinc-400 uppercase font-bold mb-1 block">Description</label>
                    <textarea value={form.description} onChange={f("description")} rows={2} placeholder="Short product description"
                      className="w-full bg-[#060d1a] border border-[#1e2a3a] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#0566d9] resize-none" />
                  </div>
                </div>
                {error && <p className="text-red-400 text-xs">{error}</p>}
                <button type="submit" disabled={saving}
                  className="w-full bg-[#0566d9] hover:bg-[#0566d9]/80 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : modal === "add" ? "Add Product" : "Save Changes"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
