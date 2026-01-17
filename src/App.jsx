import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

export default function App() {
  const [bounce, setBounce] = useState(false);
  const [stickers, setStickers] = useState([]);
  const [plantHeight, setPlantHeight] = useState(10);
  const [lastWatered, setLastWatered] = useState(0);
  const [bgGradient, setBgGradient] = useState('linear-gradient(to top, #fff0f5, #fff0f5)');

  // Mood Configs
  const MOODS = {
    happy: { color: '#fef3c7', top: '#fcd34d', label: '☀️' }, // Warm Yellow
    calm: { color: '#e0f2fe', top: '#7dd3fc', label: '☁️' },  // Soft Blue
    gloomy: { color: '#f3e8ff', top: '#d8b4fe', label: '🌧️' }, // Purple
    angry: { color: '#ffe4e6', top: '#fda4af', label: '⚡' },  // Red/Pink
  };

  const EMOJIS = ['🌸', '✨', '🍄', '🍡', '🍵', '🐱', '💖', '⭐', '🍓', '🎀'];

  useEffect(() => {
    // 1. Fetch initial data
    const fetchData = async () => {
      const { data: sData } = await supabase.from('stickers').select('*').limit(50);
      if (sData) setStickers(sData);

      const { data: gData } = await supabase.from('garden').select('height').eq('id', 1).single();
      if (gData) setPlantHeight(gData.height);

      updateWeather();
    };
    fetchData();

    // 2. Subscribe to EVERYTHING
    const channel = supabase
      .channel('uwu-updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'stickers' }, (payload) => {
        setStickers((prev) => [payload.new, ...prev].slice(0, 50));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'garden' }, (payload) => {
        setPlantHeight(payload.new.height);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'moods' }, () => {
        // When a new mood comes in, recalculate the weather
        updateWeather();
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const updateWeather = async () => {
    const { data } = await supabase.from('moods').select('vote').order('created_at', { ascending: false }).limit(20);
    if (!data || data.length === 0) return;

    // Calculate dominant mood
    const counts = data.reduce((acc, curr) => {
      acc[curr.vote] = (acc[curr.vote] || 0) + 1;
      return acc;
    }, {});
    
    const dominant = Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
    const theme = MOODS[dominant];
    
    // Smooth transition
    setBgGradient(`linear-gradient(to top, ${theme.color}, ${theme.top})`);
  };

  const handleVote = async (mood) => {
    await supabase.from('moods').insert([{ vote: mood }]);
    // Optimistic update handled by subscription or visual feedback could go here
  };

  const handleBoop = (e) => {
    e.stopPropagation();
    setBounce(true);
    setTimeout(() => setBounce(false), 500);
  };

  const handlePlaceSticker = async (e) => {
    // Only place sticker if clicking "sky" (not UI elements)
    if (e.target.closest('button')) return;

    const x = (e.clientX / window.innerWidth) * 100;
    const y = (e.clientY / window.innerHeight) * 100;
    const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    const tempSticker = { id: Date.now(), x, y, emoji };
    setStickers((prev) => [tempSticker, ...prev].slice(0, 50));
    await supabase.from('stickers').insert([{ x, y, emoji }]);
  };

  const waterPlant = async (e) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastWatered < 5000) return; 

    setLastWatered(now);
    const newHeight = plantHeight + 2;
    setPlantHeight(newHeight); 

    await supabase.rpc('increment_garden_height', { amount: 2 });
  };

  return (
    <div 
      onClick={handlePlaceSticker}
      className="min-h-screen flex flex-col items-center justify-center select-none overflow-hidden relative cursor-crosshair transition-[background-image] duration-[3000ms] ease-in-out"
      style={{ backgroundImage: bgGradient }}
    >
      
      {/* Weather Widget (Top Left) */}
      <div className="absolute top-10 left-10 z-30 flex flex-col gap-2">
        <span className="text-[10px] text-[#8a5a5a] font-bold uppercase opacity-40 tracking-widest pl-1">
          Vibe Check
        </span>
        <div className="bg-white/40 backdrop-blur-sm p-2 rounded-2xl flex gap-2 shadow-sm">
          {Object.keys(MOODS).map((m) => (
            <button
              key={m}
              onClick={(e) => { e.stopPropagation(); handleVote(m); }}
              className="w-8 h-8 rounded-full hover:bg-white/80 flex items-center justify-center transition-all hover:scale-110 active:scale-90"
              title={m}
            >
              {MOODS[m].label}
            </button>
          ))}
        </div>
      </div>

      {/* Stickers Layer */}
      {stickers.map((s) => (
        <div
          key={s.id}
          className="absolute text-2xl animate-pop-in pointer-events-none opacity-80"
          style={{ left: `${s.x}%`, top: `${s.y}%`, transform: 'translate(-50%, -50%)' }}
        >
          {s.emoji}
        </div>
      ))}

      {/* The Blob */}
      <div 
        onClick={handleBoop}
        className={`
          relative z-10
          w-64 h-64 bg-[#ffb7b2] rounded-[40%_60%_70%_30%/40%_50%_60%_50%] 
          shadow-[0_20px_40px_rgba(255,183,178,0.4)]
          flex items-center justify-center
          cursor-pointer transition-all duration-500
          ${bounce ? 'scale-110 rotate-3' : 'hover:scale-105'}
          animate-blob
        `}
      >
        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-8">
            <div className="w-4 h-4 bg-[#8a5a5a] rounded-full animate-blink"></div>
            <div className="w-4 h-4 bg-[#8a5a5a] rounded-full animate-blink"></div>
          </div>
          <div className={`w-8 h-4 border-b-4 border-[#8a5a5a] rounded-full transition-all ${bounce ? 'h-6 border-b-8' : ''}`}></div>
        </div>
      </div>

      <h1 className="mt-12 text-[#8a5a5a] font-bold text-2xl tracking-wide opacity-50 lowercase z-10 pointer-events-none">
        {bounce ? 'uwu' : 'poke me'}
      </h1>

      {/* The Garden (Bottom Right) */}
      <div className="absolute bottom-10 right-10 z-20 flex flex-col items-center gap-4">
        <div className="relative flex flex-col items-center justify-end h-64 w-32 pb-4 pointer-events-none">
          {/* The Plant */}
          <div 
            className="w-4 bg-green-400 rounded-full transition-all duration-1000 ease-out relative"
            style={{ height: `${Math.min(plantHeight, 200)}px` }}
          >
            <div className="absolute top-0 -left-4 text-2xl animate-bounce">🍃</div>
            <div className="absolute top-1/2 -right-4 text-2xl animate-bounce [animation-delay:0.5s]">🍃</div>
          </div>
          {/* The Pot */}
          <div className="w-16 h-12 bg-[#8a5a5a]/20 border-4 border-[#8a5a5a]/40 rounded-b-xl rounded-t-sm" />
        </div>

        <button 
          onClick={waterPlant}
          className="bg-white/80 hover:bg-white p-4 rounded-full shadow-lg hover:scale-110 active:scale-90 transition-all text-2xl"
        >
          {Date.now() - lastWatered < 5000 ? '✨' : '💧'}
        </button>
        <span className="text-[10px] text-[#8a5a5a] font-bold uppercase opacity-40 tracking-widest">
          Sprout: {plantHeight}mm
        </span>
      </div>

    </div>
  );
}
