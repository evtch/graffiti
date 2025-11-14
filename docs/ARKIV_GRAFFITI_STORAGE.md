# Graffiti Storage Strategy with Arkiv

## Overview
This document outlines how to store graffiti/brush data on Polkadot and index it with Arkiv for efficient querying and display.

## Storage Strategy: Hybrid Approach

### 1. Real-time Brush Stroke Events
**Purpose**: Enable live drawing collaboration and detailed replay
**Storage**: On-chain events that Arkiv can index in real-time

```rust
// Smart contract event
#[ink::event]
pub struct BrushStroke {
    #[ink(topic)]
    pub session_id: u32,
    #[ink(topic)]
    pub artist: AccountId,
    pub tool_type: u8, // 0=spray, 1=wide, 2=regular
    pub color: u32,    // RGB hex value
    pub size: u16,     // Brush size
    pub timestamp: u64,
    pub stroke_data: Vec<(u16, u16)>, // Compressed coordinate pairs
}
```

### 2. Session Completion Event
**Purpose**: Store final artwork with IPFS hash for permanent storage
**Storage**: On-chain event + IPFS

```rust
#[ink::event]
pub struct GraffitiCompleted {
    #[ink(topic)]
    pub session_id: u32,
    #[ink(topic)]
    pub artist: AccountId,
    pub ipfs_hash: String,    // Full image stored on IPFS
    pub thumbnail_hash: String, // Small preview image
    pub stroke_count: u32,    // Total strokes in artwork
    pub created_at: u64,     // Timestamp
    pub expires_at: u64,     // 72-hour expiry
}
```

## Data Flow Architecture

### 1. Drawing Phase (Real-time)
```
User draws → Frontend captures strokes → Smart contract emits BrushStroke events → Arkiv indexes events → Live updates to other users
```

### 2. Save Phase (Completion)
```
User saves → Frontend uploads to IPFS → Smart contract emits GraffitiCompleted → Arkiv indexes final artwork → Display in gallery
```

### 3. Query Phase (Display)
```
Frontend queries Arkiv → Gets indexed events → Reconstructs artwork OR loads from IPFS hash
```

## Arkiv Configuration

### Schema Definition
```yaml
# arkiv.yml
entities:
  - name: BrushStroke
    table: brush_strokes
    events:
      - name: BrushStroke
        block_range: [latest-1000, latest]

  - name: GraffitiSession
    table: graffiti_sessions
    events:
      - name: GraffitiCompleted
        block_range: [latest-1000, latest]
```

### Database Schema
```sql
-- Arkiv will create these tables
CREATE TABLE brush_strokes (
    id SERIAL PRIMARY KEY,
    session_id INTEGER,
    artist TEXT,
    tool_type SMALLINT,
    color INTEGER,
    size SMALLINT,
    stroke_data JSONB, -- Array of [x,y] coordinates
    timestamp BIGINT,
    block_number BIGINT,
    transaction_hash TEXT
);

CREATE TABLE graffiti_sessions (
    id SERIAL PRIMARY KEY,
    session_id INTEGER UNIQUE,
    artist TEXT,
    ipfs_hash TEXT,
    thumbnail_hash TEXT,
    stroke_count INTEGER,
    created_at BIGINT,
    expires_at BIGINT,
    block_number BIGINT,
    transaction_hash TEXT
);
```

## Frontend Implementation

### 1. Stroke Capture & Batching
```typescript
interface StrokeData {
  sessionId: number;
  toolType: ToolType;
  color: string;
  size: number;
  points: [number, number][]; // Compressed coordinates
}

// Batch strokes every 100ms or 10 points
const batchStrokes = (strokes: StrokeData[]) => {
  // Send to smart contract
  contract.emit_brush_strokes(strokes);
};
```

### 2. IPFS Upload on Save
```typescript
const saveToIPFS = async (canvasData: string) => {
  // Upload full canvas image
  const imageHash = await ipfs.add(canvasData);

  // Create thumbnail
  const thumbnailData = createThumbnail(canvasData, 200, 200);
  const thumbnailHash = await ipfs.add(thumbnailData);

  // Save to smart contract
  contract.complete_graffiti(sessionId, imageHash, thumbnailHash);
};
```

### 3. Arkiv Query Interface
```typescript
// Get live stroke updates
const subscribeToStrokes = (sessionId: number) => {
  return arkiv.subscribe(`
    SELECT * FROM brush_strokes
    WHERE session_id = $1
    ORDER BY timestamp ASC
  `, [sessionId]);
};

// Get completed artworks
const getGraffitiGallery = () => {
  return arkiv.query(`
    SELECT * FROM graffiti_sessions
    WHERE expires_at > $1
    ORDER BY created_at DESC
  `, [Date.now()]);
};
```

## Benefits of This Approach

### 1. Real-time Collaboration
- Live stroke events enable multiple users to see drawing in real-time
- Low latency updates through Arkiv indexing
- Detailed replay capability

### 2. Permanent Storage
- IPFS ensures artwork survives beyond 72-hour expiry
- Immutable proof of creation on blockchain
- Thumbnail generation for efficient gallery display

### 3. Efficient Querying
- Arkiv provides SQL-like interface for complex queries
- Can filter by artist, time period, tool type, etc.
- Supports real-time subscriptions

### 4. Scalability
- Stroke batching reduces transaction costs
- IPFS handles large image data off-chain
- Arkiv handles indexing without blockchain query limits

## Implementation Priority

### Phase 1 (MVP)
1. ✅ Basic brush stroke capture in frontend
2. ⏳ Smart contract with BrushStroke events
3. ⏳ Simple Arkiv configuration
4. ⏳ IPFS integration for final save

### Phase 2 (Enhanced)
1. Real-time collaboration via Arkiv subscriptions
2. Gallery view with thumbnail grid
3. Stroke replay functionality
4. Artist profiles and statistics

### Phase 3 (Advanced)
1. NFT minting for completed artworks
2. Collaborative multi-user canvases
3. Time-lapse video generation
4. Advanced filtering and search

## Technical Considerations

### Gas Optimization
- Batch multiple strokes in single transaction
- Compress coordinate data using delta encoding
- Use events instead of storage for temporary data

### Performance
- Limit stroke frequency (max 10 per second)
- Use efficient coordinate compression
- Implement client-side prediction for smooth drawing

### Data Retention
- Automatic cleanup of expired sessions
- IPFS pinning strategy for permanent artworks
- Backup mechanisms for critical data

This architecture provides a robust foundation for storing and querying graffiti data while leveraging Arkiv's powerful indexing capabilities.