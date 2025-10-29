# FHEVote - Decentralized Confidential Voting dApp

A blockchain-based voting system built with Zama's FHEVM (Fully Homomorphic Encryption Virtual Machine) that ensures individual votes remain encrypted while enabling transparent, verifiable vote tallying.

## 🔐 Features

- **Confidential Voting**: Individual votes are encrypted using fully homomorphic encryption
- **Transparent Tallying**: Vote counts are computed on-chain without revealing individual choices
- **Double-Vote Prevention**: Smart contract ensures one vote per address
- **Decentralized**: No central authority required
- **User-Friendly**: Clean React interface with MetaMask integration

## 📋 Prerequisites

- Node.js v18+ and npm/yarn
- MetaMask browser extension
- Git

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd fhevote

# Install dependencies
npm install
```

### 2. Environment Setup

Create a `.env` file in the root directory:

```env
# Your wallet private key (for deployment)
PRIVATE_KEY=your_private_key_here

# Contract address (after deployment)
VITE_CONTRACT_ADDRESS=

# Network settings
VITE_CHAIN_ID=8009
VITE_RPC_URL=https://devnet.zama.ai
```

⚠️ **Security Note**: Never commit your `.env` file or share your private key!

### 3. Project Structure

```
fhevote/
├── contracts/
│   └── FHEVote.sol          # Main voting smart contract
├── scripts/
│   └── deploy.js            # Deployment script
├── src/
│   ├── App.jsx              # Main React application
│   ├── App.css              # Styles
│   ├── main.jsx             # React entry point
│   └── contracts/
│       └── FHEVote.json     # Contract ABI (generated)
├── hardhat.config.js        # Hardhat configuration
├── vite.config.js           # Vite configuration
├── package.json
└── README.md
```

## 🔧 Smart Contract Development

### Compile Contracts

```bash
npm run compile
```

This generates the contract artifacts in `artifacts/` directory.

### Deploy to Zama Testnet

```bash
# Deploy to Zama FHEVM Testnet
npm run deploy:zama
```

After deployment:
1. Copy the deployed contract address from the console
2. Update `VITE_CONTRACT_ADDRESS` in `.env`
3. Copy `artifacts/contracts/FHEVote.sol/FHEVote.json` to `src/contracts/`

### Deploy to Local FHEVM Node (Optional)

```bash
# Start local FHEVM node (in a separate terminal)
npm run node

# Deploy to local network
npm run deploy:local
```

## 🌐 Frontend Development

### Setup Frontend Files

Create the following files in the `src/` directory:

**src/main.jsx**:
```javascript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

**src/index.css**:
```css
body {
  margin: 0;
  padding: 0;
}

#root {
  min-height: 100vh;
}
```

**index.html** (in root):
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FHEVote - Confidential Voting</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000` in your browser.

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` directory.

## 🔗 MetaMask Configuration

### Add Zama Testnet to MetaMask

1. Open MetaMask
2. Click on the network dropdown
3. Select "Add Network"
4. Enter the following details:

```
Network Name: Zama FHEVM Testnet
RPC URL: https://devnet.zama.ai
Chain ID: 8009
Currency Symbol: ZAMA
Block Explorer: (leave empty or check Zama docs)
```

### Get Testnet Tokens

Visit the Zama faucet (check official Zama documentation for the latest faucet URL) and request test tokens.

## 📖 How to Use

### For Election Organizers

1. **Connect Wallet**: Click "Connect Wallet" and approve MetaMask
2. **Create Election**:
   - Navigate to "Create Election"
   - Enter election title
   - Add 2-10 voting options
   - Set duration (in hours)
   - Submit transaction
3. **Finalize Election**:
   - After election ends, go to "Results"
   - Select your election
   - Click "Finalize & Decrypt Results"

### For Voters

1. **Connect Wallet**: Connect your MetaMask wallet
2. **Cast Vote**:
   - Navigate to "Vote"
   - Select an active election
   - Choose your preferred option
   - Submit encrypted vote
3. **View Results**: After finalization, check "Results" tab

## 🔐 Understanding the Encryption

### How FHE Works in FHEVote

1. **Vote Encryption**: When you cast a vote, your choice is encrypted using FHE on the client side
2. **On-Chain Processing**: The encrypted vote is sent to the blockchain
3. **Homomorphic Computation**: The smart contract increments vote counters without decrypting individual votes
4. **Decryption**: Only after the election ends, vote totals are decrypted via Zama's gateway

### Key Components

- **TFHE Library**: Provides FHE operations (addition, comparison, selection)
- **euint32**: Encrypted 32-bit unsigned integers for vote storage
- **Gateway**: Decryption service for final results
- **fhevmjs**: Client-side library for encryption

## 🧪 Testing

### Run Contract Tests

```bash
npm run test
```

### Manual Testing Checklist

- [ ] Create an election successfully
- [ ] Cast votes from multiple accounts
- [ ] Verify double-voting prevention
- [ ] Confirm votes cannot be cast after election ends
- [ ] Finalize election and decrypt results
- [ ] Verify vote counts match expected totals

## 🛠️ Troubleshooting

### Common Issues

**Issue**: "Contract not deployed"
- **Solution**: Ensure you've deployed the contract and updated `.env` with the correct address

**Issue**: "MetaMask not connected"
- **Solution**: Check that MetaMask is installed and unlocked

**Issue**: "Transaction failed"
- **Solution**: Ensure you have sufficient testnet tokens for gas fees

**Issue**: "fhevmjs errors"
- **Solution**: Clear browser cache and ensure you're using the correct network

**Issue**: "Encrypted vote casting fails"
- **Solution**: Verify fhevmjs is properly initialized and connected to the correct gateway

## 📚 Technical Details

### Smart Contract Architecture

```solidity
FHEVote
├── createElection()      // Create new election
├── castVote()            // Cast encrypted vote
├── finalizeElection()    // Trigger decryption
├── decryptionCallback()  // Receive decrypted results
└── getResults()          // View final results
```

### State Variables

- `elections`: Mapping of election IDs to Election structs
- `encryptedVoteCounts`: Encrypted vote tallies per option
- `decryptedVoteCounts`: Decrypted final results
- `hasVoted`: Tracks voter participation

### Gas Optimization

The contract uses:
- Efficient storage patterns
- Minimal loops
- Packed data structures

## 🔒 Security Considerations

1. **Private Keys**: Never share or commit private keys
2. **Testnet Only**: This is for testing; production requires security audits
3. **Vote Privacy**: Individual votes remain encrypted on-chain
4. **Gateway Trust**: Decryption relies on Zama's gateway service
5. **Front-Running**: Consider timing attacks in high-stakes elections

## 🚦 Roadmap

- [ ] Vote delegation functionality
- [ ] Multi-winner elections
- [ ] Weighted voting
- [ ] On-chain vote verification proofs
- [ ] Mobile app support
- [ ] IPFS integration for election metadata
- [ ] Advanced analytics dashboard

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## 📞 Support

- Zama Documentation: https://docs.zama.ai
- FHEVM Docs: https://docs.zama.ai/fhevm
- GitHub Issues: [Your Repo Issues]

## 🙏 Acknowledgments

- Built with [Zama's FHEVM](https://www.zama.ai/)
- Powered by [React](https://reactjs.org/) and [Vite](https://vitejs.dev/)
- Smart contracts with [Hardhat](https://hardhat.org/)

---

**Note**: This is a demonstration project. For production use, conduct thorough security audits and testing.
