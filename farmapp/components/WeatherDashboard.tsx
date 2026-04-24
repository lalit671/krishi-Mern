import React, { useState, useEffect } from 'react';
import { Cloud, Droplets, Wind, Thermometer, Sun, CloudRain, Search, Eye } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function WeatherDashboard() {
  const [query, setQuery] = useState('');
  const [searchQuery, setSearchQuery] = useState('India');
  const [weatherData, setWeatherData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = async (location: string) => {
    setLoading(true);
    setError(null);
    try {
      const API_KEY = process.env.NEXT_PUBLIC_VISUAL_CROSSING_API_KEY;
      if (!API_KEY) throw new Error("Weather API Key Missing");
      
      const response = await fetch(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}?unitGroup=metric&key=${API_KEY}&contentType=json`);
      if (!response.ok) {
        throw new Error('Location not found or API limits reached.');
      }
      const data = await response.json();
      setWeatherData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(searchQuery);
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      setSearchQuery(query);
    }
  };

  const getWeatherIcon = (iconStr: string, size = 48) => {
    if (!iconStr) return <Cloud size={size} />;
    if (iconStr.includes('clear') || iconStr.includes('sun')) return <Sun size={size} className="text-[#fbbf24]" />;
    if (iconStr.includes('rain')) return <CloudRain size={size} className="text-[#60a5fa]" />;
    return <Cloud size={size} className="text-[#e2e8f0]" />;
  };

  return (
    <div className="w-full flex flex-col gap-8">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-white mb-2 flex justify-center items-center gap-3">
          <CloudRain className="text-[#4edea3] w-8 h-8" /> Advanced Weather Matrix
        </h2>
        <p className="text-[#bbcabf] text-lg">Integrated Atmospheric & Soil Alignment Panel</p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-4 max-w-2xl mx-auto w-full relative">
        <input 
          type="text" 
          placeholder="Search location (e.g. Pune, California, Tokyo)" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 bg-[#151b2b] border border-[#3c4a42] rounded-full px-6 py-4 text-white focus:outline-none focus:border-[#4edea3] shadow-lg"
        />
        <Button type="submit" className="absolute right-2 top-2 bottom-2 rounded-full px-6 bg-[#0566d9] text-white font-bold hover:bg-[#0566d9]/80 shadow-lg">
          <Search className="w-4 h-4 mr-2" /> Global Scan
        </Button>
      </form>

      {loading && (
        <div className="flex flex-col items-center justify-center p-20">
          <div className="w-12 h-12 border-4 border-[#4edea3]/20 border-t-[#4edea3] rounded-full animate-spin mb-4" />
          <p className="text-[#4edea3] animate-pulse">Syncing satellite telemetry...</p>
        </div>
      )}

      {error && (
        <div className="bg-[#93000a]/20 border border-[#ffb4ab]/30 p-8 rounded-2xl text-center">
          <p className="text-[#ffb4ab] font-bold">{error}</p>
        </div>
      )}

      {!loading && !error && weatherData && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Current Large Panel */}
            <Card className="bg-[#151b2b] border-[#3c4a42]/60 overflow-hidden relative shadow-[0_0_40px_rgba(5,102,217,0.1)]">
              <div className="absolute top-0 w-full h-2 bg-gradient-to-r from-[#4edea3] to-[#0566d9]" />
              <CardContent className="p-8 flex flex-col items-center text-center justify-center h-full">
                <h2 className="text-2xl font-bold text-white mb-2">{weatherData.resolvedAddress}</h2>
                <p className="text-xl text-[#bbcabf] mb-8 capitalize">{weatherData.days[0].conditions}</p>
                
                <div className="mb-8 drop-shadow-[0_0_20px_rgba(255,255,255,0.2)]">
                  {getWeatherIcon(weatherData.currentConditions?.icon || weatherData.days[0].icon, 120)}
                </div>
                
                <div className="text-7xl font-mono font-bold text-white mb-4">
                  {Math.round(weatherData.days[0].temp)}°<span className="text-4xl text-zinc-500">C</span>
                </div>
                <div className="inline-flex items-center gap-2 bg-[#242a3a] px-4 py-2 rounded-full border border-[#3c4a42]">
                  <span className="text-[#bbcabf]">Feels like</span>
                  <span className="text-white font-bold">{Math.round(weatherData.days[0].feelslike)}°C</span>
                </div>
              </CardContent>
            </Card>

            {/* Current Details */}
            <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-4">
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><Thermometer className="w-4 h-4 text-orange-400"/> Max / Min</div>
                  <div className="text-3xl font-mono text-white">{Math.round(weatherData.days[0].tempmax)}° <span className="text-zinc-500">/ {Math.round(weatherData.days[0].tempmin)}°</span></div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><Droplets className="w-4 h-4 text-blue-400"/> Humidity</div>
                  <div className="text-3xl font-mono text-white">{Math.round(weatherData.days[0].humidity)}%</div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><Wind className="w-4 h-4 text-emerald-400"/> Wind</div>
                  <div className="text-3xl font-mono text-white">{Math.round(weatherData.days[0].windspeed)} <span className="text-lg text-zinc-500">km/h</span></div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><CloudRain className="w-4 h-4 text-indigo-400"/> Precip Prob</div>
                  <div className="text-3xl font-mono text-white">{weatherData.days[0].precipprob}%</div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><Eye className="w-4 h-4 text-purple-400"/> Visibility</div>
                  <div className="text-3xl font-mono text-white">{weatherData.days[0].visibility} <span className="text-lg text-zinc-500">km</span></div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors">
                <CardContent className="p-6">
                  <div className="text-[#bbcabf] text-sm uppercase tracking-widest mb-3 flex items-center gap-2"><Sun className="w-4 h-4 text-yellow-400"/> UV Index</div>
                  <div className="text-3xl font-mono text-white">{weatherData.days[0].uvindex}</div>
                </CardContent>
              </Card>
              <Card className="bg-[#151b2b] border-[#3c4a42]/60 hover:bg-[#242a3a] transition-colors md:col-span-3">
                <CardContent className="p-6">
                  <p className="text-xl text-[#4edea3] font-medium leading-relaxed italic">"{weatherData.description}"</p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* 15-Day Forecast */}
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white mb-6">15-Day AI Projection</h3>
            <div className="flex gap-4 overflow-x-auto pb-4 scroller-hide">
              {weatherData.days.slice(1).map((day: any, index: number) => {
                const date = new Date(day.datetime);
                const dayName = index === 0 ? 'Tomorrow' : date.toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <div key={index} className="min-w-[140px] bg-[#151b2b] border border-[#3c4a42]/60 rounded-2xl p-6 flex flex-col items-center gap-4 hover:border-[#4edea3]/50 hover:bg-[#242a3a] transition-all">
                    <div className="font-bold text-[#bbcabf] uppercase tracking-wider">{dayName}</div>
                    <div>{getWeatherIcon(day.icon, 40)}</div>
                    <div className="text-xl font-mono text-white pt-2 border-t border-[#3c4a42]/50 w-full text-center">
                      {Math.round(day.tempmax)}° <span className="text-zinc-500">/ {Math.round(day.tempmin)}°</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
