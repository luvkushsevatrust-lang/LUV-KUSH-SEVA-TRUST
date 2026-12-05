import React, { useState, useRef, useEffect } from 'react';
import { useTrust } from '../context/TrustContext';
import {
  MessageCircle,
  X,
  Send,
  RotateCcw,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Phone,
  Loader2,
} from 'lucide-react';

interface SuggestedAction {
  labelHi: string;
  labelEn: string;
  pageId: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  actions?: SuggestedAction[];
  isError?: boolean;
  retryPrompt?: string;
}

const QUICK_QUESTIONS_HI = [
  'ट्रस्ट की प्रमुख सेवाएं क्या हैं?',
  'ऑनलाइन दान कैसे करें और रसीद कैसे मिलेगी?',
  'कन्या विवाह सहायता के लिए आवेदन कैसे करें?',
  'अनाथालय व वृद्धाश्रम के प्रवेश नियम क्या हैं?',
  'ट्रस्ट का पता और हेल्पलाइन नंबर बताएं',
];

const QUICK_QUESTIONS_EN = [
  'What services does Luv Kush Seva Trust offer?',
  'How can I donate online and get a receipt?',
  'How to apply for Kanya Vivah assistance?',
  'Orphanage & Old Age Home admission rules?',
  'What is the Trust address and helpline?',
];

const WELCOME_HI =
  'नमस्ते! मैं लव कुश सेवा ट्रस्ट का सहायक हूँ। आप मुझसे ट्रस्ट की सेवाओं, अनाथालय व वृद्धाश्रम प्रवेश नियम, कन्या विवाह सहायता, ऑनलाइन दान, सदस्यता, ID कार्ड या संपर्क जानकारी के बारे में कुछ भी पूछ सकते हैं।';

const WELCOME_EN =
  'Namaste! I am the Luv Kush Seva Trust Help Assistant. Ask me anything about our services, Orphanage & Old Age Home admission rules, Kanya Vivah assistance, online donations, membership, ID cards, or contact details.';

