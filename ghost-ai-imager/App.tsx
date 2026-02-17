
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { generateImageFromNanoBanana } from './services/geminiService';
import { ArtisticStyle, AspectRatio, GeneratedImage } from './types';
import { ARTISTIC_STYLES, ASPECT_RATIOS, Icons } from './constants';
import LoadingSpinner from './components/LoadingSpinner';

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<ArtisticStyle>('Photorealistic');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showManifest, setShowManifest] = useState(false);
  
  const [history, setHistory] = useState<GeneratedImage[]>([]);
  const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
  
  const [uploadedImage, setUploadedImage] = useState<{ data: string; mimeType: string; preview: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filterStyle, setFilterStyle] = useState<ArtisticStyle | 'All'>('All');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const resizeImage = (file: File): Promise<{ data: string, mimeType: string, preview: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1024;
          const MAX_HEIGHT = 1024;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          const base64 = dataUrl.split(',')[1];
          resolve({
            data: base64,
            mimeType: 'image/jpeg',
            preview: dataUrl
          });
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImage(file);
      setUploadedImage(resized);
      setError(null);
    } catch (err) {
      setError("Failed to process image layer.");
    }
  };

  const removeUploadedImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !uploadedImage) {
      setError("Input required: Provide a description or upload an image.");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const finalPrompt = prompt.trim() || "Analyze and enhance this visualization";
      const imageData = await generateImageFromNanoBanana(
        finalPrompt, 
        style, 
        aspectRatio,
        uploadedImage ? { data: uploadedImage.data, mimeType: uploadedImage.mimeType } : undefined
      );
      
      const newImage: GeneratedImage = {
        id: Date.now().toString(),
        url: imageData,
        prompt: finalPrompt,
        style,
        aspectRatio,
        timestamp: Date.now()
      };
      
      setCurrentImage(newImage);
      setHistory(prev => [newImage, ...prev].slice(0, 20));
    } catch (err: any) {
      setError(err.message || "Manifestation interrupted. Please refine your inputs.");
    } finally {
      setIsGenerating(false);
    }
  };

  const processedHistory = useMemo(() => {
    let result = [...history];
    if (filterStyle !== 'All') {
      result = result.filter(item => item.style === filterStyle);
    }
    result.sort((a, b) => sortOrder === 'newest' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp);
    return result;
  }, [history, filterStyle, sortOrder]);

  const downloadImage = (url: string, id: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghost-export-${id}.png`;
    a.click();
  };

  const manifestData = useMemo(() => {
    if (!currentImage) return null;
    const { url, ...meta } = currentImage;
    return JSON.stringify({
      status: "STABLE",
      engine: "GEMINI_2.5_FLASH_IMAGE",
      system_check: "OK",
      timestamp_epoch: meta.timestamp,
      manifest: {
        ...meta,
        data_stream: "[PROTECTED_BASE64_STREAM]"
      }
    }, null, 2);
  }, [currentImage]);

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-white selection:text-black">
      {/* Manifest Overlay / Code View */}
      {showManifest && currentImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-xl" onClick={() => setShowManifest(false)}></div>
          <div className="relative w-full max-w-3xl glass rounded-2xl border border-white/10 overflow-hidden shadow-[0_0_100px_rgba(255,255,255,0.05)]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-white/5">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <h3 className="text-[10px] font-bold uppercase tracking-[0.4em] font-mono">SYSTEM_MANIFEST.JSON</h3>
              </div>
              <button onClick={() => setShowManifest(false)} className="text-zinc-500 hover:text-white transition-colors">
                <Icons.X />
              </button>
            </div>
            <div className="p-8 max-h-[70vh] overflow-y-auto">
              <pre className="text-[11px] sm:text-xs font-mono text-zinc-400 leading-relaxed whitespace-pre-wrap">
                {manifestData}
              </pre>
            </div>
            <div className="px-6 py-3 bg-black/50 border-t border-white/5 text-[8px] font-mono text-zinc-600 uppercase tracking-widest flex justify-between">
              <span>Read_Only_Stream</span>
              <span>Encrypted_Socket: Active</span>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 glass py-4 px-8 mb-8 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-4">
          <Icons.Ghost />
          <div>
            <h1 className="text-lg font-bold tracking-[0.25em] uppercase">Ghost AI imager</h1>
            <p className="text-[9px] text-zinc-600 font-mono tracking-[0.3em]">PRO_EDITION // STABLE_CHANNEL</p>
          </div>
        </div>
        <div className="hidden md:flex items-center gap-4">
          <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500 bg-zinc-900/50 px-3 py-1.5 rounded-full border border-white/5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
            SYSTEM_ONLINE
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 pb-24">
        
        {/* Sidebar Controls */}
        <section className="lg:col-span-4 space-y-6">
          <div className="glass rounded-2xl p-6 space-y-6 ghost-border shadow-xl">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-500 border-b border-zinc-800 pb-3 flex justify-between items-center">
              <span>Configuration</span>
              <span className="text-[9px] text-zinc-700">01 / PARAMETERS</span>
            </h2>
            
            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Base Image Layer</label>
              {!uploadedImage ? (
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-12 border-2 border-dashed border-zinc-900 rounded-xl flex flex-col items-center justify-center gap-3 bg-black/40 hover:bg-zinc-900/40 hover:border-zinc-700 transition-all text-zinc-600 group"
                >
                  <div className="p-3 bg-zinc-900 rounded-lg group-hover:bg-zinc-800 transition-colors">
                    <Icons.Upload />
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] uppercase font-bold tracking-widest">Inject Visual Source</p>
                    <p className="text-[8px] mt-1 text-zinc-700 font-mono">PNG / JPG / WEBP MAX 5MB</p>
                  </div>
                  <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />
                </button>
              ) : (
                <div className="relative rounded-xl overflow-hidden border border-zinc-700 bg-black group shadow-lg">
                  <img src={uploadedImage.preview} className="w-full h-40 object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-500" />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px]">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] bg-white text-black px-3 py-1 rounded shadow-lg">Source Layer Active</span>
                  </div>
                  <button 
                    onClick={removeUploadedImage} 
                    className="absolute top-3 right-3 p-1.5 bg-red-950/80 hover:bg-red-600 rounded-md text-white shadow-xl transition-all"
                    title="Remove layer"
                  >
                    <Icons.X />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Creative Directive</label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={uploadedImage ? "How should the AI modify this layer?" : "Manifest your imagination..."}
                className="w-full h-32 px-4 py-4 bg-black border border-zinc-800 rounded-xl focus:border-white focus:ring-1 focus:ring-white/10 outline-none transition-all text-sm text-zinc-200 placeholder:text-zinc-800 leading-relaxed"
              />
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Aesthetic Preset</label>
                <div className="relative">
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value as ArtisticStyle)}
                    className="w-full px-4 py-3 bg-black border border-zinc-800 rounded-xl focus:border-white outline-none text-xs uppercase font-bold tracking-widest text-zinc-300 appearance-none cursor-pointer hover:bg-zinc-900 transition-colors"
                  >
                    {ARTISTIC_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-30 text-white">
                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">Viewport Scale</label>
                <div className="grid grid-cols-5 gap-2">
                  {ASPECT_RATIOS.map(ratio => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-3 text-[9px] font-bold rounded-lg border transition-all duration-300 ${aspectRatio === ratio ? 'bg-white border-white text-black shadow-lg scale-[1.05]' : 'bg-black border-zinc-800 text-zinc-600 hover:border-zinc-600 hover:text-zinc-400'}`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className={`w-full py-4 rounded-xl font-bold uppercase tracking-[0.3em] text-[10px] transition-all relative overflow-hidden group ${isGenerating ? 'bg-zinc-900 text-zinc-700' : 'bg-white text-black hover:bg-zinc-200 active:scale-[0.98]'}`}
            >
              <span className="relative z-10">{isGenerating ? 'Synthesizing Stream...' : 'Execute Manifestation'}</span>
            </button>

            {error && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <p className="text-[9px] font-mono text-red-500 uppercase p-4 bg-red-950/10 border border-red-900/20 rounded-xl leading-relaxed">
                  <span className="block font-bold mb-1">Runtime Exception:</span>
                  {error}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Main Viewport */}
        <section className="lg:col-span-8 space-y-8">
          <div 
            className={`glass rounded-2xl overflow-hidden min-h-[600px] flex flex-col ghost-border shadow-2xl transition-all duration-500 ${currentImage ? 'cursor-pointer hover:shadow-white/5 group' : ''}`}
            onClick={() => currentImage && setShowManifest(true)}
          >
            <div className="p-5 border-b border-zinc-900/50 flex items-center justify-between bg-black/60 backdrop-blur-md">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-3">
                <Icons.Image /> 
                <span className="opacity-50 tracking-[0.4em]">Primary_Viewport</span>
                {currentImage && <span className="text-[8px] bg-white/10 px-2 py-0.5 rounded opacity-100 group-hover:bg-white group-hover:text-black transition-colors">CLICK_FOR_MANIFEST</span>}
              </h2>
              {currentImage && (
                <button 
                  onClick={(e) => { e.stopPropagation(); downloadImage(currentImage.url, currentImage.id); }} 
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-white/5 rounded-lg text-[9px] font-bold uppercase tracking-[0.2em] flex items-center gap-2 transition-all shadow-lg active:scale-95"
                >
                  <Icons.Download /> Export_Archive
                </button>
              )}
            </div>

            <div className="flex-1 flex items-center justify-center p-8 bg-black/80 relative">
              {isGenerating ? (
                <LoadingSpinner />
              ) : currentImage ? (
                <div className="relative max-w-full animate-in fade-in zoom-in-95 duration-1000">
                  <img 
                    src={currentImage.url} 
                    className="max-w-full h-auto rounded-lg shadow-[0_0_80px_rgba(255,255,255,0.03)] border border-white/10 group-hover:border-white/20 transition-all" 
                    style={{ maxHeight: '70vh', objectFit: 'contain' }} 
                  />
                  <div className="mt-8 p-6 bg-zinc-950/90 rounded-2xl border border-zinc-900/50 text-zinc-400 text-xs font-light italic leading-relaxed backdrop-blur-md shadow-xl border-l-white/20 border-l-2">
                    <span className="text-[9px] font-mono uppercase text-zinc-600 block mb-2 not-italic tracking-widest">Metadata: {currentImage.style} // {currentImage.aspectRatio}</span>
                    "{currentImage.prompt}"
                  </div>
                </div>
              ) : (
                <div className="text-center space-y-8 py-12">
                  <img src="https://i.imghippo.com/files/UvUh4528kfA.png" className="w-24 h-24 mx-auto rounded-full opacity-10 grayscale brightness-150 animate-pulse" />
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-[0.5em] text-zinc-700">Awaiting Signal</h3>
                    <div className="h-[1px] w-12 bg-zinc-900 mx-auto"></div>
                    <p className="text-zinc-800 text-[10px] max-w-xs mx-auto uppercase tracking-widest leading-loose">Initialize parameters in the control cluster to generate visual data streams</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.3em] text-zinc-600 flex items-center gap-3">
                <Icons.History /> Session_Archive
              </h2>
              <div className="flex gap-2">
                <select 
                  value={filterStyle} 
                  onChange={(e) => setFilterStyle(e.target.value as any)} 
                  className="bg-black/50 border border-zinc-800 text-[9px] uppercase font-bold px-4 py-2 rounded-lg outline-none text-zinc-500 hover:border-zinc-700 transition-colors"
                >
                  <option value="All">Filter: Styles</option>
                  {ARTISTIC_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <button 
                  onClick={() => setSortOrder(o => o === 'newest' ? 'oldest' : 'newest')} 
                  className="bg-black/50 border border-zinc-800 text-[9px] uppercase font-bold px-4 py-2 rounded-lg text-zinc-500 hover:border-zinc-700 transition-colors"
                >
                  {sortOrder === 'newest' ? 'Sequence: Newest' : 'Sequence: Oldest'}
                </button>
              </div>
            </div>
            
            {processedHistory.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
                {processedHistory.map(item => (
                  <div 
                    key={item.id} 
                    className={`group relative rounded-xl overflow-hidden border transition-all duration-500 cursor-pointer shadow-lg ${currentImage?.id === item.id ? 'border-white ring-2 ring-white/10 scale-[1.02]' : 'border-zinc-900 hover:border-zinc-600'}`} 
                    onClick={() => setCurrentImage(item)}
                  >
                    <img src={item.url} className="w-full aspect-square object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-3">
                      <button 
                        onClick={(e) => { e.stopPropagation(); downloadImage(item.url, item.id); }} 
                        className="p-2 bg-white/10 backdrop-blur-md rounded-lg hover:bg-white hover:text-black transition-all shadow-xl"
                      >
                        <Icons.Download />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setHistory(h => h.filter(i => i.id !== item.id)); }} 
                        className="p-2 bg-red-950/50 backdrop-blur-md text-red-500 rounded-lg hover:bg-red-600 hover:text-white transition-all shadow-xl"
                      >
                        <Icons.Trash />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-zinc-900 rounded-2xl">
                <p className="text-[9px] uppercase font-bold text-zinc-800 tracking-[0.8em]">Archive_Void</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="fixed bottom-0 w-full glass py-4 px-8 text-[8px] font-mono text-zinc-700 flex justify-between uppercase tracking-[0.4em] z-50 border-t border-white/5 backdrop-blur-2xl">
        <div className="flex items-center gap-6">
          <span>Ghost AI Lab // Terminal_Session</span>
          <span className="hidden sm:inline opacity-30">Status: Secure</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="opacity-30">Node: Local_Cluster</span>
          <span>© 2025 // Manifest_Series</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
