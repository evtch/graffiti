#!/bin/bash

# Graffiti Wall Deployment Script
echo "🎨 Polkadot Graffiti Wall Deployment"
echo "=================================="

# Set up environment
source "$HOME/.cargo/env" 2>/dev/null || true

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    exit 1
else
    echo "✅ Node.js: $(node --version)"
fi

# Check Rust
if ! command -v cargo &> /dev/null; then
    echo "❌ Rust is not installed"
    exit 1
else
    echo "✅ Rust: $(rustc --version)"
fi

# Check cargo-contract
if ! command -v cargo-contract &> /dev/null; then
    echo "❌ cargo-contract is not installed"
    echo "Installing cargo-contract..."
    cargo install cargo-contract --force --locked
    if ! command -v cargo-contract &> /dev/null; then
        echo "❌ Failed to install cargo-contract"
        exit 1
    fi
fi
echo "✅ cargo-contract: $(cargo-contract --version)"

echo ""
echo "🚀 Starting deployment process..."

# 1. Build the smart contract
echo "📦 Building smart contract..."
cd contracts
if ! cargo contract build --release; then
    echo "❌ Failed to build smart contract"
    exit 1
fi
echo "✅ Smart contract built successfully"

# Check if built files exist
if [ ! -f "target/ink/graffiti_wall.contract" ]; then
    echo "❌ Contract file not found at target/ink/graffiti_wall.contract"
    exit 1
fi

echo "📄 Contract artifacts:"
ls -la target/ink/graffiti_wall.*

cd ..

# 2. Start frontend
echo "🌐 Starting frontend development server..."
cd frontend

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    npm install
fi

echo "🚀 Starting frontend server..."
echo "Frontend will be available at: http://localhost:5173"
echo ""
echo "📱 To connect your wallet:"
echo "1. Install Polkadot.js extension"
echo "2. Create/import account"
echo "3. Switch to Westend testnet"
echo "4. Get WND tokens from faucet: https://faucet.polkadot.io/"
echo ""
echo "🎯 Next steps:"
echo "1. Deploy contract to Westend testnet using Contracts UI"
echo "2. Update frontend with contract address"
echo "3. Test the application"
echo ""

# Start frontend (this will block)
npm run dev

cd ..