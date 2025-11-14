# 🎨 Graffiti Wall Deployment Guide

This guide walks you through deploying and testing the Polkadot Graffiti Wall application.

## Prerequisites

### 1. Install Required Tools

#### Rust & Cargo
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source ~/.cargo/env
```

#### cargo-contract (ink! smart contracts)
```bash
cargo install cargo-contract --force --locked
```

#### Node.js (for frontend)
- Install Node.js 18+ from https://nodejs.org

### 2. Browser Extensions

#### Polkadot.js Extension
1. Install from [Chrome Web Store](https://chrome.google.com/webstore/detail/polkadot%7Bjs%7D-extension/mopnmbcafieddcagagdcbnhejhlodfdd) or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/polkadot-js-extension/)
2. Create a new account or import existing one
3. Switch to **Westend Testnet**

### 3. Get Test Tokens

Visit the [Polkadot Faucet](https://faucet.polkadot.io/) to get WND tokens for Westend testnet.

## Quick Start

### 1. Run the Deployment Script
```bash
./deploy.sh
```

This will:
- Check all prerequisites
- Build the smart contract
- Start the frontend development server

### 2. Frontend Development
The frontend will be available at: **http://localhost:5173**

## Manual Deployment Steps

### 1. Build Smart Contract

```bash
cd contracts
cargo contract build --release
```

The built contract will be at: `target/ink/graffiti_wall.contract`

### 2. Deploy Contract to Westend

#### Option A: Using Contracts UI (Recommended)
1. Visit [Contracts UI](https://contracts-ui.substrate.io/)
2. Connect to **Westend** testnet
3. Click "Upload a new contract"
4. Upload `graffiti_wall.contract` file
5. Deploy with default constructor
6. Copy the deployed contract address

#### Option B: Using cargo-contract CLI
```bash
# From contracts directory
cargo contract upload --suri //Alice --url wss://westend-rpc.polkadot.io

# Then deploy
cargo contract instantiate \
  --constructor new \
  --suri //Alice \
  --url wss://westend-rpc.polkadot.io
```

### 3. Update Frontend Configuration

Update the contract address in the frontend:

```typescript
// frontend/src/config/constants.ts
export const GRAFFITI_CONTRACT_ADDRESS = "YOUR_DEPLOYED_CONTRACT_ADDRESS";
```

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

### 5. Configure Arkiv Indexer (Optional)

```bash
cd arkiv
npm install

# Update arkiv.yaml with your contract address
# Start PostgreSQL database
# Run indexer
npm run dev
```

## Testing the Application

### 1. Connect Wallet
1. Open http://localhost:5173
2. Click "Connect Wallet"
3. Select your Polkadot.js account
4. Approve connection

### 2. Create Graffiti
1. Select a drawing tool (Spray Can, Wide Marker, Regular Marker)
2. Choose size and color
3. Draw on the concrete wall canvas
4. Click "Save to Chain"
5. Sign the transaction in your wallet

### 3. View Messages
- Messages appear on the wall immediately
- They automatically expire after 72 hours
- Check the "Recent Messages" section below the canvas

## Network Endpoints

- **Westend Testnet**: `wss://westend-rpc.polkadot.io`
- **Rococo Testnet**: `wss://rococo-rpc.polkadot.io` (alternative)
- **Local Node**: `ws://localhost:9944` (if running local Substrate node)

## Troubleshooting

### Frontend Issues

#### "Cannot connect to wallet"
- Ensure Polkadot.js extension is installed and unlocked
- Check that you're on the correct network (Westend)
- Refresh the page and try again

#### "Transaction failed"
- Check account balance (need WND tokens)
- Verify contract address is correct
- Check browser console for detailed errors

### Smart Contract Issues

#### "Build failed"
- Ensure Rust and cargo-contract are installed
- Update Rust: `rustup update`
- Clean and rebuild: `cargo clean && cargo contract build`

#### "Deployment failed"
- Check account has sufficient balance
- Verify network connectivity
- Try deploying through Contracts UI instead

### Performance Issues

#### "Drawing is laggy"
- Reduce canvas size in component
- Optimize drawing algorithms
- Use requestAnimationFrame for smooth drawing

## Advanced Configuration

### Custom Network
To use a different Polkadot parachain or custom network:

1. Update `frontend/src/components/WalletConnect.tsx`:
```typescript
const CUSTOM_ENDPOINT = 'wss://your-network-rpc.endpoint';
```

2. Update `arkiv/arkiv.yaml`:
```yaml
networks:
  - name: custom
    chainId: custom
    rpc: wss://your-network-rpc.endpoint
```

### Production Deployment

For production deployment:

1. Build frontend for production:
```bash
cd frontend
npm run build
```

2. Deploy to hosting service (Vercel, Netlify, etc.)

3. Update RPC endpoints to use reliable infrastructure

4. Set up monitoring and analytics

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │  Smart Contract │    │  Arkiv Indexer  │
│   (React)       │    │     (ink!)      │    │   (GraphQL)     │
│                 │    │                 │    │                 │
│ • Drawing Tools │───▶│ • Store Messages│───▶│ • Index Events  │
│ • Wallet Connect│    │ • 72h Expiry    │    │ • Query API     │
│ • Canvas UI     │    │ • NFT Minting   │    │ • Real-time     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────▶│  Westend Testnet│◀─────────────┘
                        │   (Polkadot)    │
                        └─────────────────┘
```

## Future Features

### Planned for Hackathon Extension
- [ ] NFT minting of entire graffiti walls
- [ ] Payment integration for premium features
- [ ] Governance system for content moderation
- [ ] Cross-chain messaging integration

### Post-Hackathon Roadmap
- [ ] Mobile app (React Native)
- [ ] AR/VR graffiti experience
- [ ] Community voting on wall themes
- [ ] Artist verification and profiles

## Support

If you encounter issues:

1. Check the [GitHub Issues](https://github.com/your-repo/graffiti-wall/issues)
2. Join our Discord community
3. Review the Polkadot.js documentation
4. Check ink! smart contract docs

## License

MIT License - see LICENSE file for details.