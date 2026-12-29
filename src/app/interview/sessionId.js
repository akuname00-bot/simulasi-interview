// File: src/app/interview/sessionId.js
'use client';
import { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Clock,
  CheckCircle,
  Bot,
  User,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { getInterviewSessionData, sendInterviewAnswer } from '@/actions/interviewActions';

export default function InterviewSessionView({ sessionId, onBack, onFinishResult }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [userAnswerCount, setUserAnswerCount] = useState(0);
  const [minQuestions, setMinQuestions] = useState(5);
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [isAllAnswered, setIsAllAnswered] = useState(false);
  const [lastRule, setLastRule] = useState('');

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);
  const preferredVoiceRef = useRef(null);

  const formatTime = (sec) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const resolveIndonesianVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('id') && /google|microsoft|gadis|ardi/i.test(v.name)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('id')) ||
      null
    );
  };

  const speakText = (text, forceSpeak = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!ttsEnabled && !forceSpeak) return;
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.volume = 1.0;
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    const voice = preferredVoiceRef.current || resolveIndonesianVoice();
    if (voice) {
      preferredVoiceRef.current = voice;
      utterance.voice = voice;
    }

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      preferredVoiceRef.current = resolveIndonesianVoice();
    };
    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        const res = await getInterviewSessionData(sessionId);
        if (res.ok && isMounted) {
          setMessages(res.session.messages || []);
          setUserAnswerCount(res.userAnswerCount || 0);
          setMinQuestions(res.minQuestions || 5);
          setTotalQuestions(res.totalQuestions || 10);
          setIsAllAnswered(res.isAllAnswered || false);

          if (res.session?.createdAt) {
            const startDbTime = new Date(res.session.createdAt).getTime();
            const currentRealTime = Date.now();
            const diffSeconds = Math.floor((currentRealTime - startDbTime) / 1000);
            setSecondsElapsed(diffSeconds > 0 ? diffSeconds : 0);
          }

          const aiMsgs = (res.session.messages || []).filter((m) => m.sender === 'AI');
          if (aiMsgs.length > 0) {
            setTimeout(() => {
              if (isMounted) speakText(aiMsgs[aiMsgs.length - 1].messageText);
            }, 400);
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
      if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
    };
  }, [sessionId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'id-ID';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      setInputText(transcript);
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, []);

  useEffect(() => {
    if (loading || isAllAnswered) return;
    const timer = setInterval(() => {
      setSecondsElapsed((p) => p + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, isAllAnswered]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  }, [inputText]);

  const toggleMic = () => {
    if (!recognitionRef.current) return alert('Gunakan Chrome / Edge.');
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || sending || isAllAnswered) return;
    if (isListening) recognitionRef.current?.stop();

    const answer = inputText.trim();
    setInputText('');

    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    setSending(true);

    const temporaryMessage = { id: `temp-${Date.now()}`, sender: 'USER', messageText: answer };
    setMessages((prev) => [...prev, temporaryMessage]);

    const res = await sendInterviewAnswer({ sessionId, messageText: answer });

    if (res.ok) {
      setMessages((prev) => {
        const filtered = prev.filter((m) => m.id !== temporaryMessage.id);
        return [...filtered, res.userMessage, res.aiMessage];
      });
      setUserAnswerCount(res.userAnswerCount);
      setMinQuestions(res.minQuestions || 5);
      setTotalQuestions(res.totalQuestions || 10);
      setIsAllAnswered(res.isAllAnswered);
      setLastRule(res.forwardChainingRule || '');
      speakText(res.aiMessage.messageText);
    } else {
      setMessages((prev) => prev.filter((m) => m.id !== temporaryMessage.id));
      alert(res.error || 'Gagal mengirim jawaban');
      setInputText(answer);
    }

    setSending(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleEvaluate = () => {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    onFinishResult(sessionId, secondsElapsed);
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#f5f5f7] flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-neutral-900 animate-spin" />
      </div>
    );
  }

  const currentQNum = isAllAnswered ? userAnswerCount : Math.min(userAnswerCount + 1, totalQuestions);
  const progressPercent = isAllAnswered ? 100 : Math.min(100, Math.round((userAnswerCount / totalQuestions) * 100));

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#f5f5f7] text-neutral-900 flex flex-col font-sans">
      {/* Header Bersih & Garis Progres Biru */}
      <header className="bg-white/95 backdrop-blur-md border-b border-black/5 shrink-0 z-10 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
        <div className="px-3 sm:px-6 py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <button
              onClick={onBack}
              className="p-2 bg-[#f5f5f7] hover:bg-neutral-200/70 rounded-full transition shrink-0 text-neutral-700"
              aria-label="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex-1">
              {lastRule && (
                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                  <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 uppercase tracking-wider">
                    {lastRule.replace(/_/g, ' ')}
                  </span>
                </div>
              )}
              <h1 className="text-xs sm:text-sm font-bold text-neutral-900 truncate flex items-center gap-2">
                <span>Simulasi Interview</span>
                {!isAllAnswered && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium text-blue-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" /> Berlangsung
                  </span>
                )}
              </h1>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
            <div className="px-3.5 py-1.5 rounded-full bg-blue-50 text-[11px] sm:text-xs font-semibold text-blue-700 whitespace-nowrap">
              Soal Ke-{currentQNum} <span className="text-blue-400 font-medium">({minQuestions}–{totalQuestions})</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-full bg-[#f5f5f7] text-neutral-700 font-mono text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-neutral-400" /> {formatTime(secondsElapsed)}
              </div>
              <button
                onClick={() => {
                  setTtsEnabled(!ttsEnabled);
                  if (ttsEnabled && typeof window !== 'undefined') window.speechSynthesis?.cancel();
                }}
                className={`p-2 rounded-full transition shrink-0 ${
                  ttsEnabled
                    ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                    : 'bg-[#f5f5f7] text-neutral-400 hover:text-neutral-700'
                }`}
                title={ttsEnabled ? 'Matikan Suara Otomatis' : 'Aktifkan Suara Otomatis'}
              >
                {ttsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Garis Progres Tipis */}
        <div className="w-full h-1 bg-neutral-100">
          <div
            className="h-full bg-blue-600 transition-all duration-500"
            style={{ width: `${Math.max(progressPercent, 6)}%` }}
          />
        </div>
      </header>

      {/* Scrollbar selalu menempel di tepi paling kanan layar */}
      <main className="flex-1 w-full overflow-y-auto">
        <div className="max-w-4xl w-full mx-auto p-3 sm:p-6 space-y-4 sm:space-y-5">
          {messages.map((msg) => {
            const isAI = msg.sender === 'AI';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 sm:gap-3.5 ${isAI ? 'justify-start' : 'justify-end'}`}
              >
                {isAI && (
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#141416] flex items-center justify-center shrink-0 shadow-sm">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed break-words ${
                    isAI
                      ? 'bg-white border border-black/5 text-neutral-800 rounded-tl-md shadow-[0_4px_20px_rgba(0,0,0,0.03)]'
                      : 'bg-[#141416] text-white rounded-tr-md shadow-[0_8px_24px_rgba(0,0,0,0.12)]'
                  }`}
                >
                  {isAI && (
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-neutral-100">
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">HRD AI</span>
                      <button
                        onClick={() => speakText(msg.messageText, true)}
                        className="text-[10px] font-semibold text-neutral-500 hover:text-blue-600 flex items-center gap-1 bg-[#f5f5f7] hover:bg-blue-50 px-2.5 py-0.5 rounded-full transition shrink-0"
                      >
                        <Volume2 className="w-3 h-3" /> Audio
                      </button>
                    </div>
                  )}
                  <p className="whitespace-pre-line font-normal">{msg.messageText}</p>
                </div>

                {!isAI && (
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white border border-black/10 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4 text-neutral-600" />
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="flex items-center gap-3 text-xs text-neutral-500 font-medium px-1 py-2">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#141416] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-white border border-black/5 rounded-full px-4 py-2.5 flex items-center gap-2 shadow-xs">
                <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                <span>HRD AI sedang memproses jawaban Anda...</span>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      </main>

      {/* Footer Input / Sesi Selesai */}
      <footer className="bg-white border-t border-black/5 p-3 sm:p-5 shrink-0">
        <div className="max-w-4xl mx-auto">
          {isAllAnswered ? (
            <div className="bg-[#141416] text-white rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400 block mb-1">
                  Wawancara Selesai
                </span>
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  Sesi Selesai ({userAnswerCount} Soal)
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Lanjutkan untuk melihat perhitungan hasil dan evaluasi kemampuan Anda.
                </p>
              </div>
              <button
                onClick={handleEvaluate}
                className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold rounded-full flex items-center justify-center gap-2 transition shadow-md shrink-0"
              >
                <CheckCircle className="w-4 h-4" /> Evaluasi Sekarang
              </button>
            </div>
          ) : (
            <form onSubmit={handleSend} className="flex items-end gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={toggleMic}
                disabled={sending}
                className={`p-3 sm:p-3.5 mb-0.5 rounded-full transition shrink-0 ${
                  isListening
                    ? 'bg-rose-600 text-white animate-pulse shadow-md'
                    : 'bg-[#f5f5f7] hover:bg-blue-50 text-neutral-700 hover:text-blue-600'
                }`}
                title={isListening ? 'Hentikan Rekaman' : 'Jawab dengan Suara'}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending}
                rows={1}
                placeholder="Ketik jawaban Anda (Enter untuk kirim, Shift+Enter untuk baris baru)..."
                className="min-w-0 flex-1 px-4 sm:px-5 py-3 sm:py-3.5 bg-[#f5f5f7] border border-transparent rounded-2xl text-neutral-900 text-xs sm:text-sm focus:outline-none focus:border-blue-500 focus:bg-white transition resize-none overflow-y-auto placeholder:text-neutral-400"
              />

              <button
                type="submit"
                disabled={sending || !inputText.trim()}
                className="px-4 sm:px-6 py-3 sm:py-3.5 mb-0.5 bg-[#141416] hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-400 text-white font-semibold rounded-full flex items-center justify-center gap-2 transition shrink-0"
              >
                <Send className="w-4 h-4" /> <span className="hidden sm:inline text-sm">Kirim</span>
              </button>
            </form>
          )}
        </div>
      </footer>
    </div>
  );
}