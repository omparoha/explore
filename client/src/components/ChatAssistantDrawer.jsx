import { useEffect, useRef, useState } from 'react';
import {
  X,
  Send,
  Sparkles,
  Trash2,
  MapPin,
  Loader2,
  Bot,
  User,
} from 'lucide-react';
import { chatApi } from '../api/services';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_PROMPTS = [
  'What are the best places to visit and hidden gems?',
  'What regional food should I try here?',
  'How much daily budget should I plan?',
  'What is the best season to visit?',
];

export default function ChatAssistantDrawer({ isOpen, onClose, initialDestination = '' }) {
  const { isAuthenticated } = useAuth();
  const [destination, setDestination] = useState(initialDestination);
  const [conversationId, setConversationId] = useState(() => {
    return sessionStorage.getItem('explore_chat_id') || '';
  });
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am your Explore AI Travel Assistant. Ask me about destinations, regional dishes, seasonal tips, hidden gems, or trip budgets.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (initialDestination) {
      setDestination(initialDestination);
    }
  }, [initialDestination]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (!isOpen || !isAuthenticated || !conversationId) return;
    let active = true;
    chatApi
      .getHistory(conversationId)
      .then((res) => {
        if (active && res?.data?.conversation?.messages?.length > 0) {
          setMessages(res.data.conversation.messages);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, isAuthenticated, conversationId]);

  if (!isOpen) return null;

  const sendMessageText = async (textToSend) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setError('');
    const userMsg = { role: 'user', content: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await chatApi.sendMessage({
        message: clean,
        conversationId: conversationId || undefined,
        destination: destination.trim(),
        history: nextHistory.slice(-12),
      });

      const { conversationId: returnedId, reply } = res.data;
      if (returnedId && returnedId !== conversationId) {
        setConversationId(returnedId);
        sessionStorage.setItem('explore_chat_id', returnedId);
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Could not reach the AI Travel Assistant. Please verify GEMINI_API_KEY on the server.';
      setError(msg);
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    if (isAuthenticated && conversationId) {
      try {
        await chatApi.clearConversation(conversationId);
      } catch {
        // Ignore
      }
    }
    sessionStorage.removeItem('explore_chat_id');
    setConversationId('');
    setError('');
    setMessages([
      {
        role: 'assistant',
        content: 'Chat cleared! Where are we exploring next?',
      },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500 text-slate-950">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Explore AI Assistant</h2>
              <p className="text-[11px] text-teal-300">Powered by Google Gemini</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClearChat}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              aria-label="Close AI Assistant"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Destination Context Bar */}
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Optional destination context (e.g., Jaipur)"
              className="w-full text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div key={idx} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700 mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-teal-600 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>
                {isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
              Thinking about your travel question...
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Quick Prompts */}
        <div className="border-t border-slate-100 px-4 py-2 flex gap-1.5 overflow-x-auto">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessageText(destination ? `${prompt} (${destination})` : prompt)}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-800 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageText(input);
          }}
          className="border-t border-slate-200 p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about your trip..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
