
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, Folder as FolderIcon, Shield, Menu, X, Ghost, Settings, KeyRound, Check, ChevronRight } from 'lucide-react';
import { Note, NoteType, Folder } from './types';
import Editor from './components/Editor';
import PatternLock from './components/PatternLock';
import { verifyPattern } from './services/crypto';

type PatternFlow = 'UNLOCK' | 'VERIFY_OLD' | 'SET_NEW' | 'CONFIRM_NEW' | null;

const App: React.FC = () => {
  // --- STATE ---
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('deeppad_notes');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [vaultPattern, setVaultPattern] = useState<number[]>(() => {
    const saved = localStorage.getItem('deeppad_pattern');
    return saved ? JSON.parse(saved) : [0, 1, 2, 4, 6, 7, 8]; // Default Z pattern
  });

  const [folders] = useState<Folder[]>([
    { id: '1', name: 'Work', type: NoteType.STANDARD },
    { id: '2', name: 'Personal', type: NoteType.STANDARD },
    { id: '3', name: 'Ideas', type: NoteType.STANDARD },
  ]);

  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Vault & Security States
  const [isVaultLocked, setIsVaultLocked] = useState(true);
  const [patternFlow, setPatternFlow] = useState<PatternFlow>(null);
  const [tempPattern, setTempPattern] = useState<number[] | null>(null);
  
  // Stealth Mode Logic
  const [isStealthMode, setIsStealthMode] = useState(() => {
    const saved = localStorage.getItem('deeppad_stealth_mode');
    return saved === null ? true : saved === 'true'; // Default to true
  });
  const [isVaultEntryRevealed, setIsVaultEntryRevealed] = useState(() => {
    return localStorage.getItem('deeppad_vault_revealed') === 'true';
  });

  const logoPressTimer = useRef<NodeJS.Timeout | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem('deeppad_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('deeppad_pattern', JSON.stringify(vaultPattern));
  }, [vaultPattern]);

  useEffect(() => {
    localStorage.setItem('deeppad_stealth_mode', isStealthMode.toString());
  }, [isStealthMode]);

  useEffect(() => {
    localStorage.setItem('deeppad_vault_revealed', isVaultEntryRevealed.toString());
  }, [isVaultEntryRevealed]);

  // --- DERIVED DATA ---
  const filteredNotes = useMemo(() => {
    return notes.filter(n => {
      const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            n.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFolder = !activeFolderId || n.folderId === activeFolderId;
      const isVisibleType = isVaultLocked ? n.type === NoteType.STANDARD : true;
      
      return matchesSearch && matchesFolder && isVisibleType;
    }).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, searchQuery, activeFolderId, isVaultLocked]);

  const activeNote = useMemo(() => 
    notes.find(n => n.id === activeNoteId), 
  [notes, activeNoteId]);

  // --- ACTIONS ---
  const createNote = (type: NoteType = NoteType.STANDARD) => {
    const newNote: Note = {
      id: Math.random().toString(36).substr(2, 9),
      title: '',
      content: '',
      updatedAt: Date.now(),
      folderId: activeFolderId,
      type: type,
      tags: []
    };
    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
  };

  const updateNote = (id: string, updates: Partial<Note>) => {
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  };

  const deleteNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    if (activeNoteId === id) setActiveNoteId(null);
  };

  // --- VAULT LOGIC ---
  const handleLogoDown = () => {
    if (!isStealthMode) return;
    logoPressTimer.current = setTimeout(() => {
      setIsVaultEntryRevealed(true);
      if (window.navigator.vibrate) window.navigator.vibrate([10, 50, 10]);
    }, 2000);
  };

  const handleLogoUp = () => {
    if (logoPressTimer.current) clearTimeout(logoPressTimer.current);
  };

  const handlePatternComplete = (pattern: number[]) => {
    switch (patternFlow) {
      case 'UNLOCK':
        if (verifyPattern(pattern, vaultPattern)) {
          setIsVaultLocked(false);
          setPatternFlow(null);
        } else {
          alert("Invalid Pattern");
        }
        break;
      
      case 'VERIFY_OLD':
        if (verifyPattern(pattern, vaultPattern)) {
          setPatternFlow('SET_NEW');
        } else {
          alert("Incorrect current pattern");
          setPatternFlow(null);
        }
        break;

      case 'SET_NEW':
        if (pattern.length < 4) {
          alert("Pattern too short (minimum 4 dots)");
          return;
        }
        setTempPattern(pattern);
        setPatternFlow('CONFIRM_NEW');
        break;

      case 'CONFIRM_NEW':
        if (tempPattern && verifyPattern(pattern, tempPattern)) {
          setVaultPattern(pattern);
          setPatternFlow(null);
          setTempPattern(null);
          alert("Pattern updated successfully");
        } else {
          alert("Patterns do not match. Try again.");
          setPatternFlow('SET_NEW');
        }
        break;
    }
  };

  const getPatternTitle = () => {
    switch (patternFlow) {
      case 'UNLOCK': return "Unlock Vault";
      case 'VERIFY_OLD': return "Confirm Old Pattern";
      case 'SET_NEW': return "Draw New Pattern";
      case 'CONFIRM_NEW': return "Confirm New Pattern";
      default: return "Draw Pattern";
    }
  };

  // Vault entry visibility determines if the user can see the "Ghost Vault" button
  const isVaultEntryVisible = !isStealthMode || isVaultEntryRevealed;

  return (
    <div className="flex h-screen bg-black text-white selection:bg-blue-500/30 overflow-hidden">
      
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-r border-white/5 flex flex-col bg-slate-900/20 backdrop-blur-md"
          >
            {/* App Header */}
            <div className="p-6 flex items-center justify-between">
              <div 
                className={`flex items-center gap-3 select-none ${isStealthMode ? 'cursor-help' : 'cursor-default'}`}
                onMouseDown={handleLogoDown}
                onMouseUp={handleLogoUp}
                onTouchStart={handleLogoDown}
                onTouchEnd={handleLogoUp}
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-900/20">D</div>
                <h1 className="font-bold tracking-tighter text-xl">DeePPad</h1>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            {/* Folders */}
            <div className="px-4 py-2 flex-1 overflow-y-auto space-y-1">
              <button 
                onClick={() => setActiveFolderId(null)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${!activeFolderId ? 'bg-white/10 text-white font-medium' : 'text-slate-400 hover:bg-white/5'}`}
              >
                <Menu size={18} />
                <span>All Notes</span>
              </button>
              
              <div className="pt-4 pb-2 px-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Collections</div>
              {folders.map(f => (
                <button 
                  key={f.id}
                  onClick={() => setActiveFolderId(f.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeFolderId === f.id ? 'bg-white/10 text-white font-medium' : 'text-slate-400 hover:bg-white/5'}`}
                >
                  <FolderIcon size={18} />
                  <span>{f.name}</span>
                </button>
              ))}

              {/* Private Space Section */}
              {isVaultEntryVisible && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-1">
                  <div className="px-4 pb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Security</div>
                  <button 
                    onClick={() => isVaultLocked ? setPatternFlow('UNLOCK') : setIsVaultLocked(true)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${!isVaultLocked ? 'bg-red-500/10 text-red-400' : 'text-slate-400 hover:bg-white/5'}`}
                  >
                    {isVaultLocked ? <Ghost size={18} /> : <Shield size={18} />}
                    <span className="font-medium">{isVaultLocked ? 'Unlock Vault' : 'Lock Vault'}</span>
                  </button>
                </motion.div>
              )}
            </div>

            {/* Footer Settings */}
            <div className="p-4 border-t border-white/5">
                <button 
                  onClick={() => setIsSettingsOpen(true)}
                  className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white transition-colors w-full"
                >
                    <Settings size={18} />
                    <span className="text-sm font-medium">Settings</span>
                </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Note List */}
      <div className="w-80 border-r border-white/5 flex flex-col bg-black">
        {/* Search */}
        <div className="p-4 flex gap-2">
            {!isSidebarOpen && (
                <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-white/5 rounded-lg text-slate-400">
                    <Menu size={20} />
                </button>
            )}
            <div className="flex-1 relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input 
                    type="text" 
                    placeholder="Search notes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-900/50 border border-white/5 rounded-xl py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500/50 transition-colors"
                />
            </div>
        </div>

        {/* Notes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredNotes.map(n => (
            <motion.div
              layout
              key={n.id}
              onClick={() => setActiveNoteId(n.id)}
              className={`p-4 rounded-2xl cursor-pointer transition-all duration-200 border ${activeNoteId === n.id ? 'bg-blue-600/10 border-blue-500/30' : 'bg-white/5 border-transparent hover:border-white/10'}`}
            >
              <h3 className={`font-semibold mb-1 truncate ${activeNoteId === n.id ? 'text-blue-400' : 'text-slate-200'}`}>
                {n.title || "Untitled Note"}
              </h3>
              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                {n.content || "No additional content"}
              </p>
              <div className="mt-3 flex items-center justify-between text-[10px] text-slate-600 font-bold uppercase tracking-wider">
                <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                {n.type === NoteType.PRIVATE && <Shield size={10} className="text-red-500" />}
              </div>
            </motion.div>
          ))}
          {filteredNotes.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-slate-600 text-sm italic">
                No notes found
            </div>
          )}
        </div>

        {/* Create Button */}
        <div className="p-4">
          <button 
            onClick={() => createNote(isVaultLocked ? NoteType.STANDARD : NoteType.PRIVATE)}
            className="w-full py-4 bg-white text-black rounded-2xl flex items-center justify-center gap-2 font-bold hover:bg-slate-200 transition-colors active:scale-95 duration-75"
          >
            <Plus size={20} />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 relative">
        <AnimatePresence mode="wait">
          {activeNote ? (
            <Editor 
              key={activeNote.id}
              note={activeNote} 
              onUpdate={(updates) => updateNote(activeNote.id, updates)}
              onDelete={deleteNote}
            />
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center p-12 text-center"
            >
              <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center mb-6">
                <Search size={40} className="text-slate-700" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Select a note to view</h2>
              <p className="text-slate-500 max-w-xs">High-performance writing, mathematically secured thoughts. Start creating now.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* --- MODALS --- */}

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="p-6 border-b border-white/5 flex items-center justify-between">
                <h2 className="text-xl font-bold">Settings</h2>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-full text-slate-500 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-8">
                {/* Security Section */}
                <section>
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Vault & Security</h3>
                  <div className="space-y-4">
                    {/* Stealth Mode Toggle */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                          <Ghost size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Stealth Mode</p>
                          <p className="text-[10px] text-slate-500">Hide vault until logo is long-pressed</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          setIsStealthMode(!isStealthMode);
                          if (!isStealthMode) setIsVaultEntryRevealed(false);
                        }}
                        className={`w-12 h-6 rounded-full transition-colors relative ${isStealthMode ? 'bg-blue-600' : 'bg-slate-700'}`}
                      >
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${isStealthMode ? 'left-7' : 'left-1'}`} />
                      </button>
                    </div>

                    {/* Change Pattern Trigger */}
                    <button 
                      onClick={() => {
                        setIsSettingsOpen(false);
                        setPatternFlow('VERIFY_OLD');
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-all border border-transparent hover:border-white/10 group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/10 text-purple-400 rounded-lg">
                          <KeyRound size={20} />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-medium">Change Pattern</p>
                          <p className="text-[10px] text-slate-500">Update vault access drawing</p>
                        </div>
                      </div>
                      <ChevronRight size={18} className="text-slate-600 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </section>

                {/* About Section */}
                <section>
                  <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Application</h3>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Version</span>
                      <span className="text-slate-300">1.2.0 (Stable)</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Storage Used</span>
                      <span className="text-slate-300">{(JSON.stringify(notes).length / 1024).toFixed(2)} KB</span>
                    </div>
                  </div>
                </section>
              </div>

              <div className="p-6 bg-slate-950 border-t border-white/5">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="w-full py-3 bg-white text-black rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pattern Lock Flow Modal */}
      <AnimatePresence>
        {patternFlow !== null && (
          <PatternLock 
            onComplete={handlePatternComplete} 
            onCancel={() => {
              setPatternFlow(null);
              setTempPattern(null);
            }}
            title={getPatternTitle()}
          />
        )}
      </AnimatePresence>

      {/* Lock Button Overlay (When vault is open) */}
      {!isVaultLocked && (
          <button 
            onClick={() => setIsVaultLocked(true)}
            className="fixed bottom-8 right-8 w-16 h-16 rounded-full bg-red-600 text-white shadow-2xl flex items-center justify-center hover:bg-red-500 transition-colors active:scale-90 z-[50]"
          >
              <Shield size={28} />
          </button>
      )}
    </div>
  );
};

export default App;
