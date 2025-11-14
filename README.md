# Polkadot Graffiti Wall

A decentralized graffiti wall application built on Polkadot/Kusama using Arkiv for indexing.

## Features

- 🎨 Interactive graffiti drawing with multiple tools (spray can, markers)
- 🔗 Polkadot/Kusama integration
- 📊 Arkiv indexer for message storage
- ⏱️ 72-hour message expiry
- 📱 Responsive design for mobile and desktop
- 🪙 Future: NFT minting for entire graffiti walls

## Tech Stack

- **Blockchain**: Polkadot/Kusama
- **Indexer**: Arkiv
- **Smart Contracts**: ink!
- **Frontend**: React + Vite + TypeScript
- **Wallet**: Polkadot.js extension
- **Canvas**: HTML5 Canvas API

## Project Structure

```
graffiti/
├── frontend/        # React frontend application
├── contracts/       # ink! smart contracts
├── arkiv/          # Arkiv indexer configuration
└── docs/           # Documentation and milestone plans
```

## Getting Started

### Prerequisites

- Node.js v18+
- Rust & Cargo
- Docker (for Arkiv)
- Polkadot.js wallet extension

### Installation

1. Install frontend dependencies:
```bash
cd frontend
npm install
```

2. Build smart contracts:
```bash
cd contracts
cargo contract build
```

3. Set up Arkiv indexer:
```bash
cd arkiv
npm install
```

### Development

Start the frontend:
```bash
cd frontend
npm run dev
```

## License

MIT