import { useState, useRef, useEffect } from 'react';
import { Plus, ArrowUp, Zap, Brain, CheckCircle2 } from 'lucide-react';

// ─── CONFIG ───────────────────────────────────────────────
const LOCAL_MODEL            = 'qwen2.5:0.5b';
const OLLAMA_URL = 'http://localhost:3001/api/chat';
const COMPRESSION_THRESHOLD  = 200; // ~800 chars

// ─── TYPES ────────────────────────────────────────────────
type Stage = 'idle' | 'compressing' | 'thinking' | 'done' | 'error';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  compressed?: boolean;
  originalTokens?: number;
  compressedTokens?: number;
}

// ─── HELPERS ──────────────────────────────────────────────
const estimateTokens = (text: string) => Math.ceil(text.length / 4);

async function callOllama(
  messages: { role: string; content: string }[],
  system?: string
): Promise<string> {
  const res = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: LOCAL_MODEL,
      stream: false,
      messages: system
        ? [{ role: 'system', content: system }, ...messages]
        : messages,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Ollama error');
  return data.message.content as string;
}

async function compressPrompt(text: string): Promise<string> {
  return callOllama(
    [{ role: 'user', content: text }],
    `You are a prompt compression engine. Rewrite the user message into the shortest possible version keeping 100% of the meaning and intent.
Rules:
- Remove filler words, redundancy, politeness phrases
- Keep all technical terms, names, numbers exactly
- Output ONLY the compressed prompt — no explanation, no preamble
- Never lose any intent or key detail`
  );
}

// ─── SPINNER ──────────────────────────────────────────────
function Spinner() {
  return (
    <div className="flex justify-start">
      <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm shadow-sm px-4 py-3">
        <div className="w-5 h-5 rounded-full border-2 border-gray-200 border-t-teal-600 animate-spin" />
      </div>
    </div>
  );
}

