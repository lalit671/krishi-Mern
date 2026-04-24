"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bot, User, Send, Sparkles, X, Minimize2, Maximize2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { authFetch } from "@/lib/api";

interface Message {
  role: "bot" | "user";
  content: string;
  timestamp: Date;
}

export default function AiAdvisor() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      content: "Namaste! I am your Krishi AI Assistant. How can I help you with your crops today?",
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: input, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await authFetch("/api/ai/advisor", {
        method: "POST",
        body: JSON.stringify({ prompt: input }),
      });
      const data = await res.json();
      
      const botMsg: Message = {
        role: "bot",
        content: data.response || "I'm processing your request. Based on typical patterns, I recommend checking your soil moisture levels after the recent heatwave.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: "Apologies, I'm having trouble connecting to the field sensors. Please try again in a moment.", timestamp: new Date() },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Trigger Button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-8 right-8 z-[9999] bg-gradient-to-r from-[#4edea3] to-[#0566d9] p-4 rounded-full shadow-[0_0_30px_rgba(78,222,163,0.4)] hover:scale-110 transition-transform group"
        >
          <Bot className="text-white w-8 h-8 group-hover:rotate-12 transition-transform" />
          <span className="absolute -top-1 -right-1 bg-red-500 w-3 h-3 rounded-full border-2 border-[#0d1322]" />
        </motion.button>
      )}

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className={`fixed right-8 z-[9999] bg-[#151b2b] border border-[#3c4a42]/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
              isMinimized ? "bottom-8 w-72 h-14" : "bottom-8 w-[400px] h-[600px]"
            }`}
          >
            {/* Header */}
            <div className="bg-[#242a3a] p-4 flex items-center justify-between border-b border-[#3c4a42]/30">
              <div className="flex items-center gap-3">
                <div className="bg-[#4edea3]/20 p-2 rounded-lg">
                  <Sparkles className="w-5 h-5 text-[#4edea3]" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Agri-Advisor AI</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Online</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-2 hover:bg-white/5 rounded-lg text-zinc-400"
                >
                  {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-lg text-zinc-400"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div 
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-[#3c4a42]"
                >
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                          msg.role === "user" ? "bg-[#0566d9]/20" : "bg-[#4edea3]/20"
                        }`}>
                          {msg.role === "user" ? <User size={14} className="text-[#0566d9]" /> : <Bot size={14} className="text-[#4edea3]" />}
                        </div>
                        <div className={`rounded-2xl p-3 text-sm leading-relaxed ${
                          msg.role === "user" 
                            ? "bg-[#0566d9] text-white rounded-tr-none shadow-lg" 
                            : "bg-[#242a3a] text-zinc-300 rounded-tl-none border border-white/5"
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-[#242a3a] rounded-2xl rounded-tl-none p-3 border border-white/5">
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce" />
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce [animation-delay:0.2s]" />
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce [animation-delay:0.4s]" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input */}
                <div className="p-4 bg-[#151b2b] border-t border-[#3c4a42]/30">
                  <div className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSend()}
                      placeholder="Ask about crops, weather, or soil..."
                      className="w-full bg-[#242a3a] border border-[#3c4a42]/50 rounded-xl py-3 pl-4 pr-12 text-sm text-white focus:outline-none focus:border-[#4edea3] transition-all"
                    />
                    <button
                      onClick={handleSend}
                      disabled={isLoading || !input.trim()}
                      className="absolute right-2 top-1.5 bottom-1.5 bg-[#4edea3] text-[#0d1322] p-2 rounded-lg hover:bg-[#4edea3]/90 disabled:opacity-50 transition-all"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
