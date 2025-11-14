// Graffiti Stroke Replay and Reconstruction Utilities
// Integrates with Arkiv-indexed data and smart contract events

export interface BrushStrokeData {
  session_id: number;
  artist: string;
  tool_type: number; // 0=spray, 1=wide, 2=regular
  color: number;     // RGB hex value
  size: number;
  stroke_data: [number, number][]; // Coordinate pairs
  timestamp: number;
  block_number: number;
  transaction_hash: string;
}

export interface GraffitiSessionData {
  session_id: number;
  artist: string;
  ipfs_hash: string;
  thumbnail_hash: string;
  stroke_count: number;
  created_at_timestamp: number;
  expires_at_timestamp: number;
  block_number: number;
  transaction_hash: string;
}

export enum ToolType {
  SprayCan = 0,
  WideMarker = 1,
  RegularMarker = 2
}

// Convert font style to contract format
export const fontStyleToContract = (fontStyle: string): string => {
  return fontStyle.toLowerCase();
};

// Convert hex color to RGB number for contract
export const colorToContract = (hexColor: string): number => {
  const hex = hexColor.replace('#', '');
  return parseInt(hex, 16);
};

// Convert contract RGB number back to hex
export const contractToColor = (rgbNumber: number): string => {
  return '#' + rgbNumber.toString(16).padStart(6, '0').toUpperCase();
};

// Replay graffiti from stroke data
export class GraffitiReplay {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private strokes: BrushStrokeData[] = [];
  private isReplaying: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  // Load strokes from Arkiv database
  async loadStrokes(sessionId: number): Promise<void> {
    try {
      // Query Arkiv API for stroke data
      const response = await fetch(`/api/arkiv/strokes/${sessionId}`);
      const data = await response.json();

      this.strokes = data.sort((a: BrushStrokeData, b: BrushStrokeData) =>
        a.timestamp - b.timestamp
      );
    } catch (error) {
      console.error('Failed to load strokes:', error);
    }
  }

  // Replay all strokes at once (fast reconstruction)
  replayInstant(): void {
    this.clearCanvas();

    for (const stroke of this.strokes) {
      this.drawStroke(stroke);
    }
  }

  // Replay strokes with animation (time-lapse effect)
  async replayAnimated(speedMultiplier: number = 10): Promise<void> {
    if (this.strokes.length === 0) return;

    this.isReplaying = true;
    this.clearCanvas();

    const startTime = this.strokes[0].timestamp;

    for (let i = 0; i < this.strokes.length && this.isReplaying; i++) {
      const stroke = this.strokes[i];
      const relativeTime = (stroke.timestamp - startTime) / speedMultiplier;

      // Wait for the relative time to pass
      if (i > 0) {
        const prevStroke = this.strokes[i - 1];
        const timeDiff = (stroke.timestamp - prevStroke.timestamp) / speedMultiplier;
        await this.delay(timeDiff);
      }

      this.drawStroke(stroke);
    }

    this.isReplaying = false;
  }

  // Stop animated replay
  stopReplay(): void {
    this.isReplaying = false;
  }

  // Draw individual stroke on canvas
  private drawStroke(strokeData: BrushStrokeData): void {
    const ctx = this.ctx;
    const color = contractToColor(strokeData.color);

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalCompositeOperation = 'source-over';

    const coordinates = strokeData.stroke_data;

    switch (strokeData.tool_type) {
      case ToolType.SprayCan:
        this.drawSprayStroke(coordinates, strokeData.size, color);
        break;

      case ToolType.WideMarker:
        this.drawWideMarkerStroke(coordinates, strokeData.size, color);
        break;

      case ToolType.RegularMarker:
        this.drawRegularMarkerStroke(coordinates, strokeData.size, color);
        break;
    }

    ctx.globalAlpha = 1;
  }