// ─── STAGE INDICATOR ──────────────────────────────────────
function StageIndicator({ stage, saved }: { stage: Stage; saved?: number }) {
  if (stage === 'idle' || stage === 'done') return null;

  const config = {
    compressing: {
      icon: <Zap size={13} className="animate-pulse" />,
      label: 'Compressing prompt...',
      color: 'text-amber-600 bg-amber-50 border-amber-200',
    },
    thinking: {
      icon: <Brain size={13} className="animate-bounce" />,
      label: 'Generating answer...',
      color: 'text-teal-700 bg-teal-50 border-teal-200',
    },
    error: {
      icon: <span>⚠</span>,
      label: 'Ollama not running — open a terminal and run: ollama serve',
      color: 'text-red-600 bg-red-50 border-red-200',
    },
  }[stage];

  if (!config) return null;

  return (
    <div className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border font-mono w-fit ${config.color}`}>
      {config.icon}
      <span>{config.label}</span>
      {saved !== undefined && saved > 0 && (
        <span className="ml-1 font-semibold">· saved ~{saved} tokens</span>
      )}
    </div>
  );
}

// ─── CHAT BUBBLE ──────────────────────────────────────────
function Bubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm font-mono leading-relaxed whitespace-pre-wrap ${
            isUser
              ? 'bg-teal-600 text-white rounded-br-sm'
              : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-sm'
          }`}
        >
          {msg.content}
        </div>

        {/* compression badge */}
        {msg.compressed && msg.originalTokens && msg.compressedTokens && (
          <div className="flex items-center gap-1.5 text-[11px] text-amber-600 font-mono px-1">
            <CheckCircle2 size={11} />
            <span>
              Compressed {msg.originalTokens}→{msg.compressedTokens} tokens · saved ~
              {msg.originalTokens - msg.compressedTokens} tokens (
              {Math.round((1 - msg.compressedTokens / msg.originalTokens) * 100)}%)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────
export default function MessageInput() {
  const [message, setMessage]         = useState('');
  const [stage, setStage]             = useState<Stage>('idle');
  const [savedTokens, setSavedTokens] = useState<number | undefined>();
  const [chat, setChat]               = useState<Message[]>([]);
  const [history, setHistory]         = useState<{ role: string; content: string }[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef   = useRef<HTMLDivElement>(null);

  // auto-grow textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [message]);

  // scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat, stage]);

  const handleSend = async () => {
    const raw = message.trim();
    if (!raw || stage !== 'idle') return;

    setMessage('');
    setSavedTokens(undefined);

    const originalTokens = estimateTokens(raw);
    const shouldCompress = originalTokens > COMPRESSION_THRESHOLD;

    // 1. show user bubble immediately
    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: raw,
    };
    setChat(prev => [...prev, userMsg]);

    try {
      let promptToSend     = raw;
      let compressedTokens = originalTokens;

      // 2. compress if long
      if (shouldCompress) {
        setStage('compressing');
        promptToSend     = await compressPrompt(raw);
        compressedTokens = estimateTokens(promptToSend);
        const saved      = originalTokens - compressedTokens;
        setSavedTokens(saved);

        setChat(prev =>
          prev.map(m =>
            m.id === userMsg.id
              ? { ...m, compressed: true, originalTokens, compressedTokens }
              : m
          )
        );
      }

      // 3. call local model for main answer
      setStage('thinking');
      const newHistory = [...history, { role: 'user', content: promptToSend }];
      const answer     = await callOllama(newHistory);

      // 4. update chat + history
      setHistory([...newHistory, { role: 'assistant', content: answer }]);
      setChat(prev => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', content: answer },
      ]);

      setStage('done');
      setTimeout(() => setStage('idle'), 300);
    } catch (err) {
      console.error(err);
      setStage('error');
      setTimeout(() => setStage('idle'), 4000);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col gap-3 h-full">

      {/* ── Chat area ── */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-3 px-1 pb-2 min-h-0">
        {chat.length === 0 && (
          <div className="text-center text-gray-400 text-sm font-mono mt-16 select-none">
            Send a message to start.
            <br />
            <span className="text-xs opacity-60">
              Prompts over {COMPRESSION_THRESHOLD} tokens are auto-compressed before sending.
            </span>
          </div>
        )}

        {chat.map(msg => <Bubble key={msg.id} msg={msg} />)}

        {/* spinner while loading */}
        {(stage === 'compressing' || stage === 'thinking') && <Spinner />}

        <div ref={bottomRef} />
      </div>

      {/* ── Stage indicator ── */}
      <StageIndicator stage={stage} saved={savedTokens} />

      {/* ── Input card ── */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 px-4 pt-3 pb-3 flex flex-col gap-2 shrink-0">
        <textarea
          ref={textareaRef}
          rows={1}
          value={message}
          onChange={e => setMessage(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
            e.stopPropagation();
          }}
          placeholder="Write a prompt..."
          className="w-full resize-none bg-transparent text-gray-800 placeholder-gray-400 text-base outline-none font-mono max-h-48 overflow-y-auto"
        />

        <div className="flex items-center justify-between">
          {/* Left */}
          <button className="p-1.5 rounded-lg hover:bg-[#c1dbda] transition-colors text-gray-500 cursor-pointer">
            <Plus size={18} />
          </button>

          {/* Right */}
          <div className="flex items-center gap-2">
            {/* token hint */}
            {message.trim().length > 0 && (
              <span className="text-[11px] text-gray-400 font-mono">
                ~{estimateTokens(message)} tokens
                {estimateTokens(message) > COMPRESSION_THRESHOLD && (
                  <span className="text-amber-500 ml-1">· will compress</span>
                )}
              </span>
            )}

            {/* local model badge */}
            <span className="text-xs text-gray-400 font-mono px-2 py-1 bg-gray-100 rounded-lg select-none">
              {LOCAL_MODEL} · local
            </span>

            {/* send */}
            <button
              onClick={handleSend}
              disabled={!message.trim() || stage !== 'idle'}
              className={`p-2 rounded-xl transition-colors ${
                message.trim() && stage === 'idle'
                  ? 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
            >
              <ArrowUp size={16} />
            </button>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-gray-400 font-mono pb-1">
        NanoPrompt · runs locally on qwen2.5:0.5b · no data leaves your machine
      </p>
    </div>
  );
}