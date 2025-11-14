# Graffiti Wall - Milestone Plan

## Project Overview

**Project Name**: Polkadot Graffiti Wall
**Track**: Polkadot Main Track
**Team**: [Your Team Name]
**Duration**: 48 hours

### Executive Summary

A decentralized graffiti wall application where users can express themselves through digital graffiti art. Messages are stored on-chain with Arkiv indexing, featuring automatic expiry after 72 hours. Future functionality includes NFT minting of entire graffiti walls.

## Milestone 1: Foundation & Infrastructure (Hours 0-16)

### Objectives
- Set up development environment
- Deploy base smart contracts
- Configure Arkiv indexer
- Establish blockchain connectivity

### Deliverables

#### 1.1 Smart Contract Development
- **Graffiti Storage Contract** (ink!)
  - Store message metadata (tool type, size, color, content, timestamp)
  - Implement expiry logic (72-hour TTL)
  - Event emission for Arkiv indexing

#### 1.2 Arkiv Indexer Setup
- Configure indexer for graffiti events
- Set up GraphQL API endpoints
- Implement message expiry tracking
- Database schema for graffiti data

#### 1.3 Development Environment
- Repository structure
- CI/CD pipeline setup
- Documentation framework
- Testing infrastructure

### Success Criteria
- [ ] Smart contract deployed to testnet
- [ ] Arkiv indexer syncing events
- [ ] GraphQL API returning test data
- [ ] Basic documentation complete

## Milestone 2: Core Application (Hours 16-32)

### Objectives
- Build interactive graffiti interface
- Implement wallet connectivity
- Create drawing tools
- Develop responsive UI

### Deliverables

#### 2.1 Frontend Application
- **Canvas Interface**
  - HTML5 Canvas implementation
  - Touch/mouse input handling
  - Tool selection (spray can, markers)
  - Color picker & size selector

#### 2.2 Wallet Integration
- Polkadot.js extension connection
- Account selection
- Transaction signing
- Balance display

#### 2.3 Drawing Tools
- **Spray Can**: Scatter effect, variable opacity
- **Wide Marker**: Bold strokes, solid color
- **Regular Marker**: Precise lines, consistent width
- Size variations (small, medium, large)
- Color palette (16+ colors)

#### 2.4 Message Submission
- Convert canvas to data format
- Submit to smart contract
- Handle transaction status
- Update UI on confirmation

### Success Criteria
- [ ] All drawing tools functional
- [ ] Wallet connection working
- [ ] Messages successfully stored on-chain
- [ ] Arkiv indexing new messages

## Milestone 3: Polish & Features (Hours 32-48)

### Objectives
- Implement message display system
- Add expiry visualization
- Optimize performance
- Complete testing

### Deliverables

#### 3.1 Message Display
- Retrieve messages from Arkiv
- Render on concrete wall background
- Layer management (z-index)
- Smooth scrolling/panning

#### 3.2 Expiry System
- Visual fade effect for aging messages
- Countdown timer display
- Automatic removal after 72 hours
- Archive mode (view expired)

#### 3.3 Mobile Optimization
- Responsive design
- Touch gestures
- Performance optimization
- PWA configuration

#### 3.4 Future Features (Design Only)
- NFT minting specification
- Wall ownership system
- Revenue model
- Governance mechanism

### Success Criteria
- [ ] Mobile and desktop fully functional
- [ ] Message expiry working correctly
- [ ] Performance metrics met (<2s load time)
- [ ] All tests passing

## Technical Architecture

### Smart Contract Structure
```rust
pub struct GraffitiMessage {
    author: AccountId,
    tool: ToolType,
    size: u8,
    color: Color,
    content: Vec<u8>,
    position: (u32, u32),
    timestamp: Timestamp,
    expiry: Timestamp,
}
```

### Arkiv Schema
```graphql
type GraffitiMessage {
  id: ID!
  author: String!
  tool: String!
  size: Int!
  color: String!
  content: String!
  x: Int!
  y: Int!
  timestamp: DateTime!
  expiryTime: DateTime!
  isExpired: Boolean!
}
```

### Frontend Stack
- React 18 + TypeScript
- Vite for bundling
- TailwindCSS for styling
- Canvas API for drawing
- @polkadot/api for blockchain
- Apollo Client for GraphQL

## Risk Mitigation

### Technical Risks
1. **Canvas Performance**: Pre-render static elements, use WebGL if needed
2. **Chain Congestion**: Batch transactions, implement retry logic
3. **Arkiv Sync Delays**: Cache recent messages locally
4. **Mobile Compatibility**: Progressive enhancement approach

### Mitigation Strategies
- Fallback to local storage if chain unavailable
- Rate limiting to prevent spam
- CDN for static assets
- WebSocket for real-time updates

## Testing Strategy

### Unit Tests
- Smart contract functions
- Drawing tool algorithms
- Message encoding/decoding

### Integration Tests
- Wallet connection flow
- Message submission pipeline
- Arkiv query responses

### E2E Tests
- Complete user journey
- Multi-device scenarios
- Expiry workflow

## Success Metrics

- **User Engagement**: 100+ test messages created
- **Performance**: <2s page load, 60fps drawing
- **Reliability**: 99% uptime during demo
- **Code Quality**: >80% test coverage
- **Documentation**: Complete API docs

## Team Responsibilities

- **Blockchain Dev**: Smart contracts, Arkiv setup
- **Frontend Dev**: UI/UX, drawing tools
- **Full Stack**: Integration, testing
- **Design**: Visual assets, UX flow

## Timeline

```
Hour 0-4:   Project setup, environment config
Hour 4-8:   Smart contract development
Hour 8-12:  Arkiv indexer implementation
Hour 12-16: Basic frontend scaffold
Hour 16-20: Drawing tools implementation
Hour 20-24: Wallet integration
Hour 24-28: Message display system
Hour 28-32: Expiry logic
Hour 32-36: Mobile optimization
Hour 36-40: Testing & debugging
Hour 40-44: Documentation
Hour 44-48: Demo preparation, submission
```

## Demo Script

1. Connect wallet to application
2. Select drawing tool (spray can)
3. Choose color and size
4. Create graffiti art
5. Submit message to blockchain
6. Show message appearing on wall
7. Demonstrate expiry countdown
8. Switch to mobile view
9. Show Arkiv GraphQL queries
10. Preview NFT minting feature

## Future Roadmap

- **Phase 1**: Launch on testnet, gather feedback
- **Phase 2**: NFT minting implementation
- **Phase 3**: Mainnet deployment
- **Phase 4**: Governance & DAO structure
- **Phase 5**: Cross-chain expansion