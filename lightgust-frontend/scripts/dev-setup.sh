#!/bin/bash

MODE=$1

if [ -z "$MODE" ]; then
  echo "❌ Usage: $0 [mock|relayer]"
  exit 1
fi

if [ "$MODE" != "mock" ] && [ "$MODE" != "relayer" ]; then
  echo "❌ Invalid mode: $MODE. Use 'mock' or 'relayer'"
  exit 1
fi

# Check Hardhat node for mock mode
if [ "$MODE" = "mock" ]; then
  echo "🔍 Checking Hardhat node..."
  if ! node scripts/is-hardhat-node-running.mjs; then
    echo "❌ Hardhat node not running. Start it with:"
    echo "   cd ../fhevm-hardhat-template && npx hardhat node"
    exit 1
  fi
  echo "✅ Hardhat node is running"
fi

# Generate ABI
echo "📝 Generating ABI..."
node scripts/genabi.mjs

# Create .env.local with the mode
echo "🔧 Setting FHEVM mode to: $MODE"
echo "NEXT_PUBLIC_FHEVM_MODE=$MODE" > .env.local

echo "✅ Setup complete for mode: $MODE"
echo "📌 Environment: NEXT_PUBLIC_FHEVM_MODE=$MODE"
