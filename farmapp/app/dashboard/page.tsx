"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";

import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Droplets,
  ThermometerSun,
  Leaf,
  AlertTriangle,
  MessageCircle,
  Bug,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Factory,
  Crosshair,
  X,
  Send,
  UploadCloud,
  CloudRain,
  Cloud,
  Search,
  Map,
  LogOut,
  Plus,
  BookOpen,
  Languages,
  ArrowRight,
  Waves,
  Zap,
  Cpu,
  Activity,
  ShoppingBag,
  Landmark,
  Loader2,
  Trash2,
  Pipette,
  FlaskConical,
  Package,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import dynamic from "next/dynamic";
import { authFetch } from "@/lib/api";
import MarketplacePage from "@/app/marketplace/page";
import OrdersPage from "@/app/orders/page";
import SchemesPage from "@/app/schemes/page";
import WeatherDashboard from "@/components/WeatherDashboard";
import AiAdvisor from "@/components/AiAdvisor";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

const FarmMap = dynamic(() => import("@/components/MapComponent"), {
  ssr: false,
});
const EarthGlobe = dynamic(() => import("@/components/EarthGlobe"), {
  ssr: false,
});



export default function Dashboard() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, logout: authLogout } = useAuth();
  const [profile, setProfile] = useState<{ name: string; farms: any[] }>({
    name: "Loading...",
    farms: [],
  });
  const [weather, setWeather] = useState<{
    temp: number | string;
    humidity: number | string;
    condition: string;
    icon: string;
  }>({ temp: "--", humidity: "--", condition: "Loading", icon: "clear-day" });

  const { language, setLanguage, t } = useLanguage();

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState("Overview");

  // Interactive States
  const [taskCompleted, setTaskCompleted] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]); // New aggregated tasks state
  const [soilModalOpen, setSoilModalOpen] = useState(false);

  // Crops State
  const [crops, setCrops] = useState([
    {
      id: 1,
      name: "Wheat (HD-2967)",
      planted: "45 Days Ago",
      area: "2",
      status: "Tillering",
      score: 92,
    },
  ]);
  const [addCropModal, setAddCropModal] = useState(false);
  const [newCropName, setNewCropName] = useState("");
  const [newCropArea, setNewCropArea] = useState("");
  const [newCropLocation, setNewCropLocation] = useState("");
  const [newCropCoords, setNewCropCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [cropSearchQuery, setCropSearchQuery] = useState("");
  const [showAllCrops, setShowAllCrops] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Geocoding helper
  const searchLocation = async (query: string) => {
    if (!query) return;
    setIsSearchingLocation(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (data && data.length > 0) {
        setNewCropCoords({
          lat: parseFloat(data[0].lat),
          lon: parseFloat(data[0].lon)
        });
        alert(`Location found: ${data[0].display_name}`);
      } else {
        alert("Location not found. Please try a different name.");
      }
    } catch (error) {
      console.error("Geocoding failed:", error);
      alert("Error searching for location.");
    } finally {
      setIsSearchingLocation(false);
    }
  };

  // Scanner and Mandi
  const [scannerActive, setScannerActive] = useState(false);
  const [scannerResult, setScannerResult] = useState<{
    image: string;
    disease: string;
    confidence: string;
    remedy: string;
  } | null>(null);
  const [mandiSearch, setMandiSearch] = useState("");
  const [mandiData, setMandiData] = useState({
    price: "2,340",
    trend: "+ 4.2%",
    name: "Wheat",
    status: "up",
  });

  const [mapEntryStage, setMapEntryStage] = useState(2); // Starts at 2 normally

  // Seasonal Survey State
  const [seasonalSurvey, setSeasonalSurvey] = useState(false);
  const [surveyAnimStep, setSurveyAnimStep] = useState(0);
  const [selectedSeasonCrop, setSelectedSeasonCrop] = useState("");

  // Map Pin State
  const [selectedPin, setSelectedPin] = useState<{
    lat: number;
    lon: number;
  } | null>(null);
  const [pinData, setPinData] = useState<{ weather?: any; soil?: any } | null>(
    null,
  );

  // ── NEW: Field Intelligence States ──
  const [telemetry, setTelemetry] = useState<any>(null);
  const [satellite, setSatellite] = useState<any>(null);
  const [advisory, setAdvisory] = useState<any>(null);

  // ── REFACTORED: Stable Callbacks ──
  const fetchMapData = useCallback(async (lat: number, lon: number) => {
    setPinData(null);
    try {
      const key = process.env.NEXT_PUBLIC_VISUAL_CROSSING_API_KEY;
      let wxData = null;

      if (key && key !== "YOUR_KEY_HERE") {
        const wx = await fetch(
          `https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${lat},${lon}?unitGroup=metric&key=${key}&contentType=json`,
        );
        wxData = wx.ok ? await wx.json() : null;
      }

      if (wxData) {
        setWeather({
          temp: Math.round(wxData.currentConditions.temp),
          humidity: Math.round(wxData.currentConditions.humidity),
          condition: wxData.currentConditions.conditions,
          icon: wxData.currentConditions.icon,
        });

        // Generate Dynamic Weather Tasks aligned with farming activities
        const condition = wxData.currentConditions.conditions.toLowerCase();
        const temp = Math.round(wxData.currentConditions.temp);

        const dynamicTask = condition.includes("rain")
          ? {
              id: "wx-alert",
              crop: "Weather System",
              task: "Pause Irrigation - Rain Expected",
              dueDate: new Date().toISOString(),
              category: "Water",
              status: "Pending",
              priority: "High",
            }
          : temp > 35
            ? {
                id: "wx-alert",
                crop: "Weather System",
                task: "Heat Stress Alert - Increased Watering Needed",
                dueDate: new Date().toISOString(),
                category: "Water",
                status: "Pending",
                priority: "High",
              }
            : null;

        if (dynamicTask) {
          setTasks((prev) => {
            const others = prev.filter((t) => t.id !== "wx-alert");
            return [dynamicTask, ...others];
          });
        }
      } else {
        setWeather({
          temp: 28,
          humidity: 65,
          condition: "Clear",
          icon: "sunny",
        });
        wxData = { currentConditions: { temp: 28 } };
      }

      const sl = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/ml/predict?lat=${lat}&lon=${lon}`,
      );
      const slData = sl.ok ? await sl.json() : null;

      setPinData({ weather: wxData, soil: slData || { nitrogen: 45, suitability: "Unknown", confidence: 0 } });
    } catch (e) {
      console.error("Weather/Map sync failed:", e);
      setWeather((prev) =>
        prev.temp === "--"
          ? { temp: 28, humidity: 62, condition: "Clear", icon: "clear-day" }
          : prev,
      );
    }
  }, []);

  const fetchFieldData = useCallback(async () => {
    if (!user) {
      console.warn("[Dashboard] User not loaded yet in fetchFieldData");
      return;
    }
    
    try {
      const farmId = "farm-123";
      const baseUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/field`;
      console.log("[Dashboard] fetchFieldData starting for userId:", user.userId, "baseUrl:", baseUrl);

      const tRes = await authFetch(`${baseUrl}/${farmId}/telemetry`);
      if (tRes.ok) {
        const data = await tRes.json();
        setTelemetry(data);
      }

      if (!satellite) {
        const sRes = await authFetch(`${baseUrl}/${farmId}/satellite`);
        if (sRes.ok) setSatellite(await sRes.json());
      }

      const aRes = await authFetch(`${baseUrl}/${farmId}/advisory`);
      if (aRes.ok) setAdvisory(await aRes.json());

      // Fetch Multi-Crop Tasks from backend using userId from database
      const tasksRes = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/tasks/${user.userId}`,
      );
      if (tasksRes.ok) {
        const backendTasks = await tasksRes.json();
        setTasks((prev) => {
          const wxTasks = prev.filter((t) => t.id.startsWith("wx-"));
          return [...wxTasks, ...backendTasks];
        });
      }
    } catch (e) {
      console.error("Field Insight sync failed:", e);
    }
  }, [satellite, user]);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !user) {
      console.log('[Dashboard] Not authenticated, redirecting to login...');
      router.push("/login");
      return;
    }
  }, [isAuthenticated, isLoading, user, router]);
  useEffect(() => {
    if (isLoading || !user) return;
    fetchFieldData();
    const interval = setInterval(fetchFieldData, 5000);
    return () => clearInterval(interval);
  }, [fetchFieldData, isLoading, user]);

  const fetchAllFarmsWeather = useCallback(async () => {
    if (!profile.farms || profile.farms.length === 0) return;
    
    const key = process.env.NEXT_PUBLIC_VISUAL_CROSSING_API_KEY;
    if (!key || key === "YOUR_KEY_HERE") return;

    for (const farm of profile.farms) {
      if (!farm.location || !farm.location.lat) continue;
      
      try {
        const res = await fetch(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${farm.location.lat},${farm.location.lon}?unitGroup=metric&key=${key}&contentType=json`);
        if (res.ok) {
          const wxData = await res.json();
          const condition = wxData.currentConditions.conditions.toLowerCase();
          const temp = Math.round(wxData.currentConditions.temp);

          let dynamicTask = null;
          if (condition.includes("rain")) {
            dynamicTask = {
              id: `wx-alert-${farm.id}`,
              crop: farm.primaryCrop,
              task: `Rain Alert for ${farm.primaryCrop}: Pause Irrigation`,
              dueDate: new Date().toISOString(),
              category: "Water",
              status: "Pending",
              priority: "High",
            };
          } else if (temp > 35) {
            dynamicTask = {
              id: `wx-alert-${farm.id}`,
              crop: farm.primaryCrop,
              task: `Heat Alert for ${farm.primaryCrop}: Increase Watering`,
              dueDate: new Date().toISOString(),
              category: "Water",
              status: "Pending",
              priority: "High",
            };
          }

          if (dynamicTask) {
            setTasks((prev) => {
              const others = prev.filter((t) => t.id !== dynamicTask.id);
              return [dynamicTask, ...others];
            });
          }
        }
      } catch (e) {
        console.error(`Weather fetch failed for farm ${farm.id}:`, e);
      }
    }
  }, [profile.farms]);

  useEffect(() => {
    fetchAllFarmsWeather();
  }, [fetchAllFarmsWeather]);

  const loadProfile = useCallback(async () => {
    if (isLoading || !isAuthenticated || !user) return;
    
    console.log('[Dashboard] loadProfile starting for user:', user.userId);

    try {
      // Fetch farms from database using userId
      const res = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farms/${user.userId}`,
      );
      
      if (!res.ok) {
        if (res.status === 404) {
          console.log("[Dashboard] No farms found (404), staying on dashboard...");
          setProfile({ name: user.name, farms: [] });
          return;
        }
        console.error("[Dashboard] Failed to fetch farms:", res.status);
        return;
      }

      const farms = await res.json();
      const farmsArray = Array.isArray(farms) ? farms : [];

      // Use name from authenticated user (from database)
      setProfile({ name: user.name, farms: farmsArray });
    } catch (e) {
      console.error("[Dashboard] Profile load failed:", e);
      // On error, set empty farms array instead of redirecting
      setProfile({ name: user.name, farms: [] });
    }
  }, [isLoading, isAuthenticated, user, router]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    let watchId: number;
    if (typeof window !== "undefined" && navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setSelectedPin((prev) => {
            if (
              !prev ||
              Math.abs(prev.lat - latitude) > 0.0001 ||
              Math.abs(prev.lon - longitude) > 0.0001
            ) {
              fetchMapData(latitude, longitude);
              return { lat: latitude, lon: longitude };
            }
            return prev;
          });
        },
        (err) => console.warn("Live tracking skipped:", err.message),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 },
      );
    }

    if (!localStorage.getItem("seasonal_survey_done")) {
      setTimeout(() => setSeasonalSurvey(true), 3000);
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [fetchMapData]);

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/tasks/${taskId}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
      }
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  };

  const getSeasonFromMonth = (month: number) => {
    if (month >= 10 || month <= 3) return 'Rabi';      // Oct-Mar (Winter)
    if (month >= 4 && month <= 6) return 'Zaid';       // Apr-Jun (Summer)
    return 'Kharif';                                    // Jul-Sep (Monsoon)
  };

  const allCropsData = [
    // Rabi Crops (Winter: Oct-Mar)
    { name: 'Wheat', season: 'Rabi', icon: '🌾' },
    { name: 'Barley', season: 'Rabi', icon: '🌾' },
    { name: 'Mustard', season: 'Rabi', icon: '🌻' },
    { name: 'Gram (Chana)', season: 'Rabi', icon: '🫘' },
    { name: 'Peas', season: 'Rabi', icon: '🫛' },
    { name: 'Lentil (Masoor)', season: 'Rabi', icon: '🫘' },
    { name: 'Chickpea', season: 'Rabi', icon: '🫘' },
    { name: 'Oats', season: 'Rabi', icon: '🌾' },
    { name: 'Potato', season: 'Rabi', icon: '🥔' },
    { name: 'Onion', season: 'Rabi', icon: '🧅' },
    
    // Kharif Crops (Monsoon: Jul-Sep)
    { name: 'Rice', season: 'Kharif', icon: '🌾' },
    { name: 'Maize', season: 'Kharif', icon: '🌽' },
    { name: 'Cotton', season: 'Kharif', icon: '🌸' },
    { name: 'Sugarcane', season: 'Kharif', icon: '🎋' },
    { name: 'Soybean', season: 'Kharif', icon: '🫘' },
    { name: 'Groundnut', season: 'Kharif', icon: '🥜' },
    { name: 'Bajra (Pearl Millet)', season: 'Kharif', icon: '🌾' },
    { name: 'Jowar (Sorghum)', season: 'Kharif', icon: '🌾' },
    { name: 'Arhar (Pigeon Pea)', season: 'Kharif', icon: '🫘' },
    { name: 'Moong (Green Gram)', season: 'Kharif', icon: '🫛' },
    
    // Zaid Crops (Summer: Apr-Jun)
    { name: 'Watermelon', season: 'Zaid', icon: '🍉' },
    { name: 'Muskmelon', season: 'Zaid', icon: '🍈' },
    { name: 'Cucumber', season: 'Zaid', icon: '🥒' },
    { name: 'Bitter Gourd', season: 'Zaid', icon: '🥒' },
    { name: 'Pumpkin', season: 'Zaid', icon: '🎃' },
    { name: 'Bottle Gourd', season: 'Zaid', icon: '🥒' },
    { name: 'Summer Moong', season: 'Zaid', icon: '🫛' },
    { name: 'Fodder Crops', season: 'Zaid', icon: '🌿' },
  ];

  const getFilteredCrops = () => {
    const season = getSeasonFromMonth(selectedMonth);
    let filtered = allCropsData.filter(crop => crop.season === season);
    
    if (cropSearchQuery.trim()) {
      filtered = filtered.filter(crop => 
        crop.name.toLowerCase().includes(cropSearchQuery.toLowerCase())
      );
    }
    
    return filtered;
  };

  const getDisplayedCrops = () => {
    const filtered = getFilteredCrops();
    return showAllCrops ? filtered : filtered.slice(0, 5);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const getCurrentSeason = () => {
    const month = new Date().getMonth() + 1;
    if (month >= 10 || month <= 3) return 'Rabi';
    return 'Kharif';
  };

  const cropSeasons: Record<string, string> = {
    'Wheat': 'Rabi',
    'Barley': 'Rabi',
    'Mustard': 'Rabi',
    'Gram (Chana)': 'Rabi',
    'Rice': 'Kharif',
    'Maize': 'Kharif',
    'Cotton': 'Kharif',
    'Sugarcane': 'Kharif',
  };

  const getSeasonalCrops = () => {
    const season = getCurrentSeason();
    return Object.keys(cropSeasons).filter(crop => cropSeasons[crop] === season);
  };

  const handleAddCrop = async () => {
    if (!newCropName || !newCropArea || !user) return;

    try {
      const res = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farms`,
        {
          method: "POST",
          body: JSON.stringify({
            farmerId: user.userId,
            primaryCrop: newCropName,
            landSize: newCropArea,
            landUnit: "Bigha",
            soilType: "Loamy",
            location: newCropCoords,
            address: newCropLocation,
          }),
        },
      );

      if (res.ok) {
        loadProfile();
        fetchFieldData();
        setAddCropModal(false);
        setNewCropName("");
        setNewCropArea("");
        setNewCropLocation("");
        setNewCropCoords(null);
        setSelectedMonth(new Date().getMonth() + 1);
        setCropSearchQuery("");
        setShowAllCrops(false);
      }
    } catch (err) {
      console.error("Auto scheduling failed:", err);
    }
  };

  const handleMapClick = (lat: number, lon: number) => {
    setSelectedPin({ lat, lon });
    fetchMapData(lat, lon);
  };

  const handleRemoveCrop = (id: number) => {
    setCrops((prev) => prev.filter((c) => c.id !== id));
  };

  const handleLogout = async () => {
    await authLogout();
    router.push("/login");
  };

  const primaryFarm = profile.farms[0] || {};

  const handleSetDefaultLocation = async () => {
    if (!primaryFarm.id || !selectedPin) return;
    try {
      const res = await authFetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farms/${primaryFarm.id}/location`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ location: selectedPin }),
        },
      );
      if (res.ok) {
        const updated = await res.json();
        setProfile((prev) => {
          const copy = [...prev.farms];
          copy[0] = updated;
          return { ...prev, farms: copy };
        });
        alert("Location securely saved as Default Base!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const isLocationDifferent = () => {
    if (!primaryFarm.location || !selectedPin) return true;
    return (
      primaryFarm.location.lat !== selectedPin.lat ||
      primaryFarm.location.lon !== selectedPin.lon
    );
  };

  const DISEASE_REMEDIES: Record<string, string> = {
    "Scab": "Apply fungicide (Captan or Mancozeb) at bud break. Remove infected leaves and debris.",
    "Black rot": "Prune infected canes. Apply copper-based fungicide. Ensure good air circulation.",
    "Cedar rust": "Apply myclobutanil fungicide. Remove nearby cedar trees if possible.",
    "Powdery mildew": "Apply sulfur-based fungicide. Improve air circulation and avoid overhead watering.",
    "Gray leaf spot": "Apply strobilurin fungicide. Rotate crops and use resistant varieties.",
    "Common rust": "Apply fungicide at first sign. Use rust-resistant hybrid seeds next season.",
    "Northern Leaf Blight": "Apply fungicide (azoxystrobin). Rotate crops and till infected residue.",
    "Esca (Black Measles)": "No cure available. Remove infected vines. Protect pruning wounds.",
    "Leaf blight": "Apply copper fungicide. Remove infected leaves. Avoid overhead irrigation.",
    "Haunglongbing (Citrus greening)": "No cure. Remove infected trees immediately to prevent spread.",
    "Bacterial spot": "Apply copper bactericide. Avoid working with wet plants. Use resistant varieties.",
    "Early blight": "Apply chlorothalonil fungicide. Ensure proper plant spacing and crop rotation.",
    "Late blight": "Apply copper-based fungicide immediately. Destroy infected foliage to prevent spread.",
    "Leaf Mold": "Improve ventilation. Apply fungicide (chlorothalonil). Reduce humidity.",
    "Septoria leaf spot": "Remove infected leaves. Apply mancozeb fungicide. Avoid overhead watering.",
    "Spider mites": "Apply miticide or neem oil. Increase humidity. Remove heavily infested leaves.",
    "Target Spot": "Apply fungicide (azoxystrobin). Improve air circulation. Rotate crops.",
    "Yellow Leaf Curl Virus": "Control whitefly vectors with insecticide. Remove infected plants immediately.",
    "Mosaic virus": "No cure. Remove infected plants. Control aphid vectors. Use virus-free seeds.",
    "Leaf scorch": "Apply fungicide. Remove infected leaves. Avoid overhead irrigation.",
    "Healthy": "No diseases detected. Maintain current watering and nutrient schedule.",
  };

  const getRemedy = (diagnosis: string): string => {
    for (const [key, remedy] of Object.entries(DISEASE_REMEDIES)) {
      if (diagnosis.toLowerCase().includes(key.toLowerCase())) return remedy;
    }
    return "Consult your local Krishi Kendra for a detailed treatment plan.";
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const fileObj = URL.createObjectURL(file);
    setScannerActive(true);
    setScannerResult(null);

    try {
      // Convert image to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          // Strip the data:image/...;base64, prefix
          resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      // Call real ML endpoint via backend
      const res = await authFetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/ai/invoke/vision`, {
        method: 'POST',
        body: JSON.stringify({ image_base64: base64 })
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || 'ML engine unavailable');
      }

      const diagnosis: string = data.diagnosis || 'Unknown';
      const confidence: string = String(data.confidence ?? 0);

      setScannerResult({
        image: fileObj,
        disease: diagnosis,
        confidence: confidence,
        remedy: getRemedy(diagnosis),
      });
    } catch (err: any) {
      console.error('[Scanner] ML prediction failed:', err.message);
      setScannerResult({
        image: fileObj,
        disease: 'Analysis Failed',
        confidence: '0',
        remedy: `Could not connect to ML engine: ${err.message}. Please try again or check your connection.`,
      });
    } finally {
      setScannerActive(false);
    }
  };

  const handleMandiSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mandiSearch) return;
    const isUp = Math.random() > 0.5;
    const basePrice = Math.floor(Math.random() * 5000) + 1000;
    setMandiData({
      name: mandiSearch.charAt(0).toUpperCase() + mandiSearch.slice(1),
      price: basePrice.toLocaleString("en-IN"),
      trend: `${isUp ? "+" : "-"} ${(Math.random() * 8).toFixed(1)}%`,
      status: isUp ? "up" : "down",
    });
    setMandiSearch("");
  };

  const getWeatherIcon = (icon: string) => {
    if (icon?.includes("rain"))
      return <CloudRain className="text-[#adc6ff] w-5 h-5" />;
    if (icon?.includes("cloud"))
      return <Cloud className="text-[#e2e8f0] w-5 h-5" />;
    return <ThermometerSun className="text-[#ffb95f] w-5 h-5" />;
  };

  const tabs = [
    {
      id: "Overview",
      label: "overview",
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      id: "Weather",
      label: "weather",
      icon: <CloudRain className="w-4 h-4" />,
    },
    {
      id: "Marketplace",
      label: "marketplace",
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      id: "Gov Schemes",
      label: "schemes",
      icon: <Landmark className="w-4 h-4" />,
    },
    {
      id: "Crop Directory",
      label: "dict",
      icon: <BookOpen className="w-4 h-4" />,
    },
    { id: "Map Viewer", label: "map", icon: <Map className="w-4 h-4" /> },
    { id: "AI Scanner", label: "scan", icon: <Bug className="w-4 h-4" /> },
    { id: "Crop Engine", label: "engine", icon: <Leaf className="w-4 h-4" /> },
    { id: "Tasks", label: "tasks", icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: "My Orders", label: "orders", icon: <Package className="w-4 h-4" /> },
  ];

  const cropDirectoryData = [
    {
      name: "Wheat (HD-3086)",
      price: "2400-2600 / Q",
      water: "Medium (400-600mm)",
      terrain: "Loamy, Clay",
      desc: "A major high-yielding cereal grain, highly resistant to yellow rust.",
      yield: "18-20 Q/Bigha",
    },
    {
      name: "Sugarcane (Co-0238)",
      price: "300-350 / Q",
      water: "High (1500-2500mm)",
      terrain: "Loamy",
      desc: "A tropical grass grown for its high sugar content and durability.",
      yield: "300-400 Q/Bigha",
    },
    {
      name: "Mustard (Pusa Double Zero)",
      price: "5500-6000 / Q",
      water: "Low (200-400mm)",
      terrain: "Sandy, Loamy",
      desc: "A vital oilseed crop, extremely drought resilient and fast-growing.",
      yield: "6-8 Q/Bigha",
    },
    {
      name: "Rice / Paddy (PR-126)",
      price: "2800-3000 / Q",
      water: "Very High (1000+mm)",
      terrain: "Clay",
      desc: "Primary staple food, requiring flooded fields but yielding quick harvests.",
      yield: "20-25 Q/Bigha",
    },
    {
      name: "Maize / Corn",
      price: "1800-2000 / Q",
      water: "Medium (500-800mm)",
      terrain: "Sandy, Loamy",
      desc: "Versatile grain crop used globally for food, fodder, and industrial uses.",
      yield: "12-15 Q/Bigha",
    },
    {
      name: "Barley",
      price: "2000-2100 / Q",
      water: "Low (200-300mm)",
      terrain: "Sandy",
      desc: "Hardy cereal grain, tolerates poor soil salinity and dry conditions easily.",
      yield: "10-12 Q/Bigha",
    },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0d1322] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#10b981] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1322] text-[#dde2f8] font-sans pb-24 relative overflow-hidden">
      {/* 1. TOP URGENT ALERT LAYER */}
      <AnimatePresence>
        {!taskCompleted && (
          <motion.div
            exit={{ opacity: 0, height: 0 }}
            className="w-full bg-[#93000a]/20 border-b border-[#ffb4ab]/20 backdrop-blur-md relative z-20"
          >
            <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-3">
              <AlertTriangle className="text-[#ffb4ab] w-5 h-5 animate-pulse shrink-0" />
              <p className="text-sm font-medium text-[#ffb4ab]">
                <span className="font-bold">{t("weatherAlert")}</span>{" "}
                {t("alertMsg")}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER NAV */}
      <header className="max-w-7xl mx-auto px-6 py-8 pb-4 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 relative z-20">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1">
            {profile.name}
            {t("farmCentral")}
          </h1>
          <p className="text-[#bbcabf] text-sm flex flex-wrap gap-2 items-center mt-1">
            <Map className="w-4 h-4 text-[#4edea3]" />
            {primaryFarm?.location
              ? `${t("base")}: Lat ${primaryFarm.location.lat?.toFixed(2)}, Lon ${primaryFarm.location.lon?.toFixed(2)}`
              : selectedPin
                ? `📍 Detected: ${selectedPin.lat?.toFixed(2)}, ${selectedPin.lon?.toFixed(2)}`
                : "Location Unknown"}
            <span className="md:inline hidden mx-2">•</span>{" "}
            {primaryFarm?.landSize || "-"} {primaryFarm?.landUnit || "Bigha"}
            <span className="md:inline hidden mx-2">•</span>{" "}
            {primaryFarm?.soilType || "Unknown"} Soil
          </p>
        </div>
        <div className="flex gap-4 items-center">
          <Button
            onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            variant="outline"
            className="bg-[#151b2b] text-white border-[#3c4a42] hover:bg-[#242a3a] font-bold"
          >
            <Languages className="w-4 h-4 mr-2" /> {language === "en" ? "हिन्दी" : "Eng"}
          </Button>
          <div className="hidden md:flex bg-[#151b2b] px-4 py-2 rounded-xl border border-[#3c4a42] items-center gap-2 transition-all hover:bg-[#242a3a]">
            {getWeatherIcon(weather.icon)}
            <span className="font-medium">{weather.temp}°C</span>
          </div>
          <div className="hidden md:flex bg-[#151b2b] px-4 py-2 rounded-xl border border-[#3c4a42] items-center gap-2 transition-all hover:bg-[#242a3a]">
            <Droplets className="text-[#adc6ff] w-5 h-5" />
            <span className="font-medium text-[#adc6ff]">
              {weather.humidity}%{" "}
            </span>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="text-[#ffb4ab] border border-[#ffb4ab]/30 hover:bg-[#93000a]/20 font-bold flex gap-2"
          >
            <LogOut className="w-4 h-4" /> {t("logout")}
          </Button>
        </div>
      </header>

      {/* TOP TABS NAVIGATION */}
      <nav className="max-w-7xl mx-auto px-6 mb-8 relative z-20">
        <div className="flex space-x-1 bg-[#151b2b] p-1.5 rounded-xl border border-[#3c4a42]/60 overflow-x-auto scroller-hide">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === "Map Viewer") {
                  setMapEntryStage(0);
                  setTimeout(() => setMapEntryStage(1), 2500);
                  setTimeout(() => setMapEntryStage(2), 5000);
                }
              }}
              variant="ghost"
              className={`whitespace-nowrap rounded-lg px-6 flex items-center gap-2 font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-[#4edea3]/20 to-[#10b981]/10 text-[#4edea3] ring-1 ring-[#10b981]/50"
                  : "text-[#bbcabf] hover:text-white hover:bg-[#242a3a]"
              }`}
            >
              {tab.icon} {t(tab.label)}
            </Button>
          ))}
        </div>
      </nav>

      {/* DYNAMIC TAB RENDERING */}
      <main className="max-w-7xl mx-auto px-6 relative z-50">
        <AnimatePresence mode="wait">
          {/* ── OVERVIEW TAB ── */}
          {activeTab === "Overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            >
              {/* LEFT COLUMN */}
              <div className="lg:col-span-8 space-y-8">
                {/* ⚡ QUICK SERVICES */}
                <section className="grid grid-cols-2 gap-4">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab("Marketplace")}
                    className="bg-gradient-to-br from-[#151b2b] to-[#0d1322] border border-[#3c4a42]/60 rounded-2xl p-6 cursor-pointer group transition-all hover:border-[#4edea3]/50 shadow-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#10b981]/10 flex items-center justify-center border border-[#10b981]/20 group-hover:bg-[#10b981]/20 transition-colors">
                        <TrendingUp className="text-[#4edea3] w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-white font-bold text-lg">
                          Marketplace
                        </h3>
                        <p className="text-[#bbcabf] text-xs">
                          Buy & Sell Goods
                        </p>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveTab("Gov Schemes")}
                    className="bg-gradient-to-br from-[#151b2b] to-[#0d1322] border border-[#3c4a42]/60 rounded-2xl p-6 cursor-pointer group transition-all hover:border-[#adc6ff]/50 shadow-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#0566d9]/10 flex items-center justify-center border border-[#0566d9]/20 group-hover:bg-[#0566d9]/20 transition-colors">
                        <Factory className="text-[#adc6ff] w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="text-white font-bold text-lg">
                          Gov Schemes
                        </h3>
                        <p className="text-[#bbcabf] text-xs">
                          Verify Benefits
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </section>

                {/* 🚜 LIVE FIELD VITALS (IoT + AI) */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Activity className="text-[#0566d9] animate-pulse" /> {t("liveField")}
                    </h2>
                    <div className="text-[10px] font-mono bg-[#10b981]/10 text-[#4edea3] px-2 py-0.5 rounded border border-[#10b981]/30 flex items-center gap-1">
                      <Zap className="w-2 h-2 fill-current" /> {t("realtimeSync")}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {/* Soil Moisture */}
                    <Card className="bg-[#151b2b] border-[#3c4a42]/50 relative overflow-hidden group">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
                          <Waves className="w-3 h-3 text-[#0566d9]" /> {t("moisture")}
                        </div>
                        <div className="text-2xl font-mono font-bold text-white">
                          {telemetry ? `${telemetry.soilMoisture}%` : "--"}
                        </div>
                        <div className="h-1 w-full bg-[#1e293b] mt-3 rounded-full overflow-hidden">
                          <motion.div
                            animate={{
                              width: telemetry
                                ? `${telemetry.soilMoisture}%`
                                : "0%",
                            }}
                            className="h-full bg-[#0566d9]"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* PH Level */}
                    <Card className="bg-[#151b2b] border-[#3c4a42]/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
                          <Activity className="w-3 h-3 text-[#4edea3]" /> {t("soilPh")}
                        </div>
                        <div className="text-2xl font-mono font-bold text-white">
                          {telemetry ? telemetry.phLevel : "--"}
                        </div>
                        <div className="text-[10px] text-[#4edea3] mt-2 font-bold">
                          {t("optimal")}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Temperature */}
                    <Card className="bg-[#151b2b] border-[#3c4a42]/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
                          <ThermometerSun className="w-3 h-3 text-orange-400" />{" "}
                          {t("groundTemp")}
                        </div>
                        <div className="text-2xl font-mono font-bold text-white">
                          {telemetry ? `${telemetry.temperature}°c` : "--"}
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-2">
                          Sensors Active
                        </div>
                      </CardContent>
                    </Card>

                    {/* NDVI / Crop Health */}
                    <Card className="bg-[#151b2b] border-[#3c4a42]/50">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
                          <Cpu className="w-3 h-3 text-emerald-400" /> {t("ndvi")}
                        </div>
                        <div className="text-2xl font-mono font-bold text-[#4edea3]">
                          {satellite ? satellite.ndviScore : "--"}
                        </div>
                        <div className="text-[10px] text-zinc-500 mt-2 uppercase">
                          {satellite?.cropHealthStatus || t("analyzing")}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Proactive Advisory Banner */}
                  <AnimatePresence>
                    {advisory && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`mt-4 p-4 rounded-2xl border flex items-center gap-4 ${
                          advisory.priority === "High"
                            ? "bg-red-500/10 border-red-500/30 text-red-400"
                            : "bg-[#10b981]/10 border-[#10b981]/30 text-[#4edea3]"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg ${advisory.priority === "High" ? "bg-red-500/20" : "bg-[#10b981]/20"}`}
                        >
                          <Zap className="w-5 h-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold text-sm">{advisory.title}</p>
                          <p className="text-xs opacity-80">
                            {advisory.suggestion}
                          </p>
                        </div>
                        {advisory.actionRequired && (
                          <Button
                            size="sm"
                            className="bg-red-500 hover:bg-red-600 text-white font-bold h-8"
                          >
                            Trigger Now
                          </Button>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>

                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <Leaf className="text-[#4edea3]" /> {t("activeCrops")}
                    </h2>
                    <Button
                      size="sm"
                      onClick={() => setAddCropModal(true)}
                      className="bg-[#10b981] text-black hover:bg-[#4edea3] font-bold flex gap-1"
                    >
                      <Plus className="w-4 h-4" /> {t("addCrop")}
                    </Button>
                  </div>

                  {profile.farms.length === 0 ? (
                    <div className="p-8 text-center bg-[#151b2b] border border-dashed border-[#3c4a42]/50 rounded-2xl mb-6">
                      <p className="text-[#bbcabf]">
                        You haven't added any crops yet.
                      </p>
                      <Button
                        onClick={() => setAddCropModal(true)}
                        variant="link"
                        className="text-[#4edea3] mt-2"
                      >
                        Add your first crop now
                      </Button>
                    </div>
                  ) : (
                    profile.farms.map((farm: any) => (
                      <Card
                        key={farm.id}
                        className="bg-[#151b2b] border-[#3c4a42]/60 overflow-hidden relative mb-4 group"
                      >
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#4edea3] to-[#10b981]" />
                        <CardContent className="p-0">
                          <div className="p-6 border-b border-[#3c4a42]/30 flex justify-between items-center bg-[#242a3a]/30">
                            <div>
                              <h3 className="text-2xl font-bold text-white mb-1">
                                {farm.primaryCrop}
                              </h3>
                              <p className="text-[#bbcabf] text-sm">
                                Planted{" "}
                                {farm.addedAt
                                  ? new Date(farm.addedAt).toLocaleDateString()
                                  : "Just now"}{" "}
                                • {farm.landSize} {farm.landUnit || "Bigha"}
                              </p>
                            </div>
                            <div className="flex items-center gap-6">
                              <div className="text-right">
                                <p className="text-xs text-[#bbcabf] mb-1 tracking-wider uppercase">
                                  Field Score
                                </p>
                                <p className="text-3xl font-mono text-[#4edea3] font-bold">
                                  100%
                                </p>
                              </div>
                              <Button
                                onClick={async () => {
                                  if (confirm(`Remove ${farm.primaryCrop} from active crops?`)) {
                                    try {
                                      const res = await authFetch(
                                        `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/farms/${farm.id}`,
                                        { method: 'DELETE' }
                                      );
                                      if (res.ok) {
                                        // Update local state instead of reloading
                                        setProfile(prev => ({
                                          ...prev,
                                          farms: prev.farms.filter(f => f.id !== farm.id)
                                        }));
                                      }
                                    } catch (err) {
                                      console.error('Failed to remove crop:', err);
                                    }
                                  }
                                }}
                                variant="ghost"
                                size="sm"
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-[#ffb4ab] hover:bg-[#93000a]/20 hover:text-[#ffb4ab]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="p-6">
                            <div className="flex justify-between items-center relative">
                              <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-[#3c4a42] -z-10" />
                              <div className="absolute top-1/2 left-4 w-1/4 h-0.5 bg-[#10b981] -z-10" />

                              <div className="flex flex-col items-center gap-2 bg-[#151b2b] p-1">
                                <Crosshair className="text-[#4edea3] w-6 h-6 animate-pulse bg-[#151b2b] rounded-full" />
                                <span className="text-xs text-white font-bold">
                                  {t("prep")}
                                </span>
                              </div>
                              <div className="flex flex-col items-center gap-2 bg-[#151b2b] p-1">
                                <div className="w-5 h-5 rounded-full border-2 border-[#3c4a42] bg-[#151b2b]" />
                                <span className="text-xs text-[#bbcabf]">
                                  {t("sowing")}
                                </span>
                              </div>
                              <div className="flex flex-col items-center gap-2 bg-[#151b2b] p-1">
                                <div className="w-5 h-5 rounded-full border-2 border-[#3c4a42] bg-[#151b2b]" />
                                <span className="text-xs text-[#bbcabf]">
                                  Growth
                                </span>
                              </div>
                              <div className="flex flex-col items-center gap-2 bg-[#151b2b] p-1">
                                <div className="w-5 h-5 rounded-full border-2 border-[#3c4a42] bg-[#151b2b]" />
                                <span className="text-xs text-[#bbcabf]">
                                  Harvest
                                </span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </section>

                {/* MINI MAP & SOIL */}
                <section className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-[#151b2b] border-[#3c4a42]/60 overflow-hidden relative min-h-[220px]">
                    {selectedPin ? (
                      <FarmMap
                        onLocationSelect={handleMapClick}
                        markerCoords={selectedPin}
                        farmLocations={profile.farms
                          .filter(f => f.location)
                          .map(f => ({
                            id: f.id,
                            lat: f.location.lat,
                            lon: f.location.lon,
                            name: f.primaryCrop
                          }))}
                        weatherTooltip={
                          <div className="text-black font-bold text-sm text-left">
                            {!pinData ? (
                              <div className="text-[#0566d9]">Analyzing...</div>
                            ) : (
                              <>
                                {pinData.weather && (
                                  <div>
                                    {Math.round(
                                      pinData.weather.currentConditions.temp,
                                    )}
                                    °C
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        }
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-[#bbcabf] p-6 text-center text-sm">
                        Map loading...
                      </div>
                    )}
                    <div className="absolute top-2 right-2 z-[999]">
                      <Button
                        size="sm"
                        onClick={() => {
                          setActiveTab("Map Viewer");
                          setMapEntryStage(0);
                          setTimeout(() => setMapEntryStage(1), 2500);
                          setTimeout(() => setMapEntryStage(2), 5000);
                        }}
                        className="bg-black/50 text-white hover:bg-black border border-white/20 shadow-lg"
                      >
                        Expand Map
                      </Button>
                    </div>
                  </Card>

                  <Card
                    onClick={() => router.push("/soil-test")}
                    className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-all cursor-pointer group flex flex-col justify-center relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-[#10b981]/5 rounded-bl-full blur-xl group-hover:bg-[#10b981]/10 transition-colors" />
                    <CardContent className="p-6 relative z-10">
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 rounded-xl bg-[#0566d9]/20 flex items-center justify-center">
                          <FlaskConical className="text-[#adc6ff] w-6 h-6" />
                        </div>
                        <span className="px-3 py-1 bg-[#10b981]/10 rounded-full text-[10px] font-black text-[#4edea3] border border-[#10b981]/30">
                          TEST REQUIRED
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mb-2 group-hover:text-[#4edea3] transition-colors">
                        Soil Intelligence Unit
                      </h3>
                      <p className="text-[#bbcabf] text-sm mb-4">
                        Analyze NPK, pH and Organic Matter to generate a
                        precision fertilizer plan.
                      </p>
                      <div className="text-[#4edea3] text-sm font-bold flex items-center gap-2 group-hover:translate-x-2 transition-transform">
                        Open Lab Input Feature{" "}
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </CardContent>
                  </Card>
                </section>
              </div>

              {/* RIGHT COLUMN */}
              <div className="lg:col-span-4 space-y-6">
                {/* SEARCHABLE MARKET INSIGHTS WIDGET */}
                <Card className="bg-[#151b2b] border-[#3c4a42]/60 bg-gradient-to-br from-[#151b2b] to-[#0d1322]">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-white flex items-center gap-2">
                        <TrendingUp className="text-[#4edea3] w-5 h-5" />{" "}
                        {t("market")}
                      </h3>
                    </div>

                    <form
                      onSubmit={handleMandiSearch}
                      className="mb-6 relative"
                    >
                      <input
                        type="text"
                        placeholder="Search crop in Mandi..."
                        className="w-full bg-[#080e1d] border border-[#3c4a42] rounded-lg px-4 py-3 text-sm text-white focus:outline-none focus:border-[#4edea3]"
                        value={mandiSearch}
                        onChange={(e) => setMandiSearch(e.target.value)}
                      />
                      <button type="submit" className="absolute right-3 top-3">
                        <Search className="text-zinc-500 w-5 h-5 hover:text-white transition-colors" />
                      </button>
                    </form>

                    <div className="mb-6 bg-[#242a3a]/30 p-4 rounded-xl border border-[#3c4a42]/40">
                      <p className="text-sm text-[#bbcabf] mb-1 flex justify-between">
                        <span>
                          {mandiData.name} ({primaryFarm.village || "Local"}{" "}
                          Mandi)
                        </span>
                      </p>
                      <div className="flex items-end gap-3 mt-1">
                        <span className="text-3xl font-mono font-bold text-white">
                          ₹{mandiData.price}
                        </span>
                        <span
                          className={`text-sm font-bold flex items-center px-2 py-0.5 rounded ${mandiData.status === "up" ? "text-[#4edea3] bg-[#10b981]/20" : "text-[#ffb4ab] bg-[#93000a]/20"}`}
                        >
                          {mandiData.trend}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="h-24 flex items-end justify-between gap-2 border-b border-[#3c4a42]/50 pb-2 relative">
                        {Array.from({ length: 7 }).map((_, i) => {
                          const rnd = Math.floor(Math.random() * 80) + 20;
                          return (
                            <motion.div
                              key={`${mandiData.name}-${i}`}
                              initial={{ height: 0 }}
                              animate={{ height: `${i === 6 ? 100 : rnd}%` }}
                              transition={{ duration: 1, delay: i * 0.1 }}
                              className={`w-full rounded-t-sm ${i === 6 ? (mandiData.status === "up" ? "bg-gradient-to-t from-[#10b981] to-[#4edea3]" : "bg-gradient-to-t from-orange-600 to-[#ffb4ab]") : "bg-[#242a3a]"}`}
                            />
                          );
                        })}
                      </div>
                      <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-lg p-3 text-sm">
                        <span className="text-[#adc6ff] font-bold">
                          Market AI:
                        </span>{" "}
                        {mandiData.status === "up"
                          ? "Prices trending upward. Predicted sell time in 14 days."
                          : "Prices dipping slightly. Hold stock for recovery."}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* UPCOMING TASKS */}
                <Card className="bg-[#151b2b] border-[#3c4a42]/60">
                  <CardContent className="p-6">
                    <h3 className="font-bold text-white flex items-center gap-2 mb-4">
                      <Calendar className="text-[#ffb95f] w-5 h-5" />{" "}
                      {t("smartSch")}
                    </h3>
                    <div className="space-y-4">
                      {tasks.length === 0 ? (
                        <p className="text-xs text-[#bbcabf] italic opacity-60">
                          No upcoming tasks scheduled.
                        </p>
                      ) : (
                        tasks.slice(0, 3).map((task: any) => (
                          <div
                            key={task.id}
                            className="flex gap-4 items-start group relative"
                          >
                            <div
                              className={`w-1.5 h-1.5 rounded-full mt-2 shadow-[0_0_8px] ${
                                task.priority === "High"
                                  ? "bg-red-500 shadow-red-500/50"
                                  : task.priority === "Medium"
                                    ? "bg-[#ffb95f] shadow-[#ffb95f]/50"
                                    : "bg-[#4edea3] shadow-[#10b981]/50"
                              }`}
                            />
                            <div className="flex-1">
                              <p className="text-sm font-bold text-white group-hover:text-[#4edea3] transition-colors">
                                {task.crop && <span className="text-[#4edea3] mr-1">[{task.crop}]</span>}
                                {task.task}
                              </p>
                              <p className="text-[10px] text-[#bbcabf] uppercase font-bold tracking-wider">
                                {new Date(task.dueDate).toLocaleDateString(
                                  undefined,
                                  { month: "short", day: "numeric" },
                                )}{" "}
                                • {task.category}
                              </p>
                            </div>
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded-lg transition-all text-zinc-500 hover:text-white"
                              title="Complete Task"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}

          {/* ── CROP DIRECTORY TAB ── */}
          {activeTab === "Crop Directory" && (
            <motion.div
              key="directory"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-7xl mx-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                    <BookOpen className="text-[#4edea3] w-8 h-8" /> Crop
                    Encyclopedia
                  </h2>
                  <p className="text-[#bbcabf] mt-2 text-lg">
                    Browse local crops, their requirements, and AI feasibility
                    matched directly against your farm's soil.
                  </p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {cropDirectoryData.map((crop) => {
                  const isSuitable = crop.terrain
                    .toLowerCase()
                    .includes((primaryFarm.soilType || "").toLowerCase());
                  return (
                    <Card
                      key={crop.name}
                      className={`bg-[#151b2b] border ${isSuitable ? "border-[#10b981]/50 shadow-[0_0_20px_rgba(16,185,129,0.1)]" : "border-[#3c4a42]/60"} hover:bg-[#242a3a] transition-all flex flex-col`}
                    >
                      <CardContent className="p-6 flex-1 flex flex-col">
                        <div className="mb-4">
                          <h3 className="text-2xl font-bold text-white">
                            {crop.name}
                          </h3>
                          <p className="text-[#4edea3] font-mono font-bold mt-1">
                            ₹{crop.price}
                          </p>
                        </div>

                        <p className="text-[#bbcabf] text-sm mb-6 flex-1">
                          {crop.desc}
                        </p>

                        <div className="space-y-3 mb-6 bg-[#0d1322] p-4 rounded-xl border border-[#3c4a42]/50 text-sm">
                          <div className="flex justify-between border-b border-[#3c4a42]/30 pb-2">
                            <span className="text-zinc-400">Water Needs</span>
                            <span className="text-white font-medium text-right">
                              {crop.water}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-[#3c4a42]/30 pb-2">
                            <span className="text-zinc-400">
                              Terrain Suitability
                            </span>
                            <span className="text-white font-medium text-right">
                              {crop.terrain}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-zinc-400">
                              Expected Yield
                            </span>
                            <span className="text-white font-medium text-right">
                              {crop.yield}
                            </span>
                          </div>
                        </div>

                        {isSuitable ? (
                          <div className="bg-[#10b981]/20 border border-[#10b981]/50 text-[#4edea3] font-bold p-3 rounded-lg flex items-center justify-center gap-2 text-sm text-center">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />{" "}
                            Recommended For You
                          </div>
                        ) : (
                          <div className="bg-[#93000a]/10 border border-[#93000a]/30 text-[#ffb4ab] font-bold p-3 rounded-lg flex items-center justify-center gap-2 text-sm text-center">
                            Not Ideal for {primaryFarm.soilType} Soil
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ── MARKETPLACE TAB ── */}
          {activeTab === "Marketplace" && (
            <motion.div
              key="marketplace"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full -mt-8"
            >
              <MarketplacePage />
            </motion.div>
          )}

          {/* ── SCHEMES TAB ── */}
          {activeTab === "Gov Schemes" && (
            <motion.div
              key="schemes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full -mt-8"
            >
              <SchemesPage />
            </motion.div>
          )}
          {/* ── MY ORDERS TAB ── */}
          {activeTab === "My Orders" && (
            <motion.div
              key="orders"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full"
            >
              <OrdersPage />
            </motion.div>
          )}

          {/* ── MAP VIEWER TAB ── */}
          {activeTab === "Map Viewer" && (
            <motion.div
              key="map"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-[75vh] flex flex-col"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Map className="text-[#4edea3] w-6 h-6" /> Geographic ML
                  Viewer
                </h2>
                {isLocationDifferent() && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <Button
                      onClick={handleSetDefaultLocation}
                      className="bg-[#0566d9] hover:bg-[#0566d9]/80 text-white font-bold"
                    >
                      Set Map Pin as Default Farm Location
                    </Button>
                  </motion.div>
                )}
              </div>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 overflow-hidden relative flex-1 shadow-2xl flex flex-col justify-center">
                {/* GLOBE ENTRY SEQUENCE */}
                <AnimatePresence>
                  {mapEntryStage < 2 && (
                    <motion.div
                      exit={{ opacity: 0, scale: 1.5 }}
                      className="absolute inset-0 z-50 bg-[#0d1322] flex flex-col items-center justify-center p-8 text-center"
                    >
                      <motion.div
                        className="rounded-full flex items-center justify-center mb-8 shadow-[0_0_80px_#4edea340] border border-[#4edea3]/20 bg-[#000]"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle, #0566d910 0%, #0d1322 100%)",
                        }}
                      >
                        <EarthGlobe />
                      </motion.div>

                      <div className="bg-[#151b2b] p-6 rounded-xl border border-[#3c4a42]/50 max-w-sm w-full">
                        <h3 className="text-xl font-bold text-white mb-2">
                          Analyzing Globe...
                        </h3>
                        {mapEntryStage === 0 && (
                          <p className="text-[#bbcabf] mb-4 text-sm animate-pulse">
                            Requesting location coordinates...
                          </p>
                        )}
                        {mapEntryStage === 1 && (
                          <p className="text-[#4edea3] mb-4 text-sm font-bold">
                            Base Location Found! Syncing...
                          </p>
                        )}

                        <div className="h-1.5 w-full bg-[#242a3a] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{
                              width: mapEntryStage === 0 ? "40%" : "100%",
                            }}
                            transition={{ duration: 1 }}
                            className="h-full bg-gradient-to-r from-[#4edea3] to-[#10b981]"
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* INTERACTIVE LEAFLET MAP */}
                {selectedPin && mapEntryStage === 2 ? (
                  <FarmMap
                    onLocationSelect={handleMapClick}
                    markerCoords={selectedPin}
                    farmLocations={profile.farms
                      .filter(f => f.location)
                      .map(f => ({
                        id: f.id,
                        lat: f.location.lat,
                        lon: f.location.lon,
                        name: f.primaryCrop
                      }))}
                    resetCenter={[selectedPin.lat, selectedPin.lon]}
                    weatherTooltip={
                      <div className="text-black font-bold text-sm text-left w-64 p-1">
                        {!pinData ? (
                          <div className="text-[#0566d9] animate-pulse">
                            Running Krishi AI Models...
                          </div>
                        ) : (
                          <>
                            {pinData.weather && (
                              <div className="flex justify-between items-center border-b border-gray-300 pb-2 mb-2">
                                <div>
                                  <div className="text-gray-500 text-xs uppercase">
                                    Climate Data
                                  </div>
                                  <div className="text-xl text-[#0566d9] leading-none mb-1">
                                    {Math.round(
                                      pinData.weather.currentConditions.temp,
                                    )}
                                    °C
                                  </div>
                                  <div className="text-xs text-gray-700">
                                    {
                                      pinData.weather.currentConditions
                                        .conditions
                                    }
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xs">
                                    Hum:{" "}
                                    {Math.round(
                                      pinData.weather.currentConditions
                                        .humidity,
                                    )}
                                    %
                                  </div>
                                  <div className="text-xs">
                                    Wind:{" "}
                                    {Math.round(
                                      pinData.weather.currentConditions
                                        .windspeed,
                                    )}
                                    km/h
                                  </div>
                                </div>
                              </div>
                            )}
                            {pinData.soil && (
                              <div>
                                <span className="text-xs uppercase font-bold text-gray-500 block mb-1">
                                  Land Suitability Analysis
                                </span>
                                <div
                                  className={`px-3 py-1.5 rounded-lg text-white text-sm flex justify-between ${pinData.soil.suitability === "High" ? "bg-[#10b981]" : pinData.soil.suitability === "Medium" ? "bg-[#ffb95f]" : "bg-[#93000a]"}`}
                                >
                                  <span>Rank: {pinData.soil.suitability}</span>
                                  <span>{pinData.soil.confidence}% Conf.</span>
                                </div>
                                {pinData.soil.features && (
                                  <div className="text-xs text-gray-600 mt-2 grid grid-cols-2 gap-1">
                                    <div>
                                      <strong>Terrain:</strong>{" "}
                                      {pinData.soil.features.terrain || 'N/A'}
                                    </div>
                                    <div>
                                      <strong>Rain Proxy:</strong>{" "}
                                      {pinData.soil.features.rainfall_proxy_mm || 'N/A'}mm
                                    </div>
                                    <div>
                                      <strong>Dist Water:</strong>{" "}
                                      {pinData.soil.features.dist_water_km || 'N/A'}km
                                    </div>
                                    <div>
                                      <strong>Elevation:</strong>{" "}
                                      {pinData.soil.features.elevation_m || 'N/A'}m
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    }
                  />
                ) : (
                  mapEntryStage === 2 && (
                    <div className="flex items-center justify-center h-full text-[#bbcabf]">
                      Map loading...
                    </div>
                  )
                )}
              </Card>
            </motion.div>
          )}

          {/* ── AI SCANNER TAB ── */}
          {activeTab === "AI Scanner" && (
            <motion.div
              key="scanner"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-4xl mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Bug className="text-[#ffb95f] w-6 h-6" /> ML Leaf Analysis
                </h2>
              </div>
              <Card
                className={`bg-[#151b2b] border-[#3c4a42]/60 transition-all ${scannerActive ? "ring-2 ring-[#4edea3] shadow-[0_0_30px_rgba(16,185,129,0.2)]" : ""}`}
              >
                <CardContent className="p-0">
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleFileUpload}
                  />

                  {!scannerResult && !scannerActive && (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="p-16 flex flex-col items-center justify-center cursor-pointer hover:bg-[#242a3a] transition-all min-h-[400px] border-2 border-dashed border-[#3c4a42]/50 m-6 rounded-2xl"
                    >
                      <div className="w-20 h-20 rounded-2xl bg-[#e29100]/20 flex items-center justify-center mb-6">
                        <Bug className="text-[#ffb95f] w-10 h-10" />
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-3">
                        Upload Crop Image
                      </h3>
                      <p className="text-[#bbcabf] text-center max-w-md">
                        Drop an image of discolored or damaged leaves to receive
                        an instant machine-learning powered treatment plan.
                      </p>
                      <Button
                        variant="outline"
                        className="mt-8 border-[#4edea3] text-[#4edea3] hover:bg-[#4edea3]/10"
                      >
                        Browse Files
                      </Button>
                    </div>
                  )}

                  {scannerActive && !scannerResult && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="w-full h-[500px] bg-[#050a15] relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border border-[#4edea3]/50 shadow-[0_0_80px_rgba(16,185,129,0.15)] m-6 box-border"
                      style={{ width: "calc(100% - 3rem)" }}
                    >
                      <div
                        className="absolute inset-0 opacity-30"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle at center, #0566d9 10%, transparent 70%)",
                        }}
                      />

                      {/* Electric Veins Connections */}
                      <svg
                        className="absolute inset-0 w-full h-full"
                        viewBox="0 0 1000 500"
                        preserveAspectRatio="none"
                      >
                        <circle
                          cx="500"
                          cy="250"
                          r="50"
                          fill="transparent"
                          stroke="#10b981"
                          strokeWidth="2"
                          strokeDasharray="10,10"
                          className="animate-[spin_6s_linear_infinite]"
                        />
                        <circle
                          cx="500"
                          cy="250"
                          r="70"
                          fill="transparent"
                          stroke="#4edea3"
                          strokeWidth="1"
                          strokeDasharray="4,12"
                          className="animate-[spin_4s_linear_reverse_infinite]"
                        />

                        {[...Array(16)].map((_, i) => {
                          const angle = (i * 22.5 * Math.PI) / 180;
                          const endX = 500 + Math.cos(angle) * 600;
                          const endY = 250 + Math.sin(angle) * 600;
                          const pathDir = `M 500 250 Q ${500 + Math.random() * 200 - 100} ${250 + Math.random() * 200 - 100} ${endX} ${endY}`;
                          return (
                            <g key={i}>
                              <path
                                d={pathDir}
                                stroke="#10b981"
                                strokeWidth="1"
                                strokeOpacity="0.2"
                                fill="transparent"
                              />
                              <motion.path
                                d={pathDir}
                                stroke="#4edea3"
                                strokeWidth="3"
                                fill="transparent"
                                initial={{ pathLength: 0, opacity: 1 }}
                                animate={{ pathLength: 1, opacity: 0 }}
                                transition={{
                                  duration: 1.5 + Math.random(),
                                  repeat: Infinity,
                                  delay: Math.random() * 2,
                                  ease: "linear",
                                }}
                                style={{
                                  filter: "drop-shadow(0 0 8px #4edea3)",
                                }}
                              />
                            </g>
                          );
                        })}
                      </svg>

                      {/* Core Processing Node */}
                      <div className="relative z-10 flex flex-col items-center justify-center w-48 h-48 bg-[#091121]/90 backdrop-blur-md rounded-full border border-[#4edea3] shadow-[0_0_50px_#10b981]">
                        <motion.div
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.8, 1, 0.8],
                          }}
                          transition={{
                            duration: 1.2,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        >
                          <Bug className="w-16 h-16 text-[#4edea3] mb-2 drop-shadow-[0_0_15px_#4edea3]" />
                        </motion.div>
                        <div className="absolute -bottom-4 bg-[#0d1322] px-4 py-1 border border-[#4edea3]/50 rounded-full">
                          <span className="text-[#4edea3] text-xs font-mono font-bold tracking-widest animate-pulse">
                            Krishi IoT
                          </span>
                        </div>
                      </div>

                      <div className="absolute bottom-16 flex flex-col items-center">
                        <h3 className="text-xl font-mono text-white tracking-[0.3em] font-light shadow-black drop-shadow-md">
                          DEEP_LEARNING_PIPELINE
                        </h3>
                        <motion.div
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                          className="text-[#4edea3] text-sm font-mono mt-2 flex gap-2"
                        >
                          <span>[</span> SYNTHESIZING GENOMIC DATA{" "}
                          <span>]</span>
                        </motion.div>
                      </div>

                      <div className="absolute left-6 bottom-6 font-mono text-[#0566d9] text-xs text-left animate-pulse hidden md:block">
                        {">"} ROOT_SERVER_CONNECTION: STABLE
                        <br />
                        {">"} CLOUD_COMPUTE_NODE: ACTIVE
                        <br />
                        {">"} IoT_SENSOR_MESH: 98% COVERAGE
                        <br />
                        {">"} INITIATING NEURAL INFERENCE...
                      </div>
                      <div className="absolute right-6 bottom-6 font-mono text-[#10b981] text-xs text-right animate-pulse hidden md:block opacity-60">
                        {">"} BLIGHT_V2_MODEL_LOADED
                        <br />
                        {">"} PEST_DETECTION_MATRIX_ON
                        <br />
                        {">"} WATER_STRESS_NET_ACTIVE
                        <br />
                        {">"} AWAITING_RESULT...
                      </div>
                    </motion.div>
                  )}

                  {scannerResult && (
                    <div className="flex flex-col md:flex-row h-full bg-[#1b2336] p-6 gap-6">
                      <div className="md:w-1/2 relative rounded-2xl overflow-hidden border border-[#3c4a42] aspect-square">
                        <img
                          src={scannerResult.image}
                          className="w-full h-full object-cover"
                          alt="Crop"
                        />
                        <div className="absolute inset-0 bg-[#10b981]/10 flex justify-center items-center">
                          <div className="absolute border-[3px] border-[#10b981] w-32 h-32 rounded shadow-[0_0_20px_#10b981] bg-[#10b981]/20" />
                        </div>
                      </div>
                      <div className="md:w-1/2 flex flex-col justify-center">
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1 border rounded-full text-sm w-max mb-4 font-bold ${scannerResult.disease === "Healthy Plant" ? "bg-[#10b981]/20 border-[#4edea3]/30 text-[#4edea3]" : "bg-[#93000a]/20 border-[#ffb4ab]/30 text-[#ffb4ab]"}`}
                        >
                          <AlertTriangle className="w-4 h-4" />{" "}
                          {scannerResult.disease === "Healthy Plant"
                            ? "All Clear"
                            : "Threat Detected"}
                        </div>
                        <h3 className="text-3xl font-bold text-white mb-2">
                          {scannerResult.disease}
                        </h3>
                        <p className="text-xl text-[#4edea3] font-mono mb-6">
                          Confidence: {scannerResult.confidence}%
                        </p>

                        <div className="space-y-4 mb-8">
                          <div className="bg-[#0d1322] p-4 rounded-xl border border-[#3c4a42]/50">
                            <strong className="text-white block mb-1">
                              Recommended Action:
                            </strong>
                            <p className="text-[#bbcabf] text-sm">
                              {scannerResult.remedy}
                            </p>
                          </div>
                        </div>

                        <Button
                          onClick={() => setScannerResult(null)}
                          variant="outline"
                          className="w-full text-white border-white/20 hover:bg-white/10 h-12"
                        >
                          Analyze Another Crop
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── CROP ENGINE TAB ── */}
          {activeTab === "Crop Engine" && (
            <motion.div
              key="engine"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-4xl mx-auto text-center py-20"
            >
              <div className="w-24 h-24 mx-auto bg-[#4edea3]/20 rounded-full flex items-center justify-center mb-6 border border-[#4edea3]/40">
                <Leaf className="w-10 h-10 text-[#4edea3]" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-4">
                AI Crop Recommendations
              </h2>
              <p className="text-[#bbcabf] max-w-xl mx-auto mb-8 text-lg">
                Based on your {primaryFarm.soilType} soil,{" "}
                {Math.round(Number(weather.temp) || 20)}°C climate, and current
                Mandi trends, the engine is formulating alternative high-yield
                crop strategies.
              </p>
              <div className="grid md:grid-cols-3 gap-6 text-left">
                {["Sugarcane", "Mustard", "Maize"].map((crop, i) => (
                  <div
                    key={crop}
                    className="bg-[#151b2b] p-6 rounded-2xl border border-[#3c4a42] hover:border-[#4edea3]/50 transition-all cursor-pointer"
                  >
                    <h3 className="text-xl font-bold text-white mb-2">
                      {crop}
                    </h3>
                    <p className="text-sm text-[#4edea3] font-mono mb-4">
                      +{(Math.random() * 40 + 10).toFixed(0)}% Yield Potential
                    </p>
                    <p className="text-xs text-[#bbcabf]">
                      Optimal companion planting window approaching in{" "}
                      {i * 3 + 2} weeks.
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── TASKS TAB ── */}
          {activeTab === "Tasks" && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">
                    Smart Task Center
                  </h2>
                  <p className="text-[#bbcabf]">
                    Unified management for all {profile.farms.length} active
                    fields
                  </p>
                </div>
                <div className="flex bg-[#151b2b] p-1 rounded-xl border border-[#3c4a42]">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="bg-[#4edea3]/10 text-[#4edea3] font-bold"
                  >
                    Upcoming
                  </Button>
                  <Button variant="ghost" size="sm" className="text-[#bbcabf]">
                    Completed
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Task List (Left/Center) */}
                <div className="lg:col-span-2 space-y-6">
                  {tasks.length === 0 ? (
                    <div className="p-12 text-center bg-[#151b2b] rounded-2xl border border-dashed border-[#3c4a42]">
                      <CheckCircle2 className="w-12 h-12 text-[#3c4a42] mx-auto mb-4" />
                      <p className="text-white font-bold">No Pending Tasks!</p>
                      <p className="text-[#bbcabf] text-sm">
                        Your fields are currently in optimal condition.
                      </p>
                    </div>
                  ) : (
                    // Grouping tasks by crop for independent viewing
                    Array.from(new Set(tasks.map((t) => t.crop))).map(
                      (cropName) => (
                        <div key={cropName} className="space-y-4">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 rounded-full bg-[#4edea3]" />
                            <h3 className="text-lg font-bold text-white">
                              {cropName} Schedule
                            </h3>
                          </div>
                          {tasks
                            .filter((t) => t.crop === cropName)
                            .map((task, idx) => (
                              <Card
                                key={`${cropName}-${idx}`}
                                className="bg-[#151b2b] border-[#3c4a42]/60 hover:border-[#4edea3]/40 transition-all"
                              >
                                <CardContent className="p-5 flex justify-between items-center">
                                  <div className="flex items-center gap-4">
                                    <div
                                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                        task.category === "Water"
                                          ? "bg-blue-500/10 text-blue-400"
                                          : task.category === "Fertilizer"
                                            ? "bg-purple-500/10 text-purple-400"
                                            : "bg-emerald-500/10 text-emerald-400"
                                      }`}
                                    >
                                      {task.category === "Water" ? (
                                        <Droplets className="w-5 h-5" />
                                      ) : task.category === "Fertilizer" ? (
                                        <Pipette className="w-5 h-5" />
                                      ) : (
                                        <CheckCircle2 className="w-5 h-5" />
                                      )}
                                    </div>
                                    <div>
                                      <p className="font-bold text-white">
                                        {task.task}
                                      </p>
                                      <p className="text-xs text-[#bbcabf]">
                                        Due:{" "}
                                        {new Date(
                                          task.dueDate,
                                        ).toLocaleDateString()}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${task.status === "Completed" ? "bg-emerald-500/20 text-emerald-400" : "bg-orange-500/20 text-orange-400"}`}
                                    >
                                      {task.status.toUpperCase()}
                                    </span>
                                    {task.status !== "Completed" && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                          handleDeleteTask(task.id)
                                        }
                                        className="h-8 border-[#10b981]/30 text-[#10b981] hover:bg-[#10b981]/10"
                                      >
                                        Done
                                      </Button>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                        </div>
                      ),
                    )
                  )}
                </div>

                {/* Task Summary (Right) */}
                <div className="space-y-6">
                  <Card className="bg-[#151b2b] border-[#3c4a42]/60 bg-gradient-to-br from-[#151b2b] to-[#0d1322]">
                    <CardContent className="p-6">
                      <h3 className="font-bold text-white mb-4">
                        Task Summary
                      </h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-[#bbcabf]">Total Pending</span>
                          <span className="text-white font-bold">
                            {
                              tasks.filter((t) => t.status !== "Completed")
                                .length
                            }
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-[#bbcabf]">
                            Upcoming Irrigation
                          </span>
                          <span className="text-blue-400 font-bold">
                            {
                              tasks.filter(
                                (t) =>
                                  t.category === "Water" &&
                                  t.status !== "Completed",
                              ).length
                            }
                          </span>
                        </div>
                        <div className="pt-4 border-t border-[#3c4a42]/50">
                          <p className="text-xs text-zinc-400 mb-2 uppercase tracking-wider font-bold">
                            Priority Note
                          </p>
                          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                            <p className="text-xs text-red-400">
                              Nitrogen levels in North Field are dropping.
                              Consider moving Fertilizer tasks up.
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── WEATHER DASHBOARD TAB ── */}
          {activeTab === "Weather" && (
            <motion.div
              key="weather"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="w-full"
            >
              <WeatherDashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ADD CROP MODAL */}
      <AnimatePresence>
        {addCropModal && (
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
              className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl w-full max-w-md p-6 relative"
            >
              <button
                onClick={() => setAddCropModal(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white"
              >
                <X />
              </button>
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Leaf className="text-[#4edea3]" /> Cultivate New Crop
              </h3>
              <p className="text-sm text-[#bbcabf] mb-6">
                Select planting month to see seasonal crop recommendations.
              </p>

              <div className="space-y-6 mb-6">
                {/* Month Calendar Selector */}
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-3 block">
                    Planting Month
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {monthNames.map((month, idx) => {
                      const monthNum = idx + 1;
                      const season = getSeasonFromMonth(monthNum);
                      const isSelected = selectedMonth === monthNum;
                      const isCurrent = new Date().getMonth() + 1 === monthNum;
                      
                      return (
                        <button
                          key={month}
                          type="button"
                          onClick={() => {
                            setSelectedMonth(monthNum);
                            setNewCropName("");
                            setCropSearchQuery("");
                            setShowAllCrops(false);
                          }}
                          className={`p-2 rounded-lg text-xs font-bold transition-all relative ${
                            isSelected
                              ? season === 'Rabi'
                                ? 'bg-[#0566d9] text-white ring-2 ring-[#0566d9]/50'
                                : season === 'Kharif'
                                ? 'bg-[#10b981] text-black ring-2 ring-[#10b981]/50'
                                : 'bg-[#ffb95f] text-black ring-2 ring-[#ffb95f]/50'
                              : 'bg-[#242a3a] text-zinc-400 hover:bg-[#2a3142] hover:text-white'
                          }`}
                        >
                          {month.slice(0, 3)}
                          {isCurrent && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-[#4edea3] rounded-full" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 text-center">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      getSeasonFromMonth(selectedMonth) === 'Rabi'
                        ? 'bg-[#0566d9]/20 text-[#adc6ff] border border-[#0566d9]/30'
                        : getSeasonFromMonth(selectedMonth) === 'Kharif'
                        ? 'bg-[#10b981]/20 text-[#4edea3] border border-[#10b981]/30'
                        : 'bg-[#ffb95f]/20 text-[#ffb95f] border border-[#ffb95f]/30'
                    }`}>
                      {getSeasonFromMonth(selectedMonth)} Season
                      {getSeasonFromMonth(selectedMonth) === 'Rabi' && ' (Winter)'}
                      {getSeasonFromMonth(selectedMonth) === 'Kharif' && ' (Monsoon)'}
                      {getSeasonFromMonth(selectedMonth) === 'Zaid' && ' (Summer)'}
                    </span>
                  </div>
                </div>

                {/* Search Box */}
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">
                    Search Crop
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={cropSearchQuery}
                      onChange={(e) => {
                        setCropSearchQuery(e.target.value);
                        setShowAllCrops(false);
                      }}
                      placeholder="Type to filter crops..."
                      className="w-full bg-[#0d1322] border border-[#3c4a42] rounded-lg px-4 py-2.5 pr-10 text-sm text-white focus:outline-none focus:border-[#4edea3]"
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  </div>
                </div>

                {/* Crop Selection Grid */}
                <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2 block">
                    Select Crop ({getFilteredCrops().length} available)
                  </label>
                  <div className="bg-[#0d1322] border border-[#3c4a42] rounded-lg p-3 max-h-64 overflow-y-auto">
                    {getDisplayedCrops().length === 0 ? (
                      <p className="text-center text-zinc-500 text-sm py-4">
                        No crops found matching "{cropSearchQuery}"
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2">
                        {getDisplayedCrops().map((crop) => (
                          <button
                            key={crop.name}
                            type="button"
                            onClick={() => setNewCropName(crop.name)}
                            className={`p-3 rounded-lg text-left transition-all flex items-center gap-3 ${
                              newCropName === crop.name
                                ? 'bg-[#10b981]/20 border-2 border-[#10b981] text-[#4edea3]'
                                : 'bg-[#242a3a] border-2 border-transparent hover:border-[#3c4a42] text-white'
                            }`}
                          >
                            <span className="text-2xl">{crop.icon}</span>
                            <div className="flex-1">
                              <div className="font-bold text-sm">{crop.name}</div>
                              <div className="text-[10px] text-zinc-500 uppercase tracking-wider">
                                {crop.season} Crop
                              </div>
                            </div>
                            {newCropName === crop.name && (
                              <CheckCircle2 className="w-5 h-5 text-[#10b981]" />
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                    
                    {!showAllCrops && getFilteredCrops().length > 5 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCrops(true)}
                        className="w-full mt-2 p-2 bg-[#242a3a] hover:bg-[#2a3142] rounded-lg text-[#4edea3] text-sm font-bold transition-all"
                      >
                        Show {getFilteredCrops().length - 5} More Crops
                      </button>
                    )}
                  </div>
                </div>

              {/* Land Size Input */}
              <div className="mb-6">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1 block">
                  Planted Land Size ({primaryFarm.landUnit || "Bigha"})
                </label>
                <input
                  value={newCropArea}
                  onChange={(e) => setNewCropArea(e.target.value)}
                  type="number"
                  placeholder="0"
                  className="w-full bg-[#0d1322] border border-[#3c4a42] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#4edea3]"
                />
              </div>
            </div>

              {/* Field Location Input */}
              <div className="mb-6">
                <label className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-1 block">
                  Field Location
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      value={newCropLocation}
                      onChange={(e) => setNewCropLocation(e.target.value)}
                      type="text"
                      placeholder="Village or District Name"
                      className="w-full bg-[#0d1322] border border-[#3c4a42] rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#4edea3]"
                    />
                    {newCropCoords && (
                      <CheckCircle2 className="absolute right-3 top-3.5 w-4 h-4 text-[#10b981]" />
                    )}
                  </div>
                  <Button
                    type="button"
                    onClick={() => searchLocation(newCropLocation)}
                    disabled={isSearchingLocation || !newCropLocation}
                    className="bg-[#242a3a] text-white hover:bg-[#3c4a42] border border-[#3c4a42]"
                  >
                    {isSearchingLocation ? <Loader2 className="w-4 h-4 animate-spin" /> : <Map className="w-4 h-4" />}
                  </Button>
                </div>
                {newCropCoords && (
                  <p className="text-[10px] text-[#4edea3] mt-1 font-mono">
                    Coords: {newCropCoords.lat.toFixed(4)}, {newCropCoords.lon.toFixed(4)}
                  </p>
                )}
              </div>

              <Button
                onClick={handleAddCrop}
                disabled={!newCropName || !newCropArea || !newCropCoords}
                className="w-full bg-[#10b981] text-black font-bold hover:bg-[#4edea3] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Initialize Tracking
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SOIL MODAL */}
      <AnimatePresence>
        {soilModalOpen && (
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
              className="bg-[#151b2b] border border-[#3c4a42] rounded-2xl w-full max-w-md p-6 relative"
            >
              <button
                onClick={() => setSoilModalOpen(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-white"
              >
                <X />
              </button>
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Factory className="text-[#adc6ff]" /> Soil Nutrition Config
              </h3>
              <p className="text-sm text-[#bbcabf] mb-4">
                Detailed breakdown of optimal adjustments for{" "}
                {primaryFarm.soilType} soil type.
              </p>
              <div className="space-y-4 mb-6">
                <div className="flex justify-between items-center bg-[#0d1322] p-3 rounded-lg border border-[#3c4a42]/50 leading-none">
                  <span className="font-medium text-white">Nitrogen (N)</span>
                  <span className="text-[#4edea3]">Optimal (34 mg/kg)</span>
                </div>
                <div className="flex justify-between items-center bg-[#0d1322] p-3 rounded-lg border border-[#3c4a42]/50 leading-none">
                  <span className="font-medium text-white">Phosphorus (P)</span>
                  <span className="text-[#ffb95f]">Low (12 mg/kg)</span>
                </div>
                <div className="flex justify-between items-center bg-[#0d1322] p-3 rounded-lg border border-[#3c4a42]/50 leading-none">
                  <span className="font-medium text-white">Potassium (K)</span>
                  <span className="text-[#4edea3]">Optimal (180 mg/kg)</span>
                </div>
              </div>

              <div className="bg-[#0566d9]/10 border border-[#0566d9]/30 rounded-xl p-4 mb-6">
                <h4 className="text-[#adc6ff] font-bold text-sm mb-3 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4" /> Standard Soil Test Method
                </h4>
                <div className="space-y-3 text-xs text-[#bbcabf]">
                  <div className="flex gap-2">
                    <span className="text-[#adc6ff] font-bold">1.</span>
                    <span>
                      Collect 10-12 samples from across the field in a 'Z'
                      pattern at 6-inch depth.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#adc6ff] font-bold">2.</span>
                    <span>
                      Mix all samples in a clean plastic bucket and remove
                      stones/debris.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#adc6ff] font-bold">3.</span>
                    <span>
                      Dry the sample under shade (avoid direct sun) for 24
                      hours.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-[#adc6ff] font-bold">4.</span>
                    <span>
                      Label 500g of soil with FarmID and send it to your local
                      Krishi Kendra.
                    </span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setSoilModalOpen(false)}
                className="w-full bg-[#0566d9] hover:bg-[#0566d9]/80 h-11 font-bold"
              >
                Return to Dashboard
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>



      {/* ── SEASONAL LEARNING SURVEY MODAL ── */}
      <AnimatePresence>
        {seasonalSurvey && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0d1322]/80 backdrop-blur-md"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-[#10b981]/10 to-transparent pointer-events-none" />
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#151b2b] border border-[#4edea3]/50 rounded-2xl w-full max-w-xl p-8 relative shadow-[0_0_80px_rgba(16,185,129,0.15)] overflow-hidden"
            >
              {/* Gradual Close Button */}
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.5, duration: 0.5, ease: "easeOut" }}
                onClick={() => {
                  setSeasonalSurvey(false);
                  localStorage.setItem("seasonal_survey_done", "true");
                }}
                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-[#242a3a] border border-[#3c4a42] hover:border-[#ffb4ab]/50 hover:bg-[#93000a]/20 flex items-center justify-center text-zinc-400 hover:text-[#ffb4ab] transition-all group"
                title="Close"
              >
                <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
              </motion.button>

              {surveyAnimStep === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0566d9]/20 border border-[#adc6ff]/30 rounded-full text-[#adc6ff] text-xs font-bold mb-6">
                    <Calendar className="w-4 h-4" /> Upcoming Season Detected:
                    Rabi (Winter/Spring)
                  </div>
                  <h3 className="text-3xl font-bold text-white mb-2 leading-tight">
                    What are you planning to cultivate?
                  </h3>
                  <p className="text-[#bbcabf] text-sm mb-8">
                    Krishi AI learns from your strategic choices. Help us
                    calibrate your dashboard telemetry by setting your primary
                    seasonal target.
                  </p>

                  <div className="grid grid-cols-2 gap-4 mb-8">
                    {["Wheat", "Mustard", "Barley", "Gram (Chana)"].map((c) => (
                      <div
                        key={c}
                        onClick={() => setSelectedSeasonCrop(c)}
                        className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${selectedSeasonCrop === c ? "bg-[#10b981]/20 border-[#10b981] shadow-[0_0_15px_#10b98140]" : "bg-[#0d1322] border-[#3c4a42] hover:border-[#4edea3]/50"}`}
                      >
                        <span
                          className={`font-bold ${selectedSeasonCrop === c ? "text-[#4edea3]" : "text-white"}`}
                        >
                          {c}
                        </span>
                        {selectedSeasonCrop === c && (
                          <CheckCircle2 className="text-[#10b981] w-5 h-5" />
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-4">
                    <Button
                      onClick={() => {
                        setSeasonalSurvey(false);
                        localStorage.setItem("seasonal_survey_done", "true");
                      }}
                      variant="ghost"
                      className="text-zinc-400 hover:text-white"
                    >
                      Skip for now
                    </Button>
                    <Button
                      onClick={() => setSurveyAnimStep(1)}
                      disabled={!selectedSeasonCrop}
                      className="flex-1 bg-[#10b981] text-black font-bold hover:bg-[#4edea3]"
                    >
                      Sync with Neural Core <Send className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </motion.div>
              )}

              {surveyAnimStep === 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <Bug className="w-16 h-16 text-[#4edea3] animate-spin mb-6" />
                  <h3 className="text-2xl font-mono text-[#4edea3] font-bold tracking-widest animate-pulse">
                    UPDATING NEURAL PROFILE
                  </h3>
                  <p className="text-[#bbcabf] mt-4 font-mono text-sm max-w-sm">
                    Re-calibrating dashboard metrics, optimal irrigation
                    schedules, and dynamic disease threshold vectors for{" "}
                    {selectedSeasonCrop}...
                  </p>
                </motion.div>
              )}

              {surveyAnimStep === 2 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4"
                >
                  <div className="w-20 h-20 bg-[#10b981]/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-[#10b981]">
                    <CheckCircle2 className="w-10 h-10 text-[#4edea3]" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-4">
                    Profile Calibrated
                  </h3>
                  <div className="bg-[#0d1322] border border-[#3c4a42] rounded-xl p-4 text-left mb-8 shadow-inner">
                    <span className="text-xs uppercase text-[#adc6ff] font-bold tracking-wider mb-2 block">
                      Global Krishi Knowledge Base
                    </span>
                    <p className="text-[#bbcabf] text-sm">
                      {selectedSeasonCrop === "Wheat"
                        ? "Global optimal sowing for HD-3086 Wheat in Northern plains is Nov 1st - Nov 15th. Avoid pre-irrigation if soil moisture is above 60%."
                        : selectedSeasonCrop === "Mustard"
                          ? "Pusa Mustard sowing peaks in October. High drought resilience detected in your area, reducing projected water cost by 22%."
                          : "Ideal climatic conditions detected. Ensure primary tillage is completed 15 days prior to sowing date to maximize oxygenation and improve root propagation."}
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      setSeasonalSurvey(false);
                      localStorage.setItem("seasonal_survey_done", "true");
                    }}
                    className="w-full bg-[#0566d9] text-white hover:bg-[#0566d9]/80 font-bold"
                  >
                    Return to Dashboard
                  </Button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AiAdvisor />
    </div>
  );
}
