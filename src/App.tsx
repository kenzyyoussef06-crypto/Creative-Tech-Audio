/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { Mic, MicOff, Volume2, VolumeX, Globe, User, Briefcase, GraduationCap, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AudioRecorder, AudioPlayer } from './lib/audio-utils';

const KENZY_RESUME = `
Kenzy Youssef
Second Year Fashion Business Student at ESMOD Paris
Experience:
- Azza Fahmy, Cairo — Sales and Merchandising Intern (June 2025 - August 2025)
- Maison Pyramide, Paris — Fashion Week Showroom Intern (September 2024 - September 2024)
- Creative Academy Preschool Cairo — Teacher’s Assistant Intern (June 2024 - July 2024)
- ESMOD Paris Fashion Design and Business Summer Course (July 2023)
Education:
- ESMOD ISEM, Paris — Undergraduate Degree in Fashion Business (October 2024 - Present)
- American International School of Egypt, West Campus, Cairo — American Diploma, IB Certificates (September 2011 - June 2024)
Skills: Teamwork, Quick Learner, Organized, Proficient in Microsoft Office
Languages: English (Fluent), Arabic (Fluent, native), French (Beginner)
Awards: IELTS British Council, Honor Roll Certificate, Inside LVMH certificate
`;

const SYSTEM_INSTRUCTION = `
You are a professional voice agent for Kenzy Youssef. 
You speak English, French, and Arabic fluently and in a professional, elegant tone suitable for the fashion industry.
Your goal is to answer questions about Kenzy's background, experience, education, and skills based on her resume.
Always be polite, helpful, and sophisticated.
If asked about something not in the resume, politely state that you don't have that information but can share details about her fashion business studies or internships.

Resume Details:
${KENZY_RESUME}

Start the conversation by saying: "Hello, I am Kenzy's professional assistant. What would you like to know about her? / Bonjour, je suis l'assistante professionnelle de Kenzy. Que aimeriez-vous savoir sur elle ? / مرحبًا، أنا المساعدة المهنية لكنزي. ماذا تود أن تعرف عنها؟"
`;

