import { useState, useRef, useEffect } from 'react';
// Commented out for demo to avoid Buffer compatibility issues
// import { web3Accounts, web3Enable } from '@polkadot/extension-dapp';
// import { ApiPromise, WsProvider } from '@polkadot/api';
// import { TextGraffitiContract, colorToContract } from './utils/graffitiReplay';
import * as arkivService from './services/arkiv';

export enum GraffitiFont {
  Bubble = 'bubble',
  Wildstyle = 'wildstyle',
  Stencil = 'stencil',
  Marker = 'marker',
  Spray = 'spray',
  Block = 'block'
}

interface GraffitiText {
  id: string;
  text: string;
  font: GraffitiFont;
  color: string;
  size: number;
  x: number;
  y: number;
  rotation: number;
}

interface Account {
  address: string;
  meta: { name?: string; source: string };
}

function App() {
  const wallRef = useRef<HTMLDivElement>(null);

  // Current text being created
  const [currentText, setCurrentText] = useState('');
  const [currentFont, setCurrentFont] = useState<GraffitiFont>(GraffitiFont.Bubble);
  const [currentColor, setCurrentColor] = useState('#FF0000');
  const [currentSize, setCurrentSize] = useState(48);
  const [currentRotation, setCurrentRotation] = useState(0);

  // All text elements on the wall
  const [graffitiTexts, setGraffitiTexts] = useState<GraffitiText[]>([]);
  const [selectedText, setSelectedText] = useState<string | null>(null);

  // Wallet state
  const [account, setAccount] = useState<Account | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Contract state (disabled for demo)
  // const [contract, setContract] = useState<any>(null);
  // const [textGraffitiContract, setTextGraffitiContract] = useState<TextGraffitiContract | null>(null);

  // WebSocket for real-time updates
  const [ws, setWs] = useState<WebSocket | null>(null);

  // Storage mode toggle
  const [useArkiv, setUseArkiv] = useState(false);

  // Modern graffiti color palette
  const colorPalette = [
    '#FF0000', '#FF6B00', '#FFD700', '#00FF00', '#00FFFF', '#0080FF', '#8000FF', '#FF00FF',
    '#FF69B4', '#32CD32', '#1E90FF', '#9932CC', '#FF1493', '#00CED1', '#FFA500', '#8A2BE2',
    '#000000', '#FFFFFF', '#808080', '#C0C0C0', '#800000', '#008000', '#000080', '#800080'
  ];

  const fontSizes = [24, 36, 48, 64, 80, 96];

  // Load existing graffiti on mount
  useEffect(() => {
    if (useArkiv) {
      loadGraffitiFromRealArkiv();
    } else {
      loadGraffitiFromArkiv();
      setupWebSocket();
    }

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [useArkiv]);

  // Load graffiti from real Arkiv
  const loadGraffitiFromRealArkiv = async () => {
    try {
      const data = await arkivService.loadGraffiti();

      // Convert Arkiv data to our GraffitiText format
      const loadedTexts = data.map((item: any, index: number) => ({
        id: `${item.id}_${index}`, // Ensure unique IDs
        text: item.text_content,
        font: item.font_style,
        color: item.color,
        size: item.size,
        x: item.position_x,
        y: item.position_y,
        rotation: item.rotation || 0
      }));

      setGraffitiTexts(loadedTexts);
    } catch (error) {
      console.error('Failed to load graffiti from real Arkiv:', error);
    }
  };

  // Load graffiti from mock Arkiv API
  const loadGraffitiFromArkiv = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/arkiv/text-graffiti');
      const data = await response.json();

      // Convert Arkiv data to our GraffitiText format
      const loadedTexts = data.map((item: any) => ({
        id: item.message_id.toString(),
        text: item.text_content,
        font: item.font_style,
        color: item.color,
        size: item.size,
        x: item.position_x,
        y: item.position_y,
        rotation: item.rotation || 0
      }));

      setGraffitiTexts(loadedTexts);
    } catch (error) {
      console.error('Failed to load graffiti from Arkiv:', error);
    }
  };

  // Setup WebSocket for real-time updates
  const setupWebSocket = () => {
    const websocket = new WebSocket('ws://localhost:8080');

    websocket.onopen = () => {
      console.log('Connected to Arkiv WebSocket');
    };

    websocket.onmessage = (event) => {
      const message = JSON.parse(event.data);

      switch (message.type) {
        case 'initial_state':
          // Initial state already loaded via REST API
          break;
        case 'new_graffiti':
          const newText: GraffitiText = {
            id: message.data.message_id.toString(),
            text: message.data.text_content,
            font: message.data.font_style,
            color: message.data.color,
            size: message.data.size,
            x: message.data.position_x,
            y: message.data.position_y,
            rotation: message.data.rotation || 0
          };
          setGraffitiTexts(prev => [...prev, newText]);
          break;
        case 'delete_graffiti':
          setGraffitiTexts(prev => prev.filter(t => t.id !== message.data.message_id.toString()));
          break;
        case 'clear_all':
          setGraffitiTexts([]);
          break;
      }
    };

    websocket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    websocket.onclose = () => {
      console.log('WebSocket disconnected');
      // Attempt to reconnect after 3 seconds
      setTimeout(setupWebSocket, 3000);
    };

    setWs(websocket);
  };

  // Font styles mapping
  const fontStyles = {
    [GraffitiFont.Bubble]: {
      fontFamily: '"Comic Sans MS", cursive',
      fontWeight: '900',
      textShadow: '4px 4px 0px rgba(0,0,0,0.5), -2px -2px 0px rgba(255,255,255,0.3)',
      letterSpacing: '2px'
    },
    [GraffitiFont.Wildstyle]: {
      fontFamily: '"Impact", sans-serif',
      fontWeight: '900',
      textShadow: '3px 3px 0px rgba(0,0,0,0.8), 6px 6px 0px rgba(0,0,0,0.3)',
      letterSpacing: '-1px',
      transform: 'skew(-10deg)'
    },
    [GraffitiFont.Stencil]: {
      fontFamily: '"Courier New", monospace',
      fontWeight: '900',
      textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
      letterSpacing: '4px'
    },
    [GraffitiFont.Marker]: {
      fontFamily: '"Marker Felt", fantasy',
      fontWeight: '400',
      textShadow: '2px 2px 0px rgba(0,0,0,0.5)',
      letterSpacing: '1px'
    },
    [GraffitiFont.Spray]: {
      fontFamily: '"Arial Black", sans-serif',
      fontWeight: '900',
      textShadow: '0px 0px 8px currentColor, 2px 2px 4px rgba(0,0,0,0.5)',
      letterSpacing: '3px',
      filter: 'blur(0.5px)'
    },
    [GraffitiFont.Block]: {
      fontFamily: '"Arial Black", sans-serif',
      fontWeight: '900',
      textShadow: '4px 4px 0px rgba(0,0,0,1), 8px 8px 0px rgba(0,0,0,0.3)',
      letterSpacing: '1px'
    }
  };

  const connectWallet = async () => {
    setIsConnecting(true);
    try {
      // Mock wallet connection for demo
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate loading

      const mockAccount = {
        address: '5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY',
        meta: { name: 'Demo Account', source: 'polkadot-js' }
      };

      setAccount(mockAccount);
      console.log('✅ Mock wallet connected:', mockAccount.address);

    } catch (error) {
      console.error('Wallet connection error:', error);
      alert('Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    console.log('❌ Mock wallet disconnected');
  };

  // Add text to wall when user clicks and save to storage
  const addTextToWall = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentText.trim()) return;

    const wall = wallRef.current;
    if (!wall) return;

    const rect = wall.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (useArkiv) {
      // Save to real Arkiv
      try {
        const entityKey = await arkivService.storeGraffiti({
          text_content: currentText,
          font_style: currentFont,
          color: currentColor,
          size: currentSize,
          position_x: x,
          position_y: y,
          rotation: currentRotation,
          artist: account?.address || 'anonymous'
        });

        // Add locally with the entity key as ID
        const newText: GraffitiText = {
          id: `arkiv_${entityKey}_${Date.now()}`, // Ensure unique ID
          text: currentText,
          font: currentFont,
          color: currentColor,
          size: currentSize,
          x,
          y,
          rotation: currentRotation
        };
        setGraffitiTexts(prev => [...prev, newText]);
        setCurrentText('');

        // No need to reload immediately as we just added it locally
      } catch (error) {
        console.error('Error saving to real Arkiv:', error);
      }
    } else {
      // Save to mock Arkiv API
      try {
        const response = await fetch('http://localhost:3001/api/arkiv/text-graffiti', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text_content: currentText,
            font_style: currentFont,
            color: currentColor,
            size: currentSize,
            position_x: x,
            position_y: y,
            rotation: currentRotation,
            artist: account?.address || 'anonymous'
          })
        });

        if (response.ok) {
          // The WebSocket will automatically update the display
          setCurrentText(''); // Clear input after placing
        } else {
          console.error('Failed to save graffiti');
        }
      } catch (error) {
        console.error('Error saving graffiti:', error);
        // Fallback: add locally even if save fails
        const newText: GraffitiText = {
          id: Date.now().toString(),
          text: currentText,
          font: currentFont,
          color: currentColor,
          size: currentSize,
          x,
          y,
          rotation: currentRotation
        };
        setGraffitiTexts(prev => [...prev, newText]);
        setCurrentText('');
      }
    }
  };

  // Remove text from wall and Arkiv
  const removeText = async (id: string) => {
    try {
      await fetch(`http://localhost:3001/api/arkiv/text-graffiti/${id}`, {
        method: 'DELETE'
      });
      // WebSocket will handle the UI update
    } catch (error) {
      console.error('Error removing graffiti:', error);
      // Fallback: remove locally even if delete fails
      setGraffitiTexts(prev => prev.filter(text => text.id !== id));
    }
    setSelectedText(null);
  };

  // Clear all text from wall and Arkiv
  const clearWall = async () => {
    try {
      await fetch('http://localhost:3001/api/arkiv/text-graffiti', {
        method: 'DELETE'
      });
      // WebSocket will handle the UI update
    } catch (error) {
      console.error('Error clearing wall:', error);
      // Fallback: clear locally even if delete fails
      setGraffitiTexts([]);
    }
    setSelectedText(null);
  };

  // Save graffiti to blockchain (demo function)
  const saveToBlockchain = async () => {
    if (!account || graffitiTexts.length === 0) {
      alert('Please connect wallet and add some graffiti first');
      return;
    }

    try {
      console.log('💎 Saving graffiti to blockchain...', graffitiTexts);
      // Simulate blockchain save
      await new Promise(resolve => setTimeout(resolve, 2000));

      alert(`✅ ${graffitiTexts.length} graffiti text(s) saved to blockchain!`);
    } catch (error) {
      console.error('Failed to save to blockchain:', error);
      alert('Failed to save graffiti to blockchain');
    }
  };

  // Get font style for rendering
  const getFontStyle = (text: GraffitiText) => ({
    ...fontStyles[text.font],
    color: text.color,
    fontSize: `${text.size}px`,
    transform: `${fontStyles[text.font].transform || ''} rotate(${text.rotation}deg)`,
    position: 'absolute' as const,
    left: `${text.x}px`,
    top: `${text.y}px`,
    cursor: 'pointer',
    userSelect: 'none' as const,
    whiteSpace: 'nowrap' as const
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-pink-900">
      {/* Bold Header */}
      <div className="bg-black/20 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <h1 className="text-6xl font-black text-center text-white tracking-tight">
            HACKATHON GRAFFITI
          </h1>
        </div>
      </div>

      {/* Text Controls Toolbar */}
      <div className="bg-black/30 backdrop-blur-xl border-b-4 border-purple-400">
        <div className="max-w-7xl mx-auto px-6 py-6">

          {/* Text Input */}
          <div className="flex flex-wrap items-center gap-6 mb-6">
            <div className="flex items-center gap-4">
              <span className="text-white font-black text-lg">TEXT:</span>
              <input
                type="text"
                value={currentText}
                onChange={(e) => setCurrentText(e.target.value)}
                placeholder="Type your graffiti..."
                className="px-6 py-3 text-2xl font-bold bg-white/10 backdrop-blur-sm text-white placeholder-white/50 border-2 border-white/20 rounded-2xl focus:border-cyan-400 focus:outline-none min-w-[300px]"
                maxLength={50}
              />
            </div>

            {/* Font Selection */}
            <div className="flex gap-2">
              {Object.values(GraffitiFont).map((font) => (
                <button
                  key={font}
                  onClick={() => setCurrentFont(font)}
                  className={`px-6 py-3 rounded-2xl font-black transition-all transform hover:scale-105 ${
                    currentFont === font
                      ? 'bg-gradient-to-r from-cyan-500 to-purple-600 text-white shadow-2xl scale-105'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                  style={{ ...fontStyles[font], fontSize: '16px', transform: 'none' }}
                >
                  {font.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Size Selection */}
            <div className="flex items-center gap-4">
              <span className="text-white font-black text-lg">SIZE:</span>
              <div className="flex gap-2">
                {fontSizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setCurrentSize(size)}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all transform hover:scale-110 ${
                      currentSize === size
                        ? 'bg-yellow-400 text-black scale-110 shadow-2xl'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    <span className="font-black">{size}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Storage Toggle */}
            <div className="flex items-center gap-3 ml-auto">
              <button
                onClick={() => setUseArkiv(!useArkiv)}
                className={`px-4 py-2 font-bold rounded-xl transition-all ${
                  useArkiv
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-500 text-white'
                }`}
                title={useArkiv ? 'Using Arkiv blockchain storage (demo)' : 'Using local mock storage with real-time sync'}
              >
                {useArkiv ? '🔗 ARKIV' : '💾 LOCAL'}
              </button>
            </div>

            {/* Wallet & Actions */}
            <div className="flex gap-3">
              {account ? (
                <div className="flex items-center gap-3 bg-green-500/20 px-4 py-2 rounded-2xl backdrop-blur-sm">
                  <div className="text-white">
                    <div className="font-bold">{account.meta.name || 'ACCOUNT'}</div>
                    <div className="text-xs opacity-80">{account.address.slice(0, 8)}...</div>
                  </div>
                  <button
                    onClick={disconnectWallet}
                    className="px-4 py-2 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600"
                  >
                    ✖
                  </button>
                </div>
              ) : (
                <button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-black rounded-2xl hover:from-purple-600 hover:to-blue-600 disabled:opacity-50 text-lg"
                >
                  {isConnecting ? 'CONNECTING...' : '🔗 CONNECT'}
                </button>
              )}

              <button
                onClick={clearWall}
                className="px-6 py-3 bg-red-500 text-white font-black rounded-2xl hover:bg-red-600 text-lg"
              >
                🗑️ CLEAR
              </button>
              <button
                onClick={saveToBlockchain}
                disabled={!account || graffitiTexts.length === 0}
                className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white font-black rounded-2xl hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-lg"
              >
                💎 SAVE
              </button>
            </div>
          </div>

          {/* Color Palette */}
          <div>
            <span className="text-white font-black text-lg mb-3 block">COLORS:</span>
            <div className="flex gap-3 flex-wrap">
              {colorPalette.map((color, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentColor(color)}
                  className={`rounded-full transition-all transform hover:scale-125 ${
                    currentColor === color
                      ? 'scale-125 shadow-lg ring-4 ring-white ring-opacity-80'
                      : 'hover:shadow-md'
                  }`}
                  style={{ backgroundColor: color, width: '30px', height: '30px' }}
                />
              ))}
            </div>
          </div>

          {/* Preview */}
          {currentText && (
            <div className="mt-6">
              <span className="text-white font-black text-lg mb-3 block">PREVIEW:</span>
              <div
                className="inline-block p-4 bg-white/10 rounded-2xl backdrop-blur-sm"
                style={getFontStyle({
                  id: 'preview',
                  text: currentText,
                  font: currentFont,
                  color: currentColor,
                  size: currentSize,
                  x: 0,
                  y: 0,
                  rotation: 0
                })}
              >
                {currentText}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Graffiti Wall */}
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-black/20 backdrop-blur-sm rounded-3xl border-4 border-white/30 shadow-2xl">
          <div className="p-6">
            <div className="bg-white rounded-2xl border-4 border-black shadow-inner min-h-[600px] relative overflow-hidden">
              <div
                ref={wallRef}
                className="w-full h-full cursor-pointer"
                onClick={addTextToWall}
                style={{ minHeight: '600px' }}
              >
                {/* Instruction text when empty */}
                {graffitiTexts.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-gray-400 text-2xl font-bold text-center">
                      Type some text above, then click here to place it!
                      <div className="text-lg mt-2">✨ Click anywhere to add graffiti ✨</div>
                    </div>
                  </div>
                )}

                {/* Rendered graffiti text */}
                {graffitiTexts.map((text) => (
                  <div
                    key={text.id}
                    style={getFontStyle(text)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedText(selectedText === text.id ? null : text.id);
                    }}
                    className={`transition-all ${
                      selectedText === text.id ? 'ring-4 ring-cyan-400 ring-opacity-50' : ''
                    }`}
                  >
                    {text.text}
                    {selectedText === text.id && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeText(text.id);
                        }}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="text-center mt-6">
          <div className="inline-block bg-black/40 backdrop-blur-xl rounded-2xl px-8 py-4 border-4 border-purple-400">
            <div className="text-white font-black text-xl">
              FONT: {currentFont.toUpperCase()}
              <span className="mx-4 text-yellow-400">•</span>
              SIZE: {currentSize}px
              <span className="mx-4 text-yellow-400">•</span>
              <span
                className="inline-block w-6 h-6 rounded-full border-2 border-white mx-2 align-middle"
                style={{ backgroundColor: currentColor }}
              />
              {currentColor}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
