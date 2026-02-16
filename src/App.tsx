import { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import { generateLevel, getStrategyHint } from './services/geminiService';
import { LevelData, GameState } from './types';
import { Sparkles, BrainCircuit, RefreshCw, AlertTriangle } from 'lucide-react';

function App() {
    const [levelData, setLevelData] = useState<LevelData | null>(null);
    const [gameState, setGameState] = useState<GameState>({
        status: 'idle',
        score: 0,
        shots: 0,
        maxShots: 5,
        level: 1
    });

    const [prompt, setPrompt] = useState('A tall stone tower with wood support');
    const [isGenerating, setIsGenerating] = useState(false);
    const [hint, setHint] = useState<string | null>(null);
    const [isGettingHint, setIsGettingHint] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Initial Load (Fallback Level)
    useEffect(() => {
        // Basic fallback level if no AI
        const fallbackLevel: LevelData = {
            name: "Training Ground",
            blocks: [
                { id: 'b1', type: 'wood', x: 600, y: 560, width: 40, height: 40, density: 0.001 },
                { id: 'b2', type: 'wood', x: 600, y: 520, width: 40, height: 40, density: 0.001 },
                { id: 'b3', type: 'stone', x: 600, y: 480, width: 60, height: 20, density: 0.005 }
            ],
            enemies: [
                { id: 'e1', x: 600, y: 450, radius: 15 }
            ]
        };
        setLevelData(fallbackLevel);
    }, []);

    const handleGenerateLevel = async () => {
        if (!prompt.trim()) return;
        setIsGenerating(true);
        setError(null);
        setHint(null);

        try {
            const data = await generateLevel(prompt);
            if (data) {
                setLevelData(data);
                setGameState(prev => ({ ...prev, status: 'playing', shots: 0, score: 0 }));
            } else {
                setError("Failed to generate level. Check API Key.");
            }
        } catch (e) {
            setError("AI Service unavailable.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleGetHint = async () => {
        setIsGettingHint(true);
        const worldState = `Level: ${levelData?.name}, Shots fired: ${gameState.shots}`;
        const strategy = await getStrategyHint(worldState);
        setHint(strategy);
        setIsGettingHint(false);
    };

    return (
        <div className="w-full h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden">
            {/* Header / HUD */}
            <header className="absolute top-0 left-0 w-full p-4 z-10 flex justify-between items-start pointer-events-none">

                {/* Left: Branding & status */}
                <div className="flex flex-col gap-2 pointer-events-auto">
                    <h1 className="text-2xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
                        AI Slingshot
                    </h1>
                    <div className="flex items-center gap-4 text-sm bg-slate-900/50 backdrop-blur-md p-2 rounded-lg border border-slate-700">
                        <span className="text-slate-400">Score: <b className="text-white">{gameState.score}</b></span>
                        <span className="text-slate-400">Shots: <b className="text-white">{gameState.shots}/{gameState.maxShots}</b></span>
                    </div>
                </div>

                {/* Right: AI Controls */}
                <div className="flex flex-col gap-2 items-end pointer-events-auto max-w-sm">

                    {/* Strategy Panel */}
                    <button
                        onClick={handleGetHint}
                        disabled={isGettingHint}
                        className="flex items-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/30 transition-all"
                    >
                        <BrainCircuit size={16} />
                        {isGettingHint ? 'Analyzing...' : 'Get Strategy Hint'}
                    </button>

                    {hint && (
                        <div className="bg-emerald-950/80 backdrop-blur-md border border-emerald-500/30 p-3 rounded-lg text-xs w-64 animate-in fade-in slide-in-from-right-5 mb-2">
                            <p className="font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                                <Sparkles size={12} /> AI Strategy
                            </p>
                            {hint}
                        </div>
                    )}

                    {/* Level Generator */}
                    <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700 p-3 rounded-xl shadow-2xl w-80">
                        <label className="text-xs text-slate-400 mb-2 block font-medium uppercase tracking-wider">
                            AI Level Architect
                        </label>
                        <div className="flex gap-2 mb-2">
                            <input
                                type="text"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Describe a level..."
                                className="flex-1 bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerateLevel()}
                            />
                            <button
                                onClick={handleGenerateLevel}
                                disabled={isGenerating}
                                className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-sm disabled:opacity-50 transition-colors"
                            >
                                {isGenerating ? <RefreshCw className="animate-spin" size={16} /> : <Sparkles size={16} />}
                            </button>
                        </div>
                        {error && (
                            <p className="text-xs text-red-400 flex items-center gap-1 mt-1">
                                <AlertTriangle size={12} /> {error}
                            </p>
                        )}
                    </div>
                </div>
            </header>

            {/* Game Area */}
            <main className="flex-1 relative z-0">
                <GameCanvas
                    levelData={levelData}
                    onScore={(points: number) => setGameState(prev => ({ ...prev, score: prev.score + points }))}
                    onShot={() => setGameState(prev => ({ ...prev, shots: prev.shots + 1 }))}
                />
            </main>

        </div>
    )
}

export default App