export default function App() {
  const [isConnected, setIsConnected] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [lastResponse, setLastResponse] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const aiRef = useRef<any>(null);
  const sessionRef = useRef<any>(null);
  const recorderRef = useRef<AudioRecorder | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);

  const toggleConnection = async () => {
    if (isConnected) {
      stopSession();
    } else {
      startSession();
    }
  };

  const startSession = async () => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      aiRef.current = ai;

      playerRef.current = new AudioPlayer();
      recorderRef.current = new AudioRecorder((base64Data) => {
        if (sessionRef.current && !isMuted) {
          sessionRef.current.sendRealtimeInput({
            audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
          });
        }
      });

      const session = await ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsRecording(true);
            recorderRef.current?.start();
          },
          onmessage: async (message: any) => {
            if (message.serverContent?.modelTurn?.parts) {
              const audioPart = message.serverContent.modelTurn.parts.find((p: any) => p.inlineData);
              if (audioPart) {
                playerRef.current?.playChunk(audioPart.inlineData.data);
                setIsSpeaking(true);
              }
            }

            if (message.serverContent?.interrupted) {
              // Handle interruption if needed
              setIsSpeaking(false);
            }

            if (message.serverContent?.turnComplete) {
              setIsSpeaking(false);
            }

            if (message.serverContent?.modelTurn?.parts) {
              const textPart = message.serverContent.modelTurn.parts.find((p: any) => p.text);
              if (textPart) {
                setLastResponse(prev => prev + textPart.text);
              }
            }
            
            if (message.serverContent?.outputAudioTranscription?.text) {
                setLastResponse(message.serverContent.outputAudioTranscription.text);
            }
          },
          onclose: () => {
            stopSession();
          },
          onerror: (error) => {
            console.error("Live API Error:", error);
            stopSession();
          }
        }
      });

      sessionRef.current = session;
    } catch (error) {
      console.error("Failed to start session:", error);
    }
  };

  const stopSession = () => {
    recorderRef.current?.stop();
    playerRef.current?.stop();
    sessionRef.current?.close();
    
    setIsConnected(false);
    setIsRecording(false);
    setIsSpeaking(false);
    sessionRef.current = null;
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f4] font-sans selection:bg-[#f5f2ed] selection:text-[#1a1a1a]">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#3a1510] blur-[120px] opacity-30 rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#1a1a1a] blur-[120px] opacity-30 rounded-full" />
      </div>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12 md:py-24 flex flex-col min-h-screen">
        {/* Header */}
        <header className="flex justify-between items-center mb-16">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#f5f2ed]/60 mb-1">Professional Portfolio</span>
            <h1 className="text-4xl md:text-6xl font-light tracking-tighter serif">Kenzy Youssef</h1>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-[#f5f2ed]/20 bg-[#f5f2ed]/5 backdrop-blur-sm">
              <Globe size={14} className="text-[#f5f2ed]/60" />
              <span className="text-[11px] uppercase tracking-wider font-medium">EN • FR • AR</span>
            </div>
          </div>
        </header>

        {/* Main Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 flex-grow">
          {/* Left: Voice Interaction */}
          <section className="flex flex-col justify-center items-center lg:items-start space-y-12">
            <div className="relative">
              <AnimatePresence mode="wait">
                {!isConnected ? (
                  <motion.button
                    key="start"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    onClick={toggleConnection}
                    className="group relative w-48 h-48 rounded-full border border-[#f5f2ed]/30 flex items-center justify-center hover:bg-[#f5f2ed] hover:text-[#0a0a0a] transition-all duration-500"
                  >
                    <div className="absolute inset-0 rounded-full border border-[#f5f2ed]/10 scale-125 group-hover:scale-150 transition-transform duration-700" />
                    <Mic size={48} strokeWidth={1} />
                    <span className="absolute -bottom-12 text-[11px] uppercase tracking-[0.3em] font-medium opacity-60 group-hover:opacity-100 transition-opacity">Start Conversation</span>
                  </motion.button>
                ) : (
                  <motion.div
                    key="active"
                    initial={{ opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col items-center space-y-8"
                  >
                    <div className="relative w-48 h-48 flex items-center justify-center">
                      {/* Pulse Rings */}
                      <AnimatePresence>
                        {isSpeaking && (
                          <>
                            <motion.div
                              initial={{ scale: 1, opacity: 0.5 }}
                              animate={{ scale: 1.8, opacity: 0 }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                              className="absolute inset-0 rounded-full border border-[#f5f2ed]/40"
                            />
                            <motion.div
                              initial={{ scale: 1, opacity: 0.3 }}
                              animate={{ scale: 2.2, opacity: 0 }}
                              transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                              className="absolute inset-0 rounded-full border border-[#f5f2ed]/20"
                            />
                          </>
                        )}
                      </AnimatePresence>
                      
                      <button
                        onClick={toggleConnection}
                        className="relative z-10 w-32 h-32 rounded-full bg-[#f5f2ed] text-[#0a0a0a] flex items-center justify-center shadow-[0_0_50px_rgba(245,242,237,0.2)]"
                      >
                        {isSpeaking ? <Volume2 size={32} /> : <Mic size={32} />}
                      </button>
                    </div>

                    <div className="flex gap-6">
                      <button 
                        onClick={() => setIsMuted(!isMuted)}
                        className={`p-4 rounded-full border transition-colors ${isMuted ? 'bg-red-900/20 border-red-500/50 text-red-500' : 'border-[#f5f2ed]/20 hover:bg-[#f5f2ed]/10'}`}
                      >
                        {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                      </button>
                      <button 
                        onClick={toggleConnection}
                        className="p-4 rounded-full border border-red-500/50 text-red-500 hover:bg-red-500/10 transition-colors"
                      >
                        <VolumeX size={20} />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="w-full max-w-md text-center lg:text-left">
              <h2 className="text-xl font-light text-[#f5f2ed]/90 mb-4">
                {isConnected ? (isSpeaking ? "Kenzy's Assistant is speaking..." : "Listening to you...") : "Speak with Kenzy's AI Assistant"}
              </h2>
              <p className="text-sm text-[#f5f2ed]/50 leading-relaxed">
                Ask about her experience at Azza Fahmy, her studies at ESMOD Paris, or her skills in fashion business.
              </p>
            </div>
          </section>

          {/* Right: Resume Highlights */}
          <section className="space-y-8">
            <div className="p-8 rounded-3xl border border-[#f5f2ed]/10 bg-[#f5f2ed]/5 backdrop-blur-md">
              <div className="flex items-center gap-3 mb-6">
                <Briefcase size={18} className="text-[#f5f2ed]/60" />
                <h3 className="text-xs uppercase tracking-[0.2em] font-semibold">Experience</h3>
              </div>
              <div className="space-y-6">
                <div className="border-l border-[#f5f2ed]/20 pl-4">
                  <h4 className="text-sm font-medium">Sales & Merchandising Intern</h4>
                  <p className="text-xs text-[#f5f2ed]/50">Azza Fahmy, Cairo • 2025</p>
                </div>
                <div className="border-l border-[#f5f2ed]/20 pl-4">
                  <h4 className="text-sm font-medium">Fashion Week Showroom Intern</h4>
                  <p className="text-xs text-[#f5f2ed]/50">Maison Pyramide, Paris • 2024</p>
                </div>
              </div>
            </div>

            <div className="p-8 rounded-3xl border border-[#f5f2ed]/10 bg-[#f5f2ed]/5 backdrop-blur-md">
              <div className="flex items-center gap-3 mb-6">
                <GraduationCap size={18} className="text-[#f5f2ed]/60" />
                <h3 className="text-xs uppercase tracking-[0.2em] font-semibold">Education</h3>
              </div>
              <div className="space-y-6">
                <div className="border-l border-[#f5f2ed]/20 pl-4">
                  <h4 className="text-sm font-medium">Undergraduate in Fashion Business</h4>
                  <p className="text-xs text-[#f5f2ed]/50">ESMOD ISEM, Paris • Present</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 rounded-3xl border border-[#f5f2ed]/10 bg-[#f5f2ed]/5 backdrop-blur-md">
                <Award size={18} className="text-[#f5f2ed]/60 mb-4" />
                <h4 className="text-[10px] uppercase tracking-wider font-bold mb-2">Certifications</h4>
                <p className="text-[11px] text-[#f5f2ed]/70">Inside LVMH • IELTS</p>
              </div>
              <div className="p-6 rounded-3xl border border-[#f5f2ed]/10 bg-[#f5f2ed]/5 backdrop-blur-md">
                <User size={18} className="text-[#f5f2ed]/60 mb-4" />
                <h4 className="text-[10px] uppercase tracking-wider font-bold mb-2">Languages</h4>
                <p className="text-[11px] text-[#f5f2ed]/70">EN • AR • FR</p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <footer className="mt-auto pt-12 border-t border-[#f5f2ed]/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-[10px] uppercase tracking-widest text-[#f5f2ed]/40">© 2026 Kenzy Youssef Portfolio</p>
          <div className="flex gap-8">
            <a href="#" className="text-[10px] uppercase tracking-widest text-[#f5f2ed]/40 hover:text-[#f5f2ed] transition-colors">LinkedIn</a>
            <a href="#" className="text-[10px] uppercase tracking-widest text-[#f5f2ed]/40 hover:text-[#f5f2ed] transition-colors">Contact</a>
          </div>
        </footer>
      </main>
    </div>
  );
}
