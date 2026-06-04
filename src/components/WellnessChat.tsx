import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Send, Loader2, Bot, User, MessageSquare } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function WellnessChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!loading) {
      inputRef.current?.focus();
    }
  }, [loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: input.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);

    const assistantMsg: Message = { role: 'assistant', content: '' };
    setMessages(prev => [...prev, assistantMsg]);

    try {
      const chatHistory = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatHistory }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        let msg: string;
        try {
          const json = JSON.parse(body);
          msg = json.error || `Server error (${res.status})`;
        } catch {
          msg = body ? `Server error: ${body.slice(0, 100)}` : `Chat service unavailable (${res.status}). Make sure the API server is running.`;
        }
        throw new Error(msg);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No response stream from server');

      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value, { stream: true });
        accumulated += text;
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: accumulated };
          return updated;
        });
      }
    } catch (err: any) {
      const msg = err.message || '';
      if (msg.includes('fetch') || msg.includes('network') || msg.includes('ERR_CONNECTION')) {
        setError('Chat service is not running. Start the API server with: npm run dev:all');
      } else {
        setError(msg || 'Failed to get response. Please try again.');
      }
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="data-card border-purple/20 bg-purple/5 flex flex-col h-[520px]">
      <div className="flex items-center gap-2 mb-4 shrink-0">
        <div className="p-1.5 rounded-lg bg-purple-dim text-purple">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-purple">
            Ethosh AI Wellness Assistant
          </h4>
          <p className="text-[9px] text-text-muted">
            Ask anything about wellness, productivity, habits, fitness, sleep, focus...
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 no-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-12 h-12 rounded-full bg-purple-dim flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6 text-purple" />
            </div>
            <p className="text-[11px] text-text-muted max-w-[80%]">
              Ask me anything about improving your daily habits, wellness routines, or productivity.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div className={`shrink-0 mt-0.5 ${msg.role === 'user' ? 'ml-0' : 'mr-0'}`}>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                  msg.role === 'user'
                    ? 'bg-accent text-bg-main'
                    : 'bg-purple-dim text-purple'
                }`}>
                  {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>
              </div>
              <div className={`max-w-[80%] ${
                msg.role === 'user' ? 'order-1' : 'order-2'
              }`}>
                <div className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-accent text-bg-main rounded-tr-sm'
                    : 'bg-bg-card border border-purple/10 text-text-main rounded-tl-sm'
                }`}>
                  {msg.content || (loading && idx === messages.length - 1 ? (
                    <span className="inline-flex gap-1">
                      <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-purple rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  ) : null)}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-[10px] text-coral bg-coral-dim px-3 py-2 rounded-xl text-center"
          >
            {error}
          </motion.div>
        )}

        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="relative shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about wellness, habits, fitness..."
          disabled={loading}
          className="w-full bg-bg-main border border-purple/20 rounded-xl pl-4 pr-12 py-3 text-xs text-text-main focus:outline-none focus:border-purple/50 transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="absolute right-1.5 top-1.5 bottom-1.5 bg-purple text-white px-3 rounded-lg text-[10px] font-bold uppercase tracking-widest hover:brightness-110 disabled:opacity-50 transition-all flex items-center justify-center"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </form>
    </div>
  );
}
