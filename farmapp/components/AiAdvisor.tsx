"use client";

import React, { useState, useRef, useEffect } from "react";
import { Bot, User, Send, Sparkles, X, Minimize2, Maximize2, Trash2, LogIn } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

interface Message {
  role: "bot" | "user";
  content: string;
  timestamp: Date;
}

const GUEST_LIMIT = 5;

const INITIAL_MESSAGE: Message = {
  role: "bot",
  content: "Namaste! I am Krishi AI, your personal farm assistant. Ask me anything about your crops, soil, weather, market prices, or government schemes!",
  timestamp: new Date(),
};

export default function AiAdvisor() {
  const router = useRouter();
  const [isOpen, setIsOpen]           = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput]             = useState("");
  const [messages, setMessages]       = useState<Message[]>([INITIAL_MESSAGE]);
  const [isLoading, setIsLoading]     = useState(false);
  const [guestCount, setGuestCount]   = useState(0);
  const [isLoggedIn, setIsLoggedIn]   = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsLoggedIn(!!localStorage.getItem("activeFarmerId"));
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const guestLimitReached = !isLoggedIn && guestCount >= GUEST_LIMIT;

  const handleSend = async () => {
    if (!input.trim() || isLoading || guestLimitReached) return;

    const userMsg: Message = { role: "user", content: input.trim(), timestamp: new Date() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setIsLoading(true);

    try {
      const farmerId = typeof window !== "undefined" ? localStorage.getItem("activeFarmerId") : null;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          farmerId,
          messages: updatedMessages.slice(1).map(m => ({ role: m.role, content: m.content }))
        })
      });

      const data = await res.json();

      if (res.status === 429 || data.error === 'GUEST_LIMIT_REACHED') {
        setGuestCount(GUEST_LIMIT);
        setMessages(prev => [...prev, {
          role: "bot",
          content: "You've used all 5 free messages. Login to get unlimited personalized farm advice! 🌱",
          timestamp: new Date()
        }]);
        return;
      }

      if (data.isGuest) {
        setGuestCount(GUEST_LIMIT - (data.remaining ?? 0));
      }

      setMessages(prev => [...prev, {
        role: "bot",
        content: data.response || "I'm having trouble responding right now. Please try again.",
        timestamp: new Date()
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: "bot",
        content: "Connection issue. Please check your internet and try again.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
    if (!isLoggedIn) setGuestCount(0);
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
            <div className="bg-[#242a3a] p-4 flex items-center justify-between border-b border-[#3c4a42]/30 shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-[#4edea3]/20 p-2 rounded-lg">
                  <Sparkles className="w-5 h-5 text-[#4edea3]" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-sm">Krishi AI Advisor</h3>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                      {isLoggedIn ? "Full Access" : `${GUEST_LIMIT - guestCount} free messages left`}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={handleClear} title="Clear chat" className="p-2 hover:bg-white/5 rounded-lg text-zinc-400 hover:text-red-400 transition-colors">
                  <Trash2 size={15} />
                </button>
                <button onClick={() => setIsMinimized(!isMinimized)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400">
                  {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                </button>
                <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-white/5 rounded-lg text-zinc-400">
                  <X size={18} />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-[#3c4a42]">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                          msg.role === "user" ? "bg-[#0566d9]/20" : "bg-[#4edea3]/20"
                        }`}>
                          {msg.role === "user"
                            ? <User size={13} className="text-[#0566d9]" />
                            : <Bot size={13} className="text-[#4edea3]" />
                          }
                        </div>
                        <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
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
                      <div className="bg-[#242a3a] rounded-2xl rounded-tl-none px-4 py-3 border border-white/5">
                        <div className="flex gap-1 items-center">
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce" />
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce [animation-delay:0.2s]" />
                          <span className="w-1.5 h-1.5 bg-[#4edea3] rounded-full animate-bounce [animation-delay:0.4s]" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Guest limit wall */}
                {guestLimitReached ? (
                  <div className="p-4 border-t border-[#3c4a42]/30 bg-[#0d1322] shrink-0">
                    <div className="bg-gradient-to-r from-[#10b981]/10 to-[#0566d9]/10 border border-[#10b981]/30 rounded-xl p-4 text-center">
                      <Sparkles className="w-6 h-6 text-[#4edea3] mx-auto mb-2" />
                      <p className="text-white font-bold text-sm mb-1">Free limit reached</p>
                      <p className="text-zinc-400 text-xs mb-3">Login for unlimited personalized advice based on your farm profile</p>
                      <button
                        onClick={() => router.push('/login')}
                        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#4edea3] to-[#10b981] text-[#002113] font-bold text-sm py-2.5 rounded-xl hover:brightness-110 transition-all"
                      >
                        <LogIn size={15} /> Login for Full Access
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Input */
                  <div className="p-4 bg-[#151b2b] border-t border-[#3c4a42]/30 shrink-0">
                    <div className="relative">
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                        placeholder="Ask about crops, weather, schemes..."
                        className="w-full bg-[#242a3a] border border-[#3c4a42]/50 rounded-xl py-3 pl-4 pr-12 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#4edea3] transition-all"
                      />
                      <button
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="absolute right-2 top-1.5 bottom-1.5 bg-[#4edea3] text-[#0d1322] px-3 rounded-lg hover:bg-[#4edea3]/90 disabled:opacity-40 transition-all"
                      >
                        <Send size={15} />
                      </button>
                    </div>
                    <p className="text-[10px] text-zinc-600 text-center mt-2">
                      {isLoggedIn ? "Powered by Krishi AI · Context-aware" : `${GUEST_LIMIT - guestCount} of ${GUEST_LIMIT} free messages remaining`}
                    </p>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
