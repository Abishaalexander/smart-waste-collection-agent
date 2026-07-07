import React, { useState, useEffect } from "react";
import { Bin, Message, AIRecommendation } from "./types";
import Dashboard from "./components/Dashboard";
import ChatBot from "./components/ChatBot";
import Recommendations from "./components/Recommendations";
import { 
  Activity, 
  Sparkles, 
  LayoutDashboard, 
  Bot, 
  MapPin, 
  Radio 
} from "lucide-react";

export default function App() {
  const [bins, setBins] = useState<Bin[]>([]);
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [chatMessages, setChatMessages] = useState<Message[]>([
    {
      id: "welcome-msg",
      sender: "agent",
      text: "Hello! I am your AI Smart Waste Agent. 🟢 I monitor 10 smart bin sensor nodes across the city in real-time.\n\nBins exceeding **85%** are classified as high **Overflow Risk**.\n\nYou can ask me questions about current statuses, see summaries, or request optimal dispatch schedules!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [activeTab, setActiveTab] = useState<"dashboard" | "recommendations">("dashboard");
  const [loadingBins, setLoadingBins] = useState(false);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);

  // Fetch Bins status on mount
  useEffect(() => {
    fetchBins();
  }, []);

  // Fetch Recommendations when bins change or on tab activation
  useEffect(() => {
    fetchRecommendations();
  }, [bins.map(b => b.level).join(",")]); // Recalculate if levels change

  const fetchBins = async () => {
    setLoadingBins(true);
    try {
      const response = await fetch("/api/bins");
      const data = await response.json();
      setBins(data);
    } catch (err) {
      console.error("Failed to fetch bins telemetry:", err);
    } finally {
      setLoadingBins(false);
    }
  };

  const fetchRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const response = await fetch("/api/recommendations");
      const data = await response.json();
      setRecommendations(data);
    } catch (err) {
      console.error("Failed to fetch smart dispatch suggestions:", err);
    } finally {
      setLoadingRecs(false);
    }
  };

  // Simulates sensor updates across the whole city grid
  const handleSimulate = async () => {
    setLoadingBins(true);
    try {
      const response = await fetch("/api/bins/simulate", { method: "POST" });
      const data = await response.json();
      setBins(data);
      
      // Auto-notify in chatbot
      const alertMsg: Message = {
        id: `simulate-${Date.now()}`,
        sender: "agent",
        text: "🔄 **Telemetry update triggered!** Sensor values shifted globally. I've re-indexed the health state and updated the Smart Routing Planner recommendations.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, alertMsg]);
    } catch (err) {
      console.error("Simulation failure:", err);
    } finally {
      setLoadingBins(false);
    }
  };

  // Dispatches a truck to clean a bin instantly
  const handleCollect = async (id: string) => {
    try {
      const response = await fetch("/api/bins/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      const updatedBins = await response.json();
      setBins(updatedBins);

      // Add feedback to chat logs
      const dispatchMsg: Message = {
        id: `collect-log-${Date.now()}`,
        sender: "agent",
        text: `🚛 **Collection Truck Dispatched!** Container **${id}** is emptied and reset to 0% capacity. Telemetry reports normal status.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, dispatchMsg]);
    } catch (err) {
      console.error("Collection dispatch failure:", err);
    }
  };

  // Handles updating level of bin manually (sliders)
  const handleUpdateLevel = async (id: string, level: number) => {
    try {
      const response = await fetch("/api/bins/update-level", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, level })
      });
      const updatedBins = await response.json();
      setBins(updatedBins);
    } catch (err) {
      console.error("Manual override level failure:", err);
    }
  };

  // Handles Chat submissions
  const handleSendMessage = async (text: string) => {
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setChatMessages(prev => [...prev, userMsg]);
    setLoadingChat(true);

    try {
      // Pass the message and previous conversation history as context
      const historyContext = chatMessages.slice(-8); // send last 8 messages for memory
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: historyContext
        })
      });
      const data = await response.json();

      const agentMsg: Message = {
        id: `agent-${Date.now()}`,
        sender: "agent",
        text: data.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, agentMsg]);
    } catch (err) {
      console.error("Chat agent query failure:", err);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleClearHistory = () => {
    setChatMessages([
      {
        id: "welcome-msg-reset",
        sender: "agent",
        text: "Log reset. I'm ready for new telemetry queries! Ask me anything about the monitored bin nodes.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // Count active overflow alerts to show on the Recommendations Tab badge
  const warningCount = bins.filter(b => b.level > 60).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      {/* Top Banner Header - Sleek Interface style */}
      <header className="bg-white border-b border-emerald-100 py-4 px-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0 sticky top-0 z-50 shadow-xs">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold text-xl shadow-xs">
            S
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">SmartWaste AI Agent</h1>
            <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Google AI Agent Builder Series</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-xs font-medium text-emerald-700">Gemini Engine Online</span>
          </div>
          <div className="text-xs text-slate-400 font-mono hidden sm:block">
            Zone: <span className="text-emerald-700 font-bold">Metropolitan 4</span>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Tabs Panel (Dashboard or Recommendations) */}
        <div className="lg:col-span-2 space-y-6 flex flex-col">
          {/* Tab Selection */}
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm shrink-0">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-slate-50 text-emerald-800 border border-slate-100 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LayoutDashboard className="h-4 w-4 text-slate-500" />
              Sensor Grid View
            </button>
            
            <button
              onClick={() => setActiveTab("recommendations")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all relative cursor-pointer ${
                activeTab === "recommendations"
                  ? "bg-slate-50 text-emerald-800 border border-slate-100 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Sparkles className="h-4 w-4 text-slate-500" />
              AI Route Recommendations
              {warningCount > 0 && (
                <span className="absolute -top-1.5 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs">
                  {warningCount}
                </span>
              )}
            </button>
          </div>

          {/* Active Tab Screen */}
          <div className="flex-1">
            {activeTab === "dashboard" ? (
              <Dashboard 
                bins={bins}
                loading={loadingBins}
                onSimulate={handleSimulate}
                onCollect={handleCollect}
                onUpdateLevel={handleUpdateLevel}
              />
            ) : (
              <Recommendations 
                recommendations={recommendations}
                loading={loadingRecs}
                onRefresh={fetchRecommendations}
                onCollect={handleCollect}
              />
            )}
          </div>
        </div>

        {/* Right Side: Gemini Chat Assistant Panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <ChatBot 
              messages={chatMessages}
              loading={loadingChat}
              onSendMessage={handleSendMessage}
              onClearHistory={handleClearHistory}
            />
          </div>
        </div>

      </main>

      {/* Elegant minimalist footer */}
      <footer className="bg-white border-t border-slate-200/80 py-4 px-6 mt-12 text-center text-xs text-slate-400 font-medium shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>Google AI Agent Builder Series • Demonstration Blueprint</span>
          <span className="font-mono text-[10px]">Active Node Ingress Port: 3000 | Powered by Gemini 3.5 Flash</span>
        </div>
      </footer>
    </div>
  );
}