  private drawSprayStroke(coordinates: [number, number][], size: number, color: string): void {
    const ctx = this.ctx;

    for (const [x, y] of coordinates) {
      const sprayDensity = size * 4;
      const sprayRadius = size * 1.5;

      for (let i = 0; i < sprayDensity; i++) {
        const offsetX = (Math.random() - 0.5) * sprayRadius;
        const offsetY = (Math.random() - 0.5) * sprayRadius;
        const distance = Math.sqrt(offsetX * offsetX + offsetY * offsetY);
        const dotSize = Math.random() * 3 + 2;

        const opacity = Math.max(0.3, 1 - (distance / sprayRadius)) * (Math.random() * 0.4 + 0.4);

        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(x + offsetX, y + offsetY, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawWideMarkerStroke(coordinates: [number, number][], size: number, color: string): void {
    const ctx = this.ctx;
    ctx.globalAlpha = 0.7;

    for (let i = 0; i < coordinates.length; i++) {
      const [x, y] = coordinates[i];

      let angle = 0;
      if (i > 0) {
        const [prevX, prevY] = coordinates[i - 1];
        const dx = x - prevX;
        const dy = y - prevY;
        angle = Math.atan2(dy, dx);
      }

      ctx.save();
      const markerWidth = size;
      const markerHeight = size * 0.3;

      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillRect(-markerWidth/2, -markerHeight/2, markerWidth, markerHeight);
      ctx.restore();
    }
  }

  private drawRegularMarkerStroke(coordinates: [number, number][], size: number, color: string): void {
    const ctx = this.ctx;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (coordinates.length > 1) {
      ctx.beginPath();
      const [startX, startY] = coordinates[0];
      ctx.moveTo(startX, startY);

      for (let i = 1; i < coordinates.length; i++) {
        const [x, y] = coordinates[i];
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (coordinates.length === 1) {
      const [x, y] = coordinates[0];
      ctx.beginPath();
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private clearCanvas(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, Math.max(10, ms)));
  }
}

// Stroke data collection and batching for real-time collaboration
export class StrokeCollector {
  private strokes: [number, number][] = [];
  private batchTimer: NodeJS.Timeout | null = null;
  private onBatch: (coordinates: [number, number][]) => void;

  constructor(onBatch: (coordinates: [number, number][]) => void) {
    this.onBatch = onBatch;
  }

  addPoint(x: number, y: number): void {
    this.strokes.push([Math.round(x), Math.round(y)]);

    // Clear existing timer
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
    }

    // Set new timer to batch after 100ms of inactivity
    this.batchTimer = setTimeout(() => {
      this.flushBatch();
    }, 100);

    // Also flush if we have too many points
    if (this.strokes.length >= 50) {
      this.flushBatch();
    }
  }

  private flushBatch(): void {
    if (this.strokes.length > 0) {
      this.onBatch([...this.strokes]);
      this.strokes = [];
    }

    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }
  }

  finishStroke(): void {
    this.flushBatch();
  }
}

// Smart contract integration helpers for text graffiti
export class TextGraffitiContract {
  private contract: any; // Polkadot contract instance

  constructor(contract: any) {
    this.contract = contract;
  }

  async placeTextGraffiti(
    text: string,
    fontStyle: string,
    color: string,
    size: number,
    x: number,
    y: number,
    rotation: number = 0
  ): Promise<number> {
    try {
      const result = await this.contract.tx.placeTextGraffiti(
        text,
        fontStyleToContract(fontStyle),
        colorToContract(color),
        size,
        Math.round(x),
        Math.round(y),
        Math.round(rotation)
      );
      return result.value; // Returns message_id
    } catch (error) {
      console.error('Failed to place text graffiti:', error);
      throw error;
    }
  }

  async getActiveMessages(): Promise<number[]> {
    try {
      const result = await this.contract.query.getActiveMessages();
      return result.value;
    } catch (error) {
      console.error('Failed to get active messages:', error);
      return [];
    }
  }

  async getMessage(messageId: number): Promise<any> {
    try {
      const result = await this.contract.query.getMessage(messageId);
      return result.value;
    } catch (error) {
      console.error('Failed to get message:', error);
      return null;
    }
  }
}

// Arkiv API integration for text graffiti
export class ArkivTextAPI {
  private baseUrl: string;

  constructor(baseUrl: string = '/api/arkiv') {
    this.baseUrl = baseUrl;
  }

  // Get all active text graffiti for wall display
  async getActiveGraffiti(): Promise<any[]> {
    const currentTime = Date.now();
    const response = await fetch(
      `${this.baseUrl}/text-graffiti?expires_at_gt=${currentTime}`
    );
    return response.json();
  }

  // Get recent graffiti additions
  async getRecentGraffiti(limit: number = 50): Promise<any[]> {
    const currentTime = Date.now();
    const response = await fetch(
      `${this.baseUrl}/text-graffiti?expires_at_gt=${currentTime}&sort=timestamp_desc&limit=${limit}`
    );
    return response.json();
  }

  // Get graffiti by specific artist
  async getArtistGraffiti(artistAddress: string): Promise<any[]> {
    const currentTime = Date.now();
    const response = await fetch(
      `${this.baseUrl}/text-graffiti?artist=${artistAddress}&expires_at_gt=${currentTime}&sort=timestamp_desc`
    );
    return response.json();
  }

  // Get graffiti by font style
  async getFontStyleGraffiti(fontStyle: string): Promise<any[]> {
    const currentTime = Date.now();
    const response = await fetch(
      `${this.baseUrl}/text-graffiti?font_style=${fontStyle}&expires_at_gt=${currentTime}&sort=timestamp_desc`
    );
    return response.json();
  }

  // Subscribe to real-time text graffiti updates
  subscribeToGraffiti(onGraffiti: (graffiti: any) => void): () => void {
    // WebSocket or Server-Sent Events implementation
    const ws = new WebSocket(`${this.baseUrl.replace('http', 'ws')}/text-graffiti/live`);

    ws.onmessage = (event) => {
      const graffiti = JSON.parse(event.data);
      onGraffiti(graffiti);
    };

    return () => ws.close();
  }
}