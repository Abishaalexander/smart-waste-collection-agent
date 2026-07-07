import React, { useState } from "react";
import { Bin } from "../types";
import { 
  Trash2, 
  AlertTriangle, 
  Activity, 
  Clock, 
  RotateCw, 
  CheckCircle2, 
  Sliders, 
  Truck 
} from "lucide-react";

interface DashboardProps {
  bins: Bin[];
  loading: boolean;
  onSimulate: () => void;
  onCollect: (id: string) => void;
  onUpdateLevel: (id: string, level: number) => void;
}

export default function Dashboard({ 
  bins, 
  loading, 
  onSimulate, 
  onCollect, 
  onUpdateLevel 
}: DashboardProps) {
  const [activeSliders, setActiveSliders] = useState<Record<string, boolean>>({});

  // Calculations for Stats
  const totalBins = bins.length;
  const normalBins = bins.filter(b => b.level <= 60).length;
  const nearlyFullBins = bins.filter(b => b.level > 60 && b.level <= 85).length;
  const overflowBins = bins.filter(b => b.level > 85).length;

  const getStatusColor = (status: Bin["status"]) => {
    switch (status) {
      case "Normal":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Nearly Full":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Overflow Risk":
        return "bg-rose-50 text-rose-700 border-rose-200 animate-pulse";
    }
  };

  const getProgressBarColor = (level: number) => {
    if (level > 85) return "bg-rose-500";
    if (level > 60) return "bg-amber-500";
    return "bg-emerald-500";
  };

  const toggleSliderMode = (id: string) => {
    setActiveSliders(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  return (
    <div className="space-y-6">
      {/* Simulation Controls & Title */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-600" />
            Live Bin Telemetry Infrastructure
          </h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold mt-0.5">Metropolitan sensor array readings</p>
        </div>
        <button
          onClick={onSimulate}
          disabled={loading}
          id="btn-simulate-telemetry"
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold rounded-lg text-xs transition-all shadow-xs cursor-pointer uppercase tracking-wider"
        >
          <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Simulate Sensor updates
        </button>
      </div>

      {/* Stat Cards - Sleek Interface style with border-l-4 accents */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Bins */}
        <div id="stat-total" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Bins</p>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold text-slate-800">{totalBins}</span>
            <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-1.5 py-0.5 rounded font-mono">4 ZONES</span>
          </div>
        </div>

        {/* Normal Bins */}
        <div id="stat-normal" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Normal</p>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold text-emerald-600">{normalBins}</span>
            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded font-mono">
              {Math.round((normalBins / totalBins) * 100) || 0}% SYSTEM
            </span>
          </div>
        </div>

        {/* Nearly Full Bins */}
        <div id="stat-nearly-full" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Nearly Full</p>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold text-amber-600">{nearlyFullBins}</span>
            <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-1.5 py-0.5 rounded font-mono">ACTION SOON</span>
          </div>
        </div>

        {/* Overflow Risk Bins */}
        <div id="stat-overflow" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-rose-500">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Overflow Risk</p>
          <div className="flex items-end justify-between">
            <span className="text-3xl font-bold text-rose-600">{overflowBins}</span>
            <span className="text-[10px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded font-mono animate-pulse">IMMEDIATE</span>
          </div>
        </div>
      </div>

      {/* Grid of Waste Bins */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {bins.map((bin) => {
          const isSliderActive = activeSliders[bin.id] || false;

          return (
            <div 
              key={bin.id} 
              id={`bin-card-${bin.id}`}
              className={`bg-white rounded-2xl border p-5 transition-all duration-300 flex flex-col justify-between group ${
                bin.status === "Overflow Risk" 
                  ? "border-rose-300 shadow-md ring-1 ring-rose-100" 
                  : "border-slate-200 shadow-sm hover:shadow-md"
              }`}
            >
              <div>
                {/* Header info */}
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-gray-400 block tracking-wider">{bin.id}</span>
                    <h4 className="text-base font-bold text-gray-800 tracking-tight mt-0.5">{bin.area}</h4>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${getStatusColor(bin.status)}`}>
                    {bin.status}
                  </span>
                </div>

                {/* Progress bar and gauge */}
                <div className="my-4 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-500 font-medium">Fill Capacity</span>
                    <span className="font-bold text-gray-900 font-mono">{bin.level}%</span>
                  </div>
                  
                  <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(bin.level)}`}
                      style={{ width: `${bin.level}%` }}
                    />
                  </div>
                </div>

                {/* Simulated Overrides Slider */}
                {isSliderActive ? (
                  <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 mb-4 animate-fadeIn">
                    <div className="flex justify-between items-center mb-1 text-xs text-gray-500">
                      <span>Simulate Sensor Override</span>
                      <span className="font-bold font-mono text-emerald-700">{bin.level}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={bin.level}
                      onChange={(e) => onUpdateLevel(bin.id, parseInt(e.target.value, 10))}
                      className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                    />
                  </div>
                ) : null}
              </div>

              {/* Card Footer with action and telemetry details */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-2">
                <div className="flex items-center gap-1.5 text-xs text-gray-400 font-mono">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{bin.lastCollected}</span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Slider toggle */}
                  <button
                    onClick={() => toggleSliderMode(bin.id)}
                    title="Manual sensor adjustment override"
                    className={`p-1.5 rounded-md border transition-all cursor-pointer ${
                      isSliderActive 
                        ? "bg-emerald-50 text-emerald-600 border-emerald-200" 
                        : "bg-white text-gray-400 border-gray-200 hover:text-gray-600"
                    }`}
                  >
                    <Sliders className="h-4 w-4" />
                  </button>

                  {/* Dispatch collection */}
                  <button
                    onClick={() => onCollect(bin.id)}
                    id={`btn-collect-${bin.id}`}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      bin.status === "Overflow Risk"
                        ? "bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
                        : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                    }`}
                  >
                    <Truck className="h-3.5 w-3.5" />
                    Dispatch
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
