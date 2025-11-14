// For now, using a mock implementation due to SDK browser compatibility issues
// In production, this would use the real Arkiv SDK server-side

// Arkiv configuration - Using testnet
const PRIVATE_KEY = '0x75e34550a16a25daf69a2a965d1fd6fce726923950242a932eb43e212d43a405';
const RPC_URL = 'https://mendoza.hoodi.arkiv.network/rpc';
const WS_URL = 'wss://mendoza.hoodi.arkiv.network/rpc/ws';

// Text encoder for data
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Mock storage for demo purposes (would be replaced with real Arkiv calls)
let mockArkivStorage: any[] = [];

console.log('Arkiv service initialized with account:', PRIVATE_KEY.slice(0, 10) + '...');

// Graffiti data interface
export interface GraffitiData {
  text_content: string;
  font_style: string;
  color: string;
  size: number;
  position_x: number;
  position_y: number;
  rotation: number;
  artist?: string;
}

// Store graffiti text in Arkiv (mock implementation for demo)
export async function storeGraffiti(data: GraffitiData) {
  try {
    console.log('🔗 Storing graffiti to Arkiv:', data);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const entityKey = `arkiv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const entity = {
      id: entityKey,
      text_content: data.text_content,
      font_style: data.font_style,
      color: data.color,
      size: data.size,
      position_x: data.position_x,
      position_y: data.position_y,
      rotation: data.rotation,
      artist: data.artist || 'anonymous',
      timestamp: Date.now(),
      expires_at: Date.now() + (72 * 60 * 60 * 1000) // 72 hours
    };

    mockArkivStorage.push(entity);

    console.log('✅ Stored graffiti with key:', entityKey);
    console.log('📊 Total entities in mock Arkiv:', mockArkivStorage.length);

    return entityKey;
  } catch (error) {
    console.error('Failed to store graffiti in Arkiv:', error);
    throw error;
  }
}

// Load all active graffiti from Arkiv (mock implementation for demo)
export async function loadGraffiti(): Promise<any[]> {
  try {
    console.log('🔍 Loading graffiti from Arkiv...');

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));

    // Filter out expired entities
    const currentTime = Date.now();
    const activeGraffiti = mockArkivStorage.filter(entity => entity.expires_at > currentTime);

    console.log('📊 Found', activeGraffiti.length, 'active graffiti entities');

    return activeGraffiti;
  } catch (error) {
    console.error('Failed to load graffiti from Arkiv:', error);
    return [];
  }
}

// Subscribe to new graffiti (using polling for now)
export function subscribeToGraffiti(callback: (graffiti: any[]) => void, interval: number = 5000) {
  const poll = async () => {
    const graffiti = await loadGraffiti();
    callback(graffiti);
  };

  // Initial load
  poll();

  // Poll for updates
  const intervalId = setInterval(poll, interval);

  // Return cleanup function
  return () => clearInterval(intervalId);
}

// Delete graffiti (note: Arkiv doesn't support deletion, entities expire naturally)
export async function deleteGraffiti(entityKey: string) {
  console.log('Note: Arkiv entities cannot be deleted, they expire naturally after 72 hours');
  // In a real app, you might mark it as deleted with an attribute update
  return Promise.resolve();
}