import { useState, useEffect } from 'react';
import mermaid from 'mermaid';
import plantumlEncoder from 'plantuml-encoder';
import { AlertCircle, CheckCircle, RefreshCw, Copy, Image, Settings, Eraser } from 'lucide-react';
import { mermaidToPlantUML } from './utils/converter';

// Initialize mermaid configuration
mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'loose',
});

const THEMES = [
  { id: 'default', name: 'Default' },
  { id: 'plain', name: 'Plain' },
  { id: 'cyborg', name: 'Cyborg (Dark)' },
  { id: 'materia', name: 'Materia' },
  { id: 'sketchit', name: 'SketchIt' },
  { id: 'spacelab', name: 'Spacelab' },
  { id: 'superhero', name: 'Superhero' },
  { id: 'united', name: 'United' },
];

function App() {
  const [mermaidCode, setMermaidCode] = useState(`sequenceDiagram
    participant Alice
    participant Bob
    Alice->>Bob: Hello Bob, how are you?
    Bob-->>Alice: I am good thanks!
    note right of Bob: Bob thinks
    Bob->>Alice: Checking...`);
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(true);

  // PlantUML State
  const [plantUmlCode, setPlantUmlCode] = useState('');
  const [plantUmlUrl, setPlantUmlUrl] = useState('');
  
  // Settings
  const [theme, setTheme] = useState('default');
  const [handwritten, setHandwritten] = useState(false);
  const [shadow, setShadow] = useState(true);
  const [serverUrl, setServerUrl] = useState('https://www.plantuml.com/plantuml');
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const validate = async () => {
      try {
        if (!mermaidCode.trim()) {
          setIsValid(false);
          setError("Please enter some Mermaid code");
          return;
        }
        await mermaid.parse(mermaidCode);
        setIsValid(true);
        setError(null);
      } catch (e: any) {
        setIsValid(false);
        const message = e.message || "Syntax error";
        setError(message);
      }
    };
    
    const timer = setTimeout(() => {
      validate();
    }, 500);

    return () => clearTimeout(timer);
  }, [mermaidCode]);

  const handleConvert = () => {
    if (!isValid) return;

    let puml = mermaidToPlantUML(mermaidCode);
    
    // Inject configuration
    let config = "";
    if (theme !== 'default') {
        config += `!theme ${theme}\n`;
    }
    config += `skinparam handwritten ${handwritten}\n`;
    config += `skinparam shadow ${shadow}\n`;
    
    // Add config after @startuml
    puml = puml.replace("@startuml", `@startuml\n${config}`);

    setPlantUmlCode(puml);

    try {
        const encoded = plantumlEncoder.encode(puml);
        setPlantUmlUrl(`${serverUrl}/svg/${encoded}`);
    } catch (e) {
        console.error("Failed to encode PlantUML", e);
    }
  };

  const copyToClipboard = () => {
      navigator.clipboard.writeText(plantUmlCode);
      // Could add toast notification here
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="bg-white shadow-sm px-6 py-4 border-b border-gray-200 flex justify-between items-center z-10">
        <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
          <span>🧜‍♀️</span> Mermaid to PlantUML Converter
        </h1>
        <button 
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 text-gray-500 hover:bg-gray-100 rounded-full"
            title="Settings"
        >
            <Settings size={20} />
        </button>
      </header>

      {/* Settings Modal/Panel (Simplified as inline for now or absolute) */}
      {showSettings && (
          <div className="absolute top-16 right-6 w-80 bg-white shadow-lg border border-gray-200 rounded-lg p-4 z-20">
              <h3 className="font-semibold mb-2">Server Settings</h3>
              <label className="block text-sm text-gray-600 mb-1">PlantUML Server URL</label>
              <input 
                  type="text" 
                  value={serverUrl} 
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded text-sm mb-2" 
              />
              <p className="text-xs text-gray-400">Default: https://www.plantuml.com/plantuml</p>
          </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Panel: Input */}
        <div className="flex-1 flex flex-col border-r border-gray-200 bg-white min-w-0">
          <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
             <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">Mermaid Input</h2>
             <div className="flex items-center gap-2">
                <button
                    onClick={() => setMermaidCode('')}
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-gray-200 rounded transition-colors mr-2"
                    title="Clear Input"
                >
                    <Eraser size={14} />
                </button>
                {isValid ? (
                  <span className="flex items-center text-xs text-green-600 font-medium">
                    <CheckCircle size={14} className="mr-1" /> Valid
                  </span>
                ) : (
                  <span className="flex items-center text-xs text-red-600 font-medium">
                    <AlertCircle size={14} className="mr-1" /> Invalid
                  </span>
                )}
             </div>
          </div>
          <div className="flex-1 relative">
            <textarea
              className={`absolute inset-0 w-full h-full p-4 font-mono text-sm outline-none resize-none leading-relaxed ${isValid ? 'bg-white' : 'bg-red-50'}`}
              value={mermaidCode}
              onChange={(e) => setMermaidCode(e.target.value)}
              spellCheck="false"
              placeholder="Paste your Mermaid sequence diagram here..."
            />
          </div>
          {/* Error Message Area */}
          {!isValid && error && (
            <div className="bg-red-100 border-t border-red-200 p-3 text-xs text-red-700 font-mono overflow-auto max-h-32">
              {error}
            </div>
          )}
        </div>

        {/* Right Panel: Preview & Options */}
        <div className="flex-1 flex flex-col bg-gray-50 min-w-0">
          <div className="bg-gray-100 px-4 py-2 border-b border-gray-200 flex justify-between items-center">
             <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wide">PlantUML Preview</h2>
          </div>
           
          {/* Toolbar */}
          <div className="bg-white p-2 border-b border-gray-200 flex flex-wrap gap-2 items-center">
              <button 
                  onClick={handleConvert}
                  disabled={!isValid}
                  className={`px-3 py-1.5 flex items-center gap-2 text-sm rounded transition-colors ${isValid ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                  <RefreshCw size={14} /> Convert
              </button>
              
              <div className="w-px h-6 bg-gray-300 mx-2"></div>

              <select 
                value={theme} 
                onChange={(e) => setTheme(e.target.value)}
                className="text-sm border border-gray-300 rounded px-2 py-1.5 bg-white focus:border-blue-500 outline-none"
              >
                  {THEMES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>

              <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={handwritten} 
                    onChange={(e) => setHandwritten(e.target.checked)} 
                    className="rounded text-blue-600"
                  />
                  Handwritten
              </label>

              <label className="flex items-center gap-1.5 text-sm text-gray-700 cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={shadow} 
                    onChange={(e) => setShadow(e.target.checked)} 
                    className="rounded text-blue-600"
                  />
                  Shadow
              </label>

              <div className="flex-1"></div>

              {plantUmlCode && (
                  <button 
                    onClick={copyToClipboard}
                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded"
                    title="Copy PlantUML Code"
                  >
                      <Copy size={18} />
                  </button>
              )}
          </div>

          <div className="flex-1 p-4 overflow-auto bg-gray-50 flex items-center justify-center">
             {plantUmlUrl ? (
                 <div className="flex flex-col items-center w-full h-full">
                     <img src={plantUmlUrl} alt="PlantUML Diagram" className="max-w-full h-auto shadow-md bg-white p-2 rounded" />
                     {plantUmlCode && (
                         <div className="mt-8 w-full max-w-2xl">
                            <h3 className="text-xs font-semibold text-gray-500 uppercase mb-1">Generated PlantUML Code</h3>
                            <pre className="text-xs bg-gray-800 text-gray-300 p-3 rounded overflow-auto max-h-40 whitespace-pre-wrap font-mono">
                                {plantUmlCode}
                            </pre>
                         </div>
                     )}
                 </div>
             ) : (
                 <div className="text-gray-400 text-sm flex flex-col items-center">
                     <Image size={48} className="mb-2 opacity-20" />
                     <span>Diagram will be rendered here...</span>
                     <span className="text-xs mt-1">Click "Convert" to generate</span>
                 </div>
             )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
