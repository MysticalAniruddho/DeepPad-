
import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Note } from '../types';
import { Save, Image as ImageIcon, Trash2, List, Type, Sparkles } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';

interface EditorProps {
  note: Note;
  onUpdate: (updates: Partial<Note>) => void;
  onDelete: (id: string) => void;
}

const Editor: React.FC<EditorProps> = ({ note, onUpdate, onDelete }) => {
  const [content, setContent] = useState(note.content);
  const [title, setTitle] = useState(note.title);
  const [isRefining, setIsRefining] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setContent(note.content);
    setTitle(note.title);
  }, [note.id]);

  const handleAutoSave = (newTitle: string, newContent: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      onUpdate({ title: newTitle, content: newContent, updatedAt: Date.now() });
    }, 500);
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    handleAutoSave(e.target.value, content);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    handleAutoSave(title, e.target.value);
  };

  const refineWithGemini = async () => {
    setIsRefining(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Refine this note for clarity and better structure. Maintain the same tone but improve grammar and organization. Output only the refined markdown content:\n\n${content}`,
        config: { temperature: 0.7 }
      });
      if (response.text) {
        setContent(response.text);
        onUpdate({ content: response.text, updatedAt: Date.now() });
      }
    } catch (err) {
      console.error("Gemini refinement failed", err);
    } finally {
      setIsRefining(false);
    }
  };

  return (
    <motion.div 
      key={note.id}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex flex-col h-full bg-black"
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors">
            <List size={20} />
          </button>
          <button className="p-2 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors">
            <ImageIcon size={20} />
          </button>
          <button 
            onClick={refineWithGemini}
            disabled={isRefining}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${isRefining ? 'bg-blue-500/20 text-blue-400 animate-pulse' : 'bg-blue-600 text-white hover:bg-blue-500'}`}
          >
            <Sparkles size={14} />
            {isRefining ? 'Refining...' : 'AI Refine'}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => onDelete(note.id)}
            className="p-2 hover:bg-red-500/10 rounded-lg text-slate-400 hover:text-red-500 transition-colors"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="flex-1 flex flex-col overflow-hidden px-10 py-8">
        <input
          type="text"
          value={title}
          onChange={handleTitleChange}
          placeholder="Note Title"
          className="text-4xl font-bold bg-transparent border-none outline-none mb-6 placeholder:text-white/10"
        />
        <textarea
          value={content}
          onChange={handleContentChange}
          placeholder="Start typing..."
          className="flex-1 bg-transparent border-none outline-none resize-none text-lg leading-relaxed text-slate-300 placeholder:text-white/10 mono"
        />
      </div>

      <div className="px-10 py-4 border-t border-white/5 flex items-center justify-between text-[10px] uppercase tracking-widest text-slate-500 font-bold">
        <span>{content.length} characters</span>
        <span>Last updated {new Date(note.updatedAt).toLocaleTimeString()}</span>
      </div>
    </motion.div>
  );
};

export default Editor;
