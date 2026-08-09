"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface ChatCopilotProps {
  messages: { role: "user" | "ai"; text: string }[];
  onSend: (message: string) => void;
}

const SUGGESTIONS = [
  "What's the traffic status?",
  "Any flood risks?",
  "How many reroutes?",
  "Fleet overview",
  "Emission savings?",
  "System status",
];

export default function ChatCopilot({ messages, onSend }: ChatCopilotProps) {
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Toggle Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 rounded-full w-14 h-14 flex items-center justify-center"
        style={{
          background: "linear-gradient(135deg, #6366f1, #06b6d4)",
          boxShadow: "0 4px 24px rgba(99,102,241,0.4)",
          border: "none",
          cursor: "pointer",
          fontSize: "24px",
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        {isOpen ? "✕" : <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800 }}>AI</span>}
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-24 right-6 z-50 glass-card-static flex flex-col"
            style={{
              width: "380px",
              height: "500px",
              background: "rgba(10, 14, 26, 0.95)",
              border: "1px solid rgba(99, 102, 241, 0.2)",
            }}
          >
            {/* Header */}
            <div
              className="p-4 flex items-center gap-3"
              style={{
                borderBottom: "1px solid rgba(99,102,241,0.12)",
                background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(6,182,212,0.05))",
                borderRadius: "16px 16px 0 0",
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, #6366f1, #06b6d4)",
                  fontSize: "18px",
                }}
              >
                <span style={{ fontFamily: "var(--font-heading)", fontWeight: 800, color: "white" }}>NR</span>
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)" }}>
                  NEUROROUTE Copilot
                </div>
                <div style={{ fontSize: "11px", color: "var(--accent-emerald)" }}>
                  ● Online — AI-powered assistant
                </div>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 p-4 flex flex-col gap-3 overflow-y-auto">
              {/* Welcome */}
              {messages.length === 0 && (
                <div className="flex flex-col gap-3">
                  <div className="chat-bubble ai">
                    <span style={{ fontWeight: 800, marginRight: "4px" }}>NR:</span> I&apos;m your NEUROROUTE AI Copilot. Ask me about traffic, routes, fleet status, weather impact, or any logistics query.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => onSend(s)}
                        className="btn-outline"
                        style={{ fontSize: "11px", padding: "5px 10px" }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <AnimatePresence>
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    className={`chat-bubble ${msg.role === "user" ? "user" : "ai"}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {msg.text}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Input */}
            <div
              className="p-3 flex gap-2"
              style={{
                borderTop: "1px solid rgba(99,102,241,0.12)",
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about traffic, routes, fleet..."
                className="flex-1 rounded-xl px-4 py-2.5"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(99,102,241,0.15)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
              <button
                onClick={handleSend}
                className="btn-glow px-4"
                style={{ fontSize: "14px", borderRadius: "12px", padding: "8px 16px" }}
              >
                ➤
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
