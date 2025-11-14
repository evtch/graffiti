import React, { useRef, useState, useEffect, MouseEvent, TouchEvent } from 'react';
import { ChromePicker } from 'react-color';
import { Spray, Paintbrush, Pen, Palette, Trash2, Upload, Wallet } from 'lucide-react';

export enum ToolType {
  SprayCan = 'spray',
  WideMarker = 'wide',
  RegularMarker = 'regular'
}

interface DrawingTool {
  type: ToolType;
  size: number;
  color: string;
}

interface GraffitiMessage {
  id: string;
  author: string;
  tool: ToolType;
  size: number;
  color: string;
  content: string;
  x: number;
  y: number;
  timestamp: number;
  expiryTime: number;
}

const GraffitiWall: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentTool, setCurrentTool] = useState<DrawingTool>({
    type: ToolType.RegularMarker,
    size: 5,
    color: '#FF0000'
  });
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [messages, setMessages] = useState<GraffitiMessage[]>([]);
  const [lastPosition, setLastPosition] = useState<{ x: number; y: number } | null>(null);

  // Modern graffiti color palette
  const colorPalette = [
    '#FF0000', '#FF6B00', '#FFD700', '#00FF00', '#00FFFF', '#0080FF', '#8000FF', '#FF00FF',
    '#FF69B4', '#32CD32', '#1E90FF', '#9932CC', '#FF1493', '#00CED1', '#FFA500', '#8A2BE2',
    '#000000', '#FFFFFF', '#808080', '#C0C0C0', '#800000', '#008000', '#000080', '#800080'
  ];

  useEffect(() => {
    const canvas = backgroundRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const img = new Image();
        img.src = '/concrete-wall.svg';
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
      }
    }
  }, []);

  const startDrawing = (e: MouseEvent<HTMLCanvasElement> | TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();

    let x, y;
    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: MouseEvent<HTMLCanvasElement> | TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    let x, y;

    if ('touches' in e) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    } else {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = currentTool.color;
      ctx.fillStyle = currentTool.color;

      // Calculate angle for wide marker based on movement direction
      let angle = 0;
      if (lastPosition) {
        const dx = x - lastPosition.x;
        const dy = y - lastPosition.y;
        angle = Math.atan2(dy, dx);
      }

      switch (currentTool.type) {
        case ToolType.SprayCan:
          // Improved spray effect with varying opacity and size
          ctx.globalAlpha = 0.1;
          const sprayDensity = currentTool.size * 3;
          for (let i = 0; i < sprayDensity; i++) {
            const offsetX = (Math.random() - 0.5) * currentTool.size * 2.5;
            const offsetY = (Math.random() - 0.5) * currentTool.size * 2.5;
            const dotSize = Math.random() * 3 + 1;
            const opacity = Math.random() * 0.3 + 0.1;

            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.arc(x + offsetX, y + offsetY, dotSize, 0, Math.PI * 2);
            ctx.fill();
          }
          break;

        case ToolType.WideMarker:
          // Realistic wide marker with angled strokes
          ctx.globalAlpha = 0.7;
          ctx.save();

          // Draw angled rectangular stroke
          const markerWidth = currentTool.size;
          const markerHeight = currentTool.size * 0.3;

          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.fillRect(-markerWidth/2, -markerHeight/2, markerWidth, markerHeight);

          // Add some texture variation
          ctx.globalAlpha = 0.3;
          ctx.fillRect(-markerWidth/2 + 2, -markerHeight/2, markerWidth - 4, markerHeight);

          ctx.restore();
          break;

        case ToolType.RegularMarker:
          // Smooth regular marker
          ctx.globalAlpha = 0.9;
          ctx.lineWidth = currentTool.size;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          if (lastPosition) {
            ctx.beginPath();
            ctx.moveTo(lastPosition.x, lastPosition.y);
            ctx.lineTo(x, y);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(x, y, currentTool.size / 2, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
      }

      ctx.globalAlpha = 1;
      setLastPosition({ x, y });
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    setLastPosition(null);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  };

  const saveGraffiti = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const imageData = canvas.toDataURL('image/png');

    console.log('Saving graffiti to blockchain...');
  };

  const toolSizes = {
    [ToolType.SprayCan]: [10, 20, 30],
    [ToolType.WideMarker]: [8, 15, 25],
    [ToolType.RegularMarker]: [2, 5, 10]
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-2">
            Polkadot Graffiti Wall
          </h1>
          <p className="text-gray-300 text-lg">Express yourself on the blockchain</p>
        </div>

        {/* Tool Selection Panel */}
        <div className="bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 mb-6 border border-gray-700">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

            {/* Drawing Tools */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold flex items-center gap-2">
                <Paintbrush size={20} />
                Tools
              </h3>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => setCurrentTool({ ...currentTool, type: ToolType.SprayCan })}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    currentTool.type === ToolType.SprayCan
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Spray size={20} />
                  Spray Can
                </button>
                <button
                  onClick={() => setCurrentTool({ ...currentTool, type: ToolType.WideMarker })}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    currentTool.type === ToolType.WideMarker
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Paintbrush size={20} />
                  Wide Marker
                </button>
                <button
                  onClick={() => setCurrentTool({ ...currentTool, type: ToolType.RegularMarker })}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                    currentTool.type === ToolType.RegularMarker
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg scale-105'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <Pen size={20} />
                  Regular Marker
                </button>
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold">Size</h3>
              <div className="flex gap-2">
                {toolSizes[currentTool.type].map((size, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTool({ ...currentTool, size })}
                    className={`px-4 py-2 rounded-xl transition-all duration-200 ${
                      currentTool.size === size
                        ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {['S', 'M', 'L'][index]}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Palette */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold flex items-center gap-2">
                <Palette size={20} />
                Colors
              </h3>
              <div className="grid grid-cols-8 gap-1">
                {colorPalette.map((color, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTool({ ...currentTool, color })}
                    className={`w-8 h-8 rounded-lg border-2 transition-all duration-200 hover:scale-110 ${
                      currentTool.color === color
                        ? 'border-white shadow-lg scale-110'
                        : 'border-gray-600 hover:border-gray-400'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="w-full px-3 py-2 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Palette size={16} />
                Custom Color
              </button>
              {showColorPicker && (
                <div className="absolute top-full mt-2 left-0 z-50">
                  <div
                    className="fixed inset-0"
                    onClick={() => setShowColorPicker(false)}
                  />
                  <ChromePicker
                    color={currentTool.color}
                    onChange={(color) => setCurrentTool({ ...currentTool, color: color.hex })}
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <h3 className="text-white font-semibold">Actions</h3>
              <div className="flex flex-col gap-2">
                <button
                  onClick={clearCanvas}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600/80 text-white rounded-xl hover:bg-red-600 transition-all duration-200"
                >
                  <Trash2 size={16} />
                  Clear Canvas
                </button>
                <button
                  onClick={saveGraffiti}
                  className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all duration-200 shadow-lg"
                >
                  <Upload size={16} />
                  Save to Chain
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="relative bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-4 mb-6 border border-gray-700">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <Paintbrush size={24} />
              Graffiti Canvas
            </h2>
            <p className="text-gray-400 text-sm">Draw your masterpiece on the blockchain</p>
          </div>

          <div className="relative overflow-auto rounded-xl border-2 border-gray-600" style={{ maxHeight: '70vh' }}>
            <canvas
              ref={backgroundRef}
              width={1200}
              height={600}
              className="absolute top-0 left-0"
              style={{
                backgroundImage: 'url(/concrete-wall.svg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            />
            <canvas
              ref={canvasRef}
              width={1200}
              height={600}
              className={`relative transition-all duration-200 ${
                currentTool.type === ToolType.SprayCan ? 'cursor-none' :
                currentTool.type === ToolType.WideMarker ? 'cursor-crosshair' :
                'cursor-pointer'
              }`}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              style={{ touchAction: 'none' }}
            />

            {/* Tool indicator overlay */}
            <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm">
              <span className="flex items-center gap-2">
                {currentTool.type === ToolType.SprayCan && <Spray size={16} />}
                {currentTool.type === ToolType.WideMarker && <Paintbrush size={16} />}
                {currentTool.type === ToolType.RegularMarker && <Pen size={16} />}
                {currentTool.type.replace('_', ' ')} • Size {currentTool.size} •
                <span
                  className="w-4 h-4 rounded border border-white ml-1"
                  style={{ backgroundColor: currentTool.color }}
                />
              </span>
            </div>
          </div>
        </div>

        {/* Messages Section */}
        <div className="bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-6 border border-gray-700">
          <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
              <span className="text-white text-sm">🎨</span>
            </div>
            Recent Graffiti
          </h2>
          <div className="text-gray-400">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Paintbrush size={32} className="text-gray-500" />
                </div>
                <p className="text-xl text-gray-500 mb-2">No graffiti yet</p>
                <p className="text-gray-600">Be the first to leave your mark on the blockchain!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {messages.map((msg) => (
                  <div key={msg.id} className="bg-gray-700/50 backdrop-blur-sm p-4 rounded-xl border border-gray-600 hover:border-purple-500 transition-all duration-200">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-6 h-6 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs">👤</span>
                      </div>
                      <p className="text-sm text-gray-300 font-mono">
                        {msg.author.slice(0, 6)}...{msg.author.slice(-4)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        ⏱️ {Math.floor((msg.expiryTime - Date.now()) / 3600000)}h left
                      </span>
                      <span className="flex items-center gap-1">
                        🎨 {msg.tool}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GraffitiWall;