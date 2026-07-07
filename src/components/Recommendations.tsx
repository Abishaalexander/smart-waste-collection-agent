import React from "react";
import { AIRecommendation } from "../types";
import { Sparkles, ArrowRight, Truck, CheckCircle2, ShieldAlert } from "lucide-react";

interface RecommendationsProps {
  recommendations: AIRecommendation[];
  loading: boolean;
  onRefresh: () => void;
  onCollect: (id: string) => void;
}

export default function Recommendations({ 
  recommendations, 
  loading, 
  onRefresh, 
  onCollect 
}: RecommendationsProps) {
  
  const getPriorityBadgeColor = (priority: AIRecommendation["priority"]) => {
    switch (priority) {
      case "High":
        return "bg-rose-500/10 text-rose-700 border-rose-200/50";
      case "Medium":
        return "bg-amber-500/10 text-amber-700 border-amber-200/50";
      case "Low":
        return "bg-emerald-500/10 text-emerald-700 border-emerald-200/50";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex justify-between items-center bg-emerald-950 p-6 rounded-xl border border-emerald-900 shadow-sm text-white">
        <div className="space-y-1">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400 animate-pulse" />
            AI Smart Dispatch & Routing Planner
          </h2>
          <p className="text-emerald-200/85 text-sm max-w-2xl">
            Powered by Gemini to construct logical routing priorities, predictive collections, and natural alert summaries from sensor payloads.
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={loading}
          id="btn-recalculate-recommendations"
          className="bg-white hover:bg-emerald-50 text-emerald-900 font-bold px-4 py-2 rounded-lg text-sm transition-all shadow-xs disabled:opacity-50 flex items-center gap-2 cursor-pointer"
        >
          {loading ? (
            <div className="h-4 w-4 border-2 border-emerald-900 border-t-transparent rounded-full animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Recalculate AI Routes
        </button>
      </div>

      {/* Main List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="h-10 w-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Gemini is formulating dispatch priorities...</p>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100 p-8 text-center flex flex-col items-center max-w-2xl mx-auto shadow-2xs">
          <div className="p-4 bg-emerald-100 text-emerald-700 rounded-full mb-4">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h3 className="text-lg font-bold text-emerald-900 mb-1">Optimal Waste Management State</h3>
          <p className="text-emerald-700 text-xs uppercase tracking-wider font-bold mb-3">All nodes operating securely</p>
          <p className="text-slate-600 text-sm max-w-md leading-relaxed">
            All waste stations are currently operating under safety guidelines (below 60%). No immediate collection routing plans or warnings have been issued. Awesome job!
          </p>
          <p className="text-xs text-emerald-600/80 mt-4 bg-white px-3 py-1.5 rounded-lg border border-emerald-100/60 font-medium">
            Try adjusting sliders or triggering simulated fluctuations on the dashboard to test AI alert triggers.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <div 
              key={rec.binId}
              className={`bg-white p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${
                rec.priority === "High" 
                  ? "border-rose-300 shadow-md ring-1 ring-rose-50" 
                  : "border-slate-200 shadow-sm hover:shadow-md"
              }`}
            >
              <div>
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">{rec.binId}</span>
                    <span className="h-1 w-1 bg-slate-300 rounded-full" />
                    <span className="text-xs font-semibold text-slate-500">{rec.area}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-md border ${getPriorityBadgeColor(rec.priority)}`}>
                    {rec.priority} Priority
                  </span>
                </div>

                <div className="flex items-start gap-3 my-4">
                  <div className={`p-2 rounded-lg mt-0.5 shrink-0 ${
                    rec.priority === "High" ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
                  }`}>
                    {rec.priority === "High" ? <ShieldAlert className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Recommended Dispatch Instruction</h4>
                    <p className="text-slate-700 text-sm italic mt-1 leading-relaxed font-medium">
                      "{rec.recommendation}"
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between mt-4">
                <div className="text-xs text-slate-500 font-medium">
                  Current level: <span className="font-bold font-mono text-slate-800">{rec.level}%</span>
                </div>
                
                <button
                  onClick={() => onCollect(rec.binId)}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-xs cursor-pointer uppercase tracking-wider"
                >
                  <Truck className="h-3.5 w-3.5" />
                  Dispatch Collect
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
