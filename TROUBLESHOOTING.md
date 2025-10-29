# FHEVote Troubleshooting Guide

This guide covers common issues and their solutions when developing with FHEVote.

## Table of Contents
1. [Installation Issues](#installation-issues)
2. [Contract Deployment Issues](#contract-deployment-issues)
3. [Frontend Issues](#frontend-issues)
4. [MetaMask Issues](#metamask-issues)
5. [FHEVM-Specific Issues](#fhevm-specific-issues)
6. [Transaction Issues](#transaction-issues)
7. [Network Issues](#network-issues)

---

## Installation Issues

### Error: `npm install` fails

**Symptoms**:
```
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
```

**Solutions**:

1. **Use legacy peer deps**:
```bash
npm install --legacy-peer-deps
```

2. **Clear npm cache**:
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

3. **Update Node.js**:
```bash
# Check version
node -v

# Should be 18+, update if needed
```

### Error: `Cannot find module 'fhevmjs'`

**Solution**:
```bash
npm install fhevmjs
```

### Error: `Module not found: Error: Can't resolve 'fhevm'`

**Solutions**:

1. **Install fhevm for Hardhat**:
```bash
npm install --save-dev fhevm
```

2. **Check hardhat.config.js has correct imports**:
```javascript
require("@nomicfoundation/hardhat-toolbox");
```

---

## Contract Deployment Issues

### Error: `Invalid private key`

**Symptoms**:
```
Error: invalid private key
```

**Solutions**:

1. **Check .env format**:
```env
# WRONG
PRIVATE_KEY=0x1234...

# CORRECT
PRIVATE_KEY=1234...
```

2. **Verify private key is correct**:
- Open MetaMask
- Account Details → Export Private Key
- Copy WITHOUT the `0x` prefix

### Error: `Insufficient funds`

**Symptoms**:
```
Error: insufficient funds for gas
```

**Solutions**:

1. **Get testnet tokens**:
   - Visit Zama faucet (check Zama docs for URL)
   - Request tokens for your address

2. **Check you're on correct network**:
   - Network: Zama FHEVM Testnet
   - Chain ID: 8009

3. **Verify balance**:
```bash
# In Hardhat console
npx hardhat console --network zama
> const balance = await ethers.provider.getBalance("YOUR_ADDRESS")
> ethers.formatEther(balance)
```

### Error: `Contract deployment failed`

**Symptoms**:
```
Error: Transaction reverted without a reason string
```

**Solutions**:

1. **Compile contracts first**:
```bash
npm run compile
```

2. **Check contract syntax**:
```bash
npx hardhat compile
# Look for compilation errors
```

3. **Increase gas limit**:
```javascript
// In deploy.js
const fheVote = await FHEVote.deploy({
  gasLimit: 10000000
});
```

### Error: `Network not found`

**Symptoms**:
```
Error: Unknown network "zama"
```

**Solution**:

Check `hardhat.config.js`:
```javascript
networks: {
  zama: {
    url: "https://devnet.zama.ai",
    accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    chainId: 8009,
  }
}
```

---

## Frontend Issues

### Error: `Cannot read property 'request' of undefined`

**Symptoms**:
```
TypeError: Cannot read property 'request' of undefined
```

**Cause**: MetaMask not installed or not detected

**Solutions**:

1. **Install MetaMask**:
   - Visit https://metamask.io/download/

2. **Check detection**:
```javascript
if (typeof window.ethereum === 'undefined') {
  alert('Please install MetaMask!');
}
```

3. **Reload page after installing MetaMask**

### Error: `Contract address not set`

**Symptoms**:
```
Error: CONTRACT_ADDRESS is undefined
```

**Solutions**:

1. **Check .env file**:
```env
VITE_CONTRACT_ADDRESS=0xYourContractAddressHere
```

2. **Restart Vite dev server**:
```bash
# Vite needs restart to pick up .env changes
npm run dev
```

3. **Verify .env is in root directory**, not src/

### Error: `Contract ABI not found`

**Symptoms**:
```
Error: Cannot find module './contracts/FHEVote.json'
```

**Solutions**:

1. **Compile and copy ABI**:
```bash
npm run compile
cp artifacts/contracts/FHEVote.sol/FHEVote.json src/contracts/
```

2. **Check import path**:
```javascript
// Make sure path is correct
import FHEVoteABI from './contracts/FHEVote.json';
```

### Error: `fhevmjs initialization failed`

**Symptoms**:
```
Error: Failed to initialize fhevmjs
```

**Solutions**:

1. **Check network configuration**:
```javascript
const instance = await createInstance({
  chainId: 8009, // Correct chain ID
  networkUrl: 'https://devnet.zama.ai',
  gatewayUrl: 'https://gateway.zama.ai',
});
```

2. **Clear browser cache**:
   - Open DevTools (F12)
   - Application → Clear Storage
   - Reload page

3. **Check browser console** for specific errors

---

## MetaMask Issues

### Issue: Wrong network

**Symptoms**:
- Transactions fail
- Balance shows 0
- "Unsupported network" error

**Solution**:

Add Zama network to MetaMask:

1. Open MetaMask
2. Networks → Add Network
3. Enter:
```
Network Name: Zama FHEVM Testnet
RPC URL: https://devnet.zama.ai
Chain ID: 8009
Currency Symbol: ZAMA
```

### Issue: Transaction stuck

**Symptoms**:
- Transaction pending forever
- Can't send new transactions

**Solutions**:

1. **Cancel transaction**:
   - Click pending transaction in MetaMask
   - Click "Speed Up" → "Cancel"

2. **Reset account** (last resort):
   - Settings → Advanced → Reset Account
   - ⚠️ This clears transaction history

### Issue: Nonce too high/low

**Symptoms**:
```
Error: nonce has already been used
```

**Solution**:

Reset MetaMask account:
- Settings → Advanced → Reset Account

---

## FHEVM-Specific Issues

### Error: `Encryption failed`

**Symptoms**:
```
Error: Failed to encrypt vote
```

**Solutions**:

1. **Verify FHEVM instance initialized**:
```javascript
await initFhevm(); // Call first
const instance = await createInstance({...});
```

2. **Check input is valid**:
```javascript
// Must be a number
const encrypted = instance.encrypt32(1); // ✅ GOOD
const encrypted = instance.encrypt32("1"); // ❌ BAD
```

3. **Use correct encryption method**:
```javascript
// For vote index (0-9)
instance.encrypt32(voteIndex); // ✅ GOOD
instance.encrypt8(voteIndex);  // ❌ Might not work
```

### Error: `Decryption callback not called`

**Symptoms**:
- Results never appear
- finalizeElection succeeds but no results

**Causes**:
- Gateway communication issue
- Callback not properly set up

**Solutions**:

1. **Check Gateway URL**:
```javascript
// In .env
VITE_GATEWAY_URL=https://gateway.zama.ai
```

2. **Wait longer** (decryption takes time):
```javascript
// Usually 30-60 seconds
```

3. **Check contract events**:
```javascript
// Listen for callback
contract.on("ElectionFinalized", (id, results) => {
  console.log("Results:", results);
});
```

### Error: `euint32 comparison failed`

**Symptoms**:
```
Error: Transaction reverted
```

**Solutions**:

1. **Check you're using TFHE methods**:
```solidity
// ✅ GOOD
ebool isMatch = TFHE.eq(a, b);

// ❌ BAD
bool isMatch = (a == b); // Won't compile
```

2. **Verify encrypted types match**:
```solidity
euint32 a = TFHE.asEuint32(input);
euint32 b = TFHE.asEuint32(0);
TFHE.eq(a, b); // ✅ Both euint32
```

---

## Transaction Issues

### Error: `Gas estimation failed`

**Symptoms**:
```
Error: cannot estimate gas; transaction may fail
```

**Solutions**:

1. **Manually set gas limit**:
```javascript
const tx = await contract.castVote(id, encrypted, proof, {
  gasLimit: 1000000
});
```

2. **Check function requirements**:
   - Election still active?
   - Haven't voted already?
   - Valid parameters?

3. **Test with Hardhat**:
```bash
npx hardhat console --network zama
> await contract.castVote(...)
```

### Error: `Transaction underpriced`

**Symptoms**:
```
Error: replacement transaction underpriced
```

**Solution**:

**Increase gas price**:
```javascript
const tx = await contract.castVote(id, encrypted, proof, {
  gasPrice: ethers.parseUnits('50', 'gwei')
});
```

### Error: `Execution reverted`

**Symptoms**:
```
Error: execution reverted: Already voted
```

**This is expected behavior!** Check:
- Have you already voted?
- Is election still active?
- Are you the organizer (for finalization)?

**Debug**:
```javascript
// Check if already voted
const hasVoted = await contract.hasVoted(electionId, yourAddress);
console.log("Already voted:", hasVoted);

// Check election status
const election = await contract.getElection(electionId);
console.log("End time:", new Date(election.endTime * 1000));
console.log("Now:", new Date());
```

---

## Network Issues

### Error: `Network request failed`

**Symptoms**:
```
Error: Network request failed
```

**Solutions**:

1. **Check internet connection**

2. **Verify RPC URL**:
```bash
curl https://devnet.zama.ai
# Should return a response
```

3. **Try alternative RPC** (if available in Zama docs)

4. **Check firewall/VPN** isn't blocking requests

### Error: `Timeout waiting for transaction`

**Symptoms**:
- Transaction sent but never confirms
- Waiting... forever

**Solutions**:

1. **Increase timeout**:
```javascript
const tx = await contract.castVote(...);
await tx.wait(1, 300000); // Wait up to 5 minutes
```

2. **Check transaction on explorer** (if available)

3. **Network might be congested** - wait and retry

---

## Performance Issues

### Issue: Voting is very slow

**Symptoms**:
- Transactions take 30+ seconds
- High gas costs

**Explanations**:
- FHE operations are computationally expensive
- This is normal for FHEVM

**Optimizations**:

1. **Reduce number of options**:
```solidity
// Each option adds gas cost
// Keep to 3-5 options when possible
```

2. **Use L2 solutions** when available

3. **Batch operations** (future improvement)

### Issue: Page loads slowly

**Solutions**:

1. **Lazy load fhevmjs**:
```javascript
// Only load when needed
const loadFhevm = async () => {
  const { initFhevm, createInstance } = await import('fhevmjs');
  await initFhevm();
  return createInstance({...});
};
```

2. **Cache contract instance**:
```javascript
// Don't recreate on every render
const [contract, setContract] = useState(null);
useEffect(() => {
  if (!contract && signer) {
    setContract(new ethers.Contract(...));
  }
}, [signer]);
```

---

## Development Issues

### Error: `Module build failed`

**Symptoms**:
```
ERROR in ./src/App.jsx
Module build failed
```

**Solutions**:

1. **Check import paths**:
```javascript
// Make sure paths are correct
import FHEVoteABI from './contracts/FHEVote.json';
```

2. **Restart Vite**:
```bash
# Stop server (Ctrl+C)
npm run dev
```

3. **Clear Vite cache**:
```bash
rm -rf node_modules/.vite
npm run dev
```

### Error: `Port 3000 already in use`

**Symptoms**:
```
Error: Port 3000 is already in use
```

**Solutions**:

1. **Kill process using port**:
```bash
# Find process
lsof -i :3000

# Kill it
kill -9 <PID>
```

2. **Use different port**:
```bash
# Edit vite.config.js
server: {
  port: 3001
}
```

### Error: Hot reload not working

**Solutions**:

1. **Check file watcher limit** (Linux):
```bash
echo fs.inotify.max_user_watches=524288 | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

2. **Restart dev server**

---

## Testing Issues

### Error: Tests fail with "Gateway not available"

**Solution**:

Mock Gateway in tests:
```javascript
// In test file
beforeEach(async () => {
  // Deploy mock gateway
  const MockGateway = await ethers.getContractFactory("MockGateway");
  const gateway = await MockGateway.deploy();
  
  // Use mock in tests
});
```

### Error: "Cannot test FHE operations"

**Explanation**:
- Full FHE testing requires Zama's test environment
- Unit tests can only verify logic, not encryption

**Solutions**:

1. **Test business logic**:
```javascript
// Test double-vote prevention
it("should prevent double voting", async () => {
  await contract.castVote(...);
  await expect(contract.castVote(...)).to.be.reverted;
});
```

2. **Use integration tests** on testnet for full E2E

---

## Debugging Tips

### Enable verbose logging

**In contract**:
```solidity
event Debug(string message, uint256 value);
emit Debug("Vote index", voteIndex);
```

**In frontend**:
```javascript
// Enable all logs
localStorage.setItem('debug', '*');

// Contract events
contract.on("*", (event) => {
  console.log("Event:", event);
});
```

### Check transaction details

```javascript
// Get transaction receipt
const tx = await contract.castVote(...);
const receipt = await tx.wait();

console.log("Gas used:", receipt.gasUsed.toString());
console.log("Block:", receipt.blockNumber);
console.log("Events:", receipt.events);
```

### Inspect contract state

```javascript
// In browser console or Hardhat
const election = await contract.getElection(0);
console.log({
  title: election.title,
  options: election.options,
  endTime: new Date(election.endTime * 1000),
  finalized: election.finalized
});

const hasVoted = await contract.hasVoted(0, yourAddress);
console.log("Has voted:", hasVoted);
```

### Use Hardhat console

```bash
npx hardhat console --network zama

# Then in console:
> const FHEVote = await ethers.getContractFactory("FHEVote");
> const contract = await FHEVote.attach("0xYourContractAddress");
> const count = await contract.electionCounter();
> console.log("Elections:", count.toString());
```

---

## Common Error Messages Explained

### "Already voted"
- ✅ **Working as intended**
- You've already cast a vote in this election
- Use a different address to vote again

### "Election not started"
- Election start time is in the future
- Wait until startTime

### "Election ended"
- Voting period has passed
- Only organizer can finalize now

### "Only organizer can finalize"
- You're not the election creator
- Get organizer to call finalizeElection()

### "Need at least 2 options"
- Election must have 2+ options
- Add more options when creating

### "Max 10 options"
- Gas limit restriction
- Reduce number of options to 10 or fewer

---

## Getting Help

If you're still stuck after trying these solutions:

### 1. Check Documentation
- **Zama Docs**: https://docs.zama.ai/
- **FHEVM Docs**: https://docs.zama.ai/fhevm
- **Hardhat Docs**: https://hardhat.org/docs

### 2. Community Support
- **Zama Discord**: Join for real-time help
- **GitHub Issues**: Report bugs
- **Stack Overflow**: Tag with `fhevm`, `zama`

### 3. Provide Details When Asking

Include:
```
- Error message (full text)
- Steps to reproduce
- Code snippet (minimal example)
- Environment (OS, Node version, etc.)
- What you've tried already
```

### 4. Enable Debug Mode

```javascript
// Frontend
localStorage.setItem('debug', '*');
console.log('Debug enabled');

// Check all logs in DevTools Console
```

---

## Prevention Tips

### Before Deployment

✅ **Checklist**:
- [ ] All contracts compiled successfully
- [ ] Tests passing
- [ ] .env configured correctly
- [ ] Sufficient testnet tokens
- [ ] MetaMask on correct network
- [ ] Contract ABI copied to frontend
- [ ] All imports working

### During Development

✅ **Best Practices**:
- Commit .env.example, not .env
- Test on testnet before mainnet
- Use try-catch for all async operations
- Add loading states for UX
- Log errors to console
- Keep dependencies updated
- Use TypeScript for type safety

### Code Quality

```javascript
// ✅ GOOD: Error handling
try {
  const tx = await contract.castVote(...);
  await tx.wait();
  alert("Vote cast successfully!");
} catch (error) {
  console.error("Error:", error);
  alert(`Failed: ${error.message}`);
}

// ❌ BAD: No error handling
const tx = await contract.castVote(...);
await tx.wait();
alert("Success!");
```

---

## Quick Reference

### Useful Commands

```bash
# Compile contracts
npm run compile

# Deploy to testnet
npm run deploy:zama

# Start dev server
npm run dev

# Run tests
npm test

# Check Hardhat
npx hardhat

# Clean and rebuild
rm -rf artifacts cache node_modules
npm install
npm run compile
```

### Environment Variables

```env
# Required
PRIVATE_KEY=your_key
VITE_CONTRACT_ADDRESS=0x...
VITE_CHAIN_ID=8009
VITE_RPC_URL=https://devnet.zama.ai
```

### Network Details

```
Name: Zama FHEVM Testnet
RPC: https://devnet.zama.ai
Chain ID: 8009
Symbol: ZAMA
```

---

## Still Having Issues?

### Last Resort Solutions

1. **Complete reset**:
```bash
# Remove everything
rm -rf node_modules package-lock.json artifacts cache

# Reinstall
npm install

# Recompile
npm run compile

# Redeploy
npm run deploy:zama
```

2. **Try example project**:
```bash
# Clone working example
git clone https://github.com/zama-ai/fhevm-examples
cd fhevm-examples
npm install
```

3. **Check system compatibility**:
- OS: Linux, macOS, or WSL on Windows
- Node: 18+
- RAM: 8GB+ recommended
- Disk: 5GB+ free space

---

**Remember**: FHE is cutting-edge technology. Some friction is expected. Don't give up! 💪

The community is here to help. Good luck with your FHEVote project! 🗳️
