import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Bot,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  Navigation,
  Phone,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../../api/axios';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeStore } from '../../store/useThemeStore';
import { LANGUAGES, QUICK_PROMPTS } from '../../utils/i18n';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const SPEECH_LOCALE_MAP = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  ml: 'ml-IN',
};

function getOrCreateSessionId() {
  let id = localStorage.getItem('myprints_chat_session');
  if (!id) {
    id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('myprints_chat_session', id);
  }
  return id;
}

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const setTheme = useThemeStore((s) => s.setTheme);

  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Voice Assistant state
  const [listening, setListening] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const scrollRef = useRef(null);
  const widgetRef = useRef(null);
  const sessionId = useRef(getOrCreateSessionId());

  const closeWidget = () => {
    recognitionRef.current?.stop();
    setListening(false);
    setOpen(false);
  };

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (user?.preferredLanguage) {
      setLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage]);

  useEffect(() => {
    if (!open) return;
    api
      .get(`/chatbot/history?sessionId=${sessionId.current}`)
      .then((res) => {
        if (res.data.messages?.length) {
          setMessages(res.data.messages);
        } else {
          const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
          setMessages([{ role: 'assistant', content: langMeta.greeting }]);
        }
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDownOutside = (event) => {
      if (widgetRef.current && !widgetRef.current.contains(event.target)) {
        closeWidget();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeWidget();
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  const speakText = (text, langCode = language) => {
    if (!ttsSupported || !text) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = SPEECH_LOCALE_MAP[langCode] || 'en-IN';
    utterance.lang = targetLocale;
    utterance.rate = 1;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langCode.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const executeWebsiteCommand = (data) => {
    const cmd = data.command;
    let targetRoute = data.route;
    let executedCommand = false;

    if (cmd?.type === 'SET_THEME' && (cmd.theme === 'dark' || cmd.theme === 'light')) {
      setTheme(cmd.theme);
      toast.success(`Switched to ${cmd.theme} mode`);
      executedCommand = true;
    }

    if (cmd?.type === 'LOGOUT') {
      closeWidget();
      logout().then(() => {
        navigate('/');
        toast.success('Signed out');
      });
      return;
    }

    if (cmd?.type === 'STUDIO_UPDATE') {
      const params = new URLSearchParams();
      if (cmd.template) params.set('template', cmd.template);
      if (cmd.text) params.set('text', cmd.text);
      if (cmd.size) params.set('size', cmd.size);
      const studioUrl = params.toString() ? `/studio?${params.toString()}` : '/studio';

      if (location.pathname !== '/studio') {
        navigate(studioUrl);
      }
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('mv-studio-command', { detail: cmd }));
      }, 150);
      targetRoute = null;
      executedCommand = true;
    }

    if (targetRoute && targetRoute !== location.pathname) {
      executedCommand = true;
      setTimeout(() => {
        navigate(targetRoute);
      }, 450);
    }

    if (executedCommand) {
      setTimeout(() => {
        closeWidget();
      }, 500);
    }
  };

  const sendMessage = async (textToSend, forceSpeak = false) => {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setSending(true);

    try {
      const res = await api.post('/chatbot/message', {
        message: text,
        sessionId: sessionId.current,
        language,
        currentPath: location.pathname,
      });

      const data = res.data;
      const resolvedLang = data.detectedLanguage || language;
      if (data.detectedLanguage) {
        setLanguage(data.detectedLanguage);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          route: data.route,
          command: data.command,
          lang: resolvedLang,
          showSupportActions: data.showSupportActions,
          supportContacts: data.supportContacts,
        },
      ]);

      if (data.escalatedOrder) {
        toast.success(`Urgent escalation triggered for ${data.escalatedOrder}!`);
      }

      if (voiceOutputEnabled || forceSpeak) {
        speakText(data.reply, resolvedLang);
      }

      executeWebsiteCommand(data);
    } catch {
      const fallbackMsg = 'Connection issue. You can reach our human support team directly below.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: fallbackMsg,
          showSupportActions: true,
        },
      ]);
      if (voiceOutputEnabled || forceSpeak) {
        speakText(fallbackMsg, 'en');
      }
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceListening = () => {
    if (!speechSupported) {
      toast.error('Voice recognition requires Chrome, Edge, or Safari.');
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    if (ttsSupported) window.speechSynthesis.cancel();
    if (!open) setOpen(true);

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRec();
    recognition.lang = SPEECH_LOCALE_MAP[language] || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        toast.error(`Microphone error: ${event.error}`);
      }
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        sendMessage(transcript, true);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const whatsappNum = (import.meta.env.VITE_SUPPORT_WHATSAPP || '+919876543210').replace(
    /[^\d]/g,
    ''
  );
  const supportPhone = import.meta.env.VITE_SUPPORT_PHONE || '+919876543210';
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || 'support@myprints.in';

  return (
    <div ref={widgetRef} className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50">
      {!open ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceListening}
            title="Speak a command to MV_Assistant"
            className={`flex h-11 w-11 items-center justify-center rounded-full shadow-xl transition-transform hover:scale-105 ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-card border border-border text-primary'
            }`}
          >
            <Mic className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-violet-600/30 hover:scale-[1.03] transition-transform"
          >
            <Bot className="h-5 w-5" />
            <span>MV_Assistant</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          </button>
        </div>
      ) : (
        <div className="flex h-[550px] max-h-[calc(100dvh-2.5rem)] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <p className="text-sm font-bold leading-none">MV_Assistant</p>
                <p className="text-[11px] text-violet-100 mt-0.5">
                  {listening
                    ? 'Listening to voice command...'
                    : speaking
                    ? 'Speaking response...'
                    : 'Voice & Chat · 6 Languages'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOutputEnabled;
                  setVoiceOutputEnabled(next);
                  if (!next && ttsSupported) {
                    window.speechSynthesis.cancel();
                    setSpeaking(false);
                  }
                }}
                title={voiceOutputEnabled ? 'Mute voice reply' : 'Enable voice reply'}
                className="rounded-lg p-1.5 hover:bg-white/15"
              >
                {voiceOutputEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4 text-violet-200" />
                )}
              </button>
              <button
                type="button"
                onClick={closeWidget}
                className="rounded-lg p-1.5 hover:bg-white/15"
                aria-label="Close MV_Assistant"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Language Switcher Pills */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-border bg-muted/30 px-2.5 py-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  language === l.code
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {l.native}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div className="flex items-end gap-1.5 max-w-[90%]">
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-muted text-foreground rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === 'assistant' && ttsSupported && (
                    <button
                      type="button"
                      onClick={() => speakText(m.content, m.lang || language)}
                      title="Listen"
                      className="p-1 text-muted-foreground hover:text-primary shrink-0"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {m.route && (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(m.route);
                      closeWidget();
                    }}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <Navigation className="h-3 w-3" />
                    Opened {m.route}
                  </button>
                )}

                {m.showSupportActions && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <a
                      href={`https://wa.me/${whatsappNum}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      <MessageCircle className="h-3 w-3" />
                      WhatsApp
                    </a>
                    <a
                      href={`tel:${supportPhone}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      <Phone className="h-3 w-3" />
                      Call
                    </a>
                    <a
                      href={`mailto:${supportEmail}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-700 px-2.5 py-1 text-[11px] font-medium text-white"
                    >
                      <Mail className="h-3 w-3" />
                      Email
                    </a>
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="text-xs text-muted-foreground animate-pulse">
                MV_Assistant is thinking...
              </div>
            )}
          </div>

          {/* Quick Prompt Pills */}
          <div className="flex gap-1.5 overflow-x-auto px-3 pb-2">
            {(QUICK_PROMPTS[language] || QUICK_PROMPTS.en).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-foreground"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input + Voice Mic Button */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-1.5 border-t border-border p-2.5 bg-background"
          >
            <Button
              type="button"
              size="icon"
              variant={listening ? 'destructive' : 'outline'}
              onClick={toggleVoiceListening}
              title={listening ? 'Stop listening' : 'Speak voice command'}
              className={`h-9 w-9 shrink-0 ${listening ? 'animate-pulse' : ''}`}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </Button>

            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                listening ? 'Listening...' : 'Type or tap mic to speak...'
              }
              className="h-9 text-xs"
            />
            <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={sending}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