export const TrustChatbot: React.FC = () => {
  const { language, setCurrentPage, activeReceipt, activeIdCard, settings } = useTrust();
  const isEn = language === 'en';

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: isEn ? WELCOME_EN : WELCOME_HI,
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Sync welcome greeting language when chat hasn't started yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [{ id: 'welcome', role: 'model', text: isEn ? WELCOME_EN : WELCOME_HI }];
      }
      return prev;
    });
  }, [isEn]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Hide cleanly while official Receipt or ID Card modals are active
  if (activeReceipt || activeIdCard) {
    return null;
  }

  const handleResetChat = () => {
    if (isLoading) return;
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        text: isEn ? WELCOME_EN : WELCOME_HI,
      },
    ]);
    setInput('');
  };

  const handleNavigate = (pageId: string) => {
    setCurrentPage(pageId);
    setIsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          language: isEn ? 'en' : 'hi',
        }),
      });

      let data: {
        success?: boolean;
        reply?: string;
        actions?: SuggestedAction[];
        error?: string;
      } = {};

      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (!res.ok || !data.success || !data.reply) {
        const statusHint =
          res.status === 504
            ? isEn
              ? 'The request took too long to respond. Please try again.'
              : 'उत्तर आने में थोड़ा अधिक समय लग गया। कृपया पुनः प्रयास करें।'
            : res.status === 404
            ? isEn
              ? 'Chat API endpoint is not live yet. Please redeploy the site or call 9470635412.'
              : 'चैट सेवा अभी लाइव सर्वर पर अपडेट नहीं हुई है। कृपया साइट Redeploy करें या 9470635412 पर कॉल करें।'
            : isEn
            ? `Unable to reach the assistant right now (Status ${res.status}). Please try again or call 9470635412.`
            : `अभी सहायक से उत्तर प्राप्त नहीं हो सका (कोड ${res.status})। कृपया पुनः प्रयास करें या 9470635412 पर संपर्क करें।`;

        const errorText = data.error || statusHint;

        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'model',
            text: errorText,
            isError: true,
            retryPrompt: trimmed,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'model',
          text: data.reply || '',
          actions: Array.isArray(data.actions) ? data.actions : [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `neterr-${Date.now()}`,
          role: 'model',
          text: isEn
            ? 'Network error while connecting to the assistant. Please check your connection and try again.'
            : 'इंटरनेट या सर्वर कनेक्शन में समस्या आई। कृपया पुनः प्रयास करें।',
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const renderMessageLines = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, index) => {
      const cleanLine = line.replace(/\*\*(.*?)\*\*/g, '$1').trim();
      if (!cleanLine) {
        return <div key={index} className="h-1.5" />;
      }
      return (
        <p key={index} className="leading-relaxed break-words">
          {cleanLine}
        </p>
      );
    });
  };

  const quickQuestions = isEn ? QUICK_QUESTIONS_EN : QUICK_QUESTIONS_HI;
  const showQuickQuestions = messages.length <= 1 && !isLoading;

  return (
    <div className="no-print fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {/* Expandable Chat Panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={isEn ? 'Luv Kush Seva Trust AI Assistant' : 'लव कुश सेवा ट्रस्ट सहायता चैट'}
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[min(600px,calc(100vh-6.5rem))] bg-white rounded-2xl shadow-2xl border border-amber-200 flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#8b2318] via-[#9e2a1c] to-[#741b12] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold leading-tight truncate">
                  {isEn ? 'Trust Seva Assistant' : 'लव कुश सेवा सहायक'}
                </h2>
                <p className="text-[11px] text-amber-100/90 truncate">
                  {isEn ? 'Ask anything about Luv Kush Seva Trust' : 'ट्रस्ट की सेवाओं व नियमों के बारे में पूछें'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                disabled={isLoading}
                title={isEn ? 'New conversation' : 'नई चैट शुरू करें'}
                className="p-1.5 rounded-lg text-amber-100 hover:bg-white/15 hover:text-white transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={isEn ? 'Close chat' : 'चैट बंद करें'}
                className="p-1.5 rounded-lg text-amber-100 hover:bg-white/15 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[#fdfaf5]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px] shadow-xs space-y-1 ${
                      isUser
                        ? 'bg-[#8b2318] text-white rounded-br-sm'
                        : msg.isError
                        ? 'bg-red-50 text-red-900 border border-red-200 rounded-bl-sm'
                        : 'bg-white text-slate-800 border border-amber-200/80 rounded-bl-sm'
                    }`}
                  >
                    {msg.isError && (
                      <div className="flex items-center gap-1.5 text-red-700 font-semibold text-xs mb-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{isEn ? 'Notice' : 'सूचना'}</span>
                      </div>
                    )}
                    {renderMessageLines(msg.text)}

                    {msg.isError && msg.retryPrompt && (
                      <button
                        type="button"
                        onClick={() => sendMessage(msg.retryPrompt!)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#8b2318] hover:underline"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {isEn ? 'Try again' : 'पुनः प्रयास करें'}
                      </button>
                    )}
                  </div>

                  {/* Quick Navigation Actions */}
                  {!isUser && msg.actions && msg.actions.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[90%]">
                      {msg.actions.map((action) => (
                        <button
                          key={action.pageId}
                          type="button"
                          onClick={() => handleNavigate(action.pageId)}
                          className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#8b2318] border border-amber-300 transition-colors"
                        >
                          <span>{isEn ? action.labelEn : action.labelHi}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Starter Quick Questions */}
            {showQuickQuestions && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide px-0.5">
                  {isEn ? 'Popular Questions' : 'लोकप्रिय प्रश्न'}
                </p>
                <div className="flex flex-col gap-1.5">
                  {quickQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-white hover:bg-amber-50 text-slate-700 hover:text-[#8b2318] border border-amber-200/90 hover:border-amber-400 transition-colors shadow-2xs"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-amber-200/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 shadow-xs flex items-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8b2318]" />
                  <span>{isEn ? 'Thinking...' : 'उत्तर तैयार किया जा रहा है...'}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Helpline Strip */}
          <div className="px-3.5 py-1.5 bg-amber-50/90 border-t border-amber-200/70 flex items-center justify-between text-[11px] text-amber-950 shrink-0">
            <span className="flex items-center gap-1 font-medium truncate">
              <Phone className="w-3 h-3 text-[#8b2318] shrink-0" />
              {isEn ? 'Helpline:' : 'हेल्पलाइन:'} {settings.phone || '9470635412'}
            </span>
            <button
              type="button"
              onClick={() => handleNavigate('contact')}
              className="font-semibold text-[#8b2318] hover:underline shrink-0 ml-2"
            >
              {isEn ? 'Contact Us' : 'संपर्क करें'}
            </button>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              disabled={isLoading}
              placeholder={
                isEn ? 'Type your question here...' : 'अपना प्रश्न यहाँ लिखें...'
              }
              className="flex-1 text-sm px-3.5 py-2 rounded-xl border border-slate-300 focus:border-[#8b2318] focus:ring-2 focus:ring-amber-200 focus:outline-none bg-slate-50 focus:bg-white text-slate-800 placeholder:text-slate-400 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              aria-label={isEn ? 'Send message' : 'संदेश भेजें'}
              className="w-10 h-10 rounded-xl bg-[#8b2318] hover:bg-[#731c12] text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-45 disabled:cursor-not-allowed shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isEn ? 'Open Trust AI Help Chat' : 'ट्रस्ट सहायक चैट खोलें'}
        className="group flex items-center gap-2.5 bg-gradient-to-r from-[#8b2318] to-[#a62c1e] hover:from-[#751d13] hover:to-[#8b2318] text-white px-4 py-3 rounded-full shadow-lg hover:shadow-xl border-2 border-amber-300/80 transition-all duration-200 active:scale-95"
      >
        {isOpen ? (
          <>
            <X className="w-5 h-5 text-amber-200" />
            <span className="text-sm font-bold pr-0.5">
              {isEn ? 'Close' : 'बंद करें'}
            </span>
          </>
        ) : (
          <>
            <div className="relative flex items-center justify-center">
              <MessageCircle className="w-5 h-5 text-amber-200" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#8b2318]" />
            </div>
            <span className="text-sm font-bold pr-0.5">
              {isEn ? 'Ask Trust AI' : 'सहायक से पूछें'}
            </span>
          </>
        )}
      </button>
    </div>
  );
};
