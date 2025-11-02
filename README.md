# LightGust Timesheet

A privacy-preserving timesheet and cost aggregation DApp built on Ethereum using FHEVM (Fully Homomorphic Encryption Virtual Machine).

## 🚀 Features

- **Encrypted Time Tracking**: Log hours and rates with full encryption on-chain
- **Cost Aggregation**: Automatic encrypted cost calculation without revealing individual entries
- **Authorized Decryption**: Project managers can decrypt aggregated totals with proper authorization
- **Budget Monitoring**: Real-time alerts when projects approach or exceed budget thresholds
- **Financial Authorization**: Granular access control for cost decryption

## 🏗️ Project Structure

```
.
├── fhevm-hardhat-template/    # Smart contracts and Hardhat configuration
│   ├── contracts/              # Solidity contracts
│   ├── deploy/                 # Deployment scripts
│   ├── test/                   # Contract tests
│   └── tasks/                  # Hardhat tasks
│
└── lightgust-frontend/         # Next.js frontend application
    ├── app/                    # Next.js app router pages
    ├── components/             # React components
    ├── hooks/                  # Custom React hooks
    ├── lib/                    # Utilities and providers
    └── scripts/                # Build and setup scripts
```

## 📋 Prerequisites

- Node.js 18+ and npm
- MetaMask or compatible Web3 wallet
- Hardhat node (for local development)
- Sepolia testnet ETH (for testnet deployment)

## 🛠️ Setup

### 1. Install Dependencies

```bash
# Install Hardhat project dependencies
cd fhevm-hardhat-template
npm install

# Install frontend dependencies
cd ../lightgust-frontend
npm install
```

### 2. Start Local Hardhat Node

```bash
cd fhevm-hardhat-template
npx hardhat node
```

### 3. Deploy Contracts (Local)

```bash
cd fhevm-hardhat-template
npx hardhat run scripts/deploy-lightgust.ts --network localhost
```

### 4. Start Frontend (Mock Mode)

```bash
cd lightgust-frontend
npm run dev:mock
```

Visit http://localhost:3000

## 🌐 Deploy to Sepolia

### Deploy Contracts

```bash
cd fhevm-hardhat-template
npx hardhat run scripts/deploy-lightgust.ts --network sepolia
```

### Start Frontend (Relayer Mode)

```bash
cd lightgust-frontend
npm run dev
```

## 📚 Technology Stack

- **Smart Contracts**: Solidity 0.8.27 with FHEVM v0.9
- **Frontend**: Next.js 15, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Web3**: Ethers.js v6
- **Wallet**: MetaMask (EIP-6963)
- **FHEVM**: @fhevm/solidity v0.9.1, @zama-fhe/relayer-sdk v0.3.0-5

## 🔐 Security Features

- All time entries are encrypted using FHEVM before being stored on-chain
- Only authorized project managers can decrypt aggregated costs
- Budget thresholds are monitored without revealing individual entries
- EIP-712 signatures for secure decryption authorization

## 📖 Usage

1. **Create a Project**: Set up a project with a budget
2. **Log Time Entries**: Record encrypted hours and hourly rates
3. **Monitor Budget**: Check budget usage and receive alerts
4. **Decrypt Costs**: Authorized managers can decrypt aggregated totals
5. **Manage Authorizations**: Grant or revoke decryption permissions

## 🧪 Testing

```bash
# Run contract tests
cd fhevm-hardhat-template
npx hardhat test

# Check static export
cd lightgust-frontend
npm run check:static

# Build frontend
npm run build
```

## 📝 License

MIT

## 🔗 Links

- **Live Demo**: [Vercel Deployment](https://lightgust-8aab36461e2702ca.vercel.app)
- **Contract (Sepolia)**: `0xAd803F81A8F293ddad5f1c4BAD35f02d2638ae28`

## 🤝 Contributing

This is a private project. For questions or issues, please contact the maintainers.


