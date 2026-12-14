import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import { 
  Sparkles, 
  X, 
  Send, 
  Bot, 
  User, 
  MessageSquare, 
  Target, 
  Briefcase, 
  FileText, 
  PlayCircle,
  Minimize2
} from 'lucide-react';

export default function AICareerCoach() {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'coach',
      text: "👋 Hi! I'm your AI Career Coach. How can I help accelerate your job search today?",
      chips: [
        'Improve my ATS score',
        'Find top React jobs',
        'Draft a cover letter',
        'Prepare for Google interview',
      ],
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = async (userText) => {
    const textToSend = userText || input;
    if (!textToSend.trim()) return;

    const userMessage = { sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMessage]);
    if (!userText) setInput('');
    setLoading(true);

    try {
      const res = await axiosClient.post('/feedback/coach', { prompt: textToSend });
      const botText = res.data?.response || res.data?.message || "I'm here to help with your job search!";
      setMessages((prev) => [...prev, { sender: 'coach', text: botText }]);
    } catch (err) {
      console.error('Career Coach API error:', err);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'coach',
          text: 'Coach is temporarily unavailable, please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (chipText) => {
    handleSend(chipText);
  };

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 max-w-[calc(100vw-24px)]">
      
      {/* Closed Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-full bg-[#0B2E22] text-white border-3 border-[#C6F432] shadow-xl hover:scale-105 transition-all flex items-center space-x-2 group"
          title="Open AI Career Coach Assistant"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#C6F432] text-[#0B2E22] flex items-center justify-center font-black animate-pulse">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <span className="text-xs font-black font-serif-headline pr-1">
            AI Career Coach
          </span>
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
        </button>
      )}

      {/* Expanded Interactive Chat Panel */}
      {isOpen && (
        <div className="w-[calc(100vw-24px)] sm:w-[380px] max-w-[380px] h-[480px] max-h-[82vh] bg-white border border-[#0B2E22]/12 rounded-3xl shadow-2xl flex flex-col justify-between overflow-hidden animate-fadeIn font-sans-body">
          
          {/* Header */}
          <div className="bg-[#0B2E22] text-white p-4 flex items-center justify-between border-b border-[#FAFAF7]/10">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#C6F432] text-[#0B2E22] flex items-center justify-center font-bold">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black font-serif-headline text-white">
                  AI Career Coach
                </h3>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                  <span>Online • Career Assistant</span>
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-white/80 hover:text-white rounded-lg hover:bg-white/10"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#0B2E22] text-white font-bold rounded-tr-none'
                      : 'bg-[#FAFAF7] border border-[#0B2E22]/20 text-[#0B2E22] font-medium rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Prompt Chip Suggestions */}
                {msg.chips && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {msg.chips.map((chip, cIdx) => (
                      <button
                        key={cIdx}
                        onClick={() => handleChipClick(chip)}
                        className="px-2.5 py-1 rounded-xl bg-white border border-[#0B2E22]/30 hover:border-[#0B2E22] text-[10px] font-bold text-[#0B2E22] hover:bg-[#FAFAF7] transition-all"
                      >
                        ⚡ {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center space-x-2 text-xs font-bold text-[#0B2E22]/60 p-2">
                <Sparkles className="w-3.5 h-3.5 text-[#C6F432] animate-spin" />
                <span>Coach is thinking...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-[#FAFAF7] border-t border-[#0B2E22]/15 flex items-center space-x-2"
          >
            <input
              type="text"
              placeholder="Ask your AI Career Coach..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-[#0B2E22]/20 text-xs font-bold text-[#0B2E22] focus:outline-none focus:border-[#0B2E22] bg-white"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2 rounded-xl bg-[#0B2E22] text-[#C6F432] disabled:opacity-40 transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
}
