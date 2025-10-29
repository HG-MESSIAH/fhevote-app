import { ethers } from 'ethers';

/**
 * Format blockchain address to shortened version
 * @param {string} address - Full blockchain address
 * @returns {string} Shortened address (0x1234...5678)
 */
export const shortenAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Format timestamp to readable date
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date string
 */
export const formatTimestamp = (timestamp) => {
  return new Date(timestamp * 1000).toLocaleString();
};

/**
 * Calculate time remaining until deadline
 * @param {number} endTime - Unix timestamp
 * @returns {string} Human-readable time remaining
 */
export const getTimeRemaining = (endTime) => {
  const now = Math.floor(Date.now() / 1000);
  const remaining = endTime - now;

  if (remaining <= 0) return 'Ended';

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
};

/**
 * Check if election is active
 * @param {number} startTime - Election start timestamp
 * @param {number} endTime - Election end timestamp
 * @returns {boolean} True if election is active
 */
export const isElectionActive = (startTime, endTime) => {
  const now = Math.floor(Date.now() / 1000);
  return now >= startTime && now < endTime;
};

/**
 * Format wei to ether
 * @param {string|BigNumber} wei - Amount in wei
 * @returns {string} Amount in ether
 */
export const formatEther = (wei) => {
  return ethers.formatEther(wei);
};

/**
 * Parse ether to wei
 * @param {string} ether - Amount in ether
 * @returns {BigNumber} Amount in wei
 */
export const parseEther = (ether) => {
  return ethers.parseEther(ether);
};

/**
 * Add network to MetaMask
 * @param {Object} networkConfig - Network configuration
 */
export const addNetwork = async (networkConfig) => {
  try {
    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: `0x${networkConfig.chainId.toString(16)}`,
          chainName: networkConfig.chainName,
          nativeCurrency: networkConfig.nativeCurrency,
          rpcUrls: [networkConfig.rpcUrl],
          blockExplorerUrls: networkConfig.blockExplorerUrls || [],
        },
      ],
    });
    return true;
  } catch (error) {
    console.error('Error adding network:', error);
    return false;
  }
};

/**
 * Switch to specified network
 * @param {number} chainId - Target chain ID
 */
export const switchNetwork = async (chainId) => {
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${chainId.toString(16)}` }],
    });
    return true;
  } catch (error) {
    console.error('Error switching network:', error);
    return false;
  }
};

/**
 * Check if MetaMask is installed
 * @returns {boolean} True if MetaMask is installed
 */
export const isMetaMaskInstalled = () => {
  return typeof window.ethereum !== 'undefined';
};

/**
 * Get current network chain ID
 * @returns {number} Current chain ID
 */
export const getCurrentChainId = async () => {
  if (!window.ethereum) return null;
  const chainId = await window.ethereum.request({ method: 'eth_chainId' });
  return parseInt(chainId, 16);
};

/**
 * Wait for transaction confirmation
 * @param {Object} tx - Transaction object
 * @param {number} confirmations - Number of confirmations to wait for
 * @returns {Object} Transaction receipt
 */
export const waitForTransaction = async (tx, confirmations = 1) => {
  const receipt = await tx.wait(confirmations);
  return receipt;
};

/**
 * Handle transaction error
 * @param {Error} error - Error object
 * @returns {string} User-friendly error message
 */
export const handleTransactionError = (error) => {
  if (error.code === 4001) {
    return 'Transaction rejected by user';
  }
  if (error.code === -32603) {
    return 'Internal JSON-RPC error';
  }
  if (error.message.includes('insufficient funds')) {
    return 'Insufficient funds for gas';
  }
  if (error.message.includes('execution reverted')) {
    const reason = error.message.match(/reason="([^"]+)"/);
    return reason ? reason[1] : 'Transaction reverted';
  }
  return error.message || 'Transaction failed';
};

/**
 * Validate Ethereum address
 * @param {string} address - Address to validate
 * @returns {boolean} True if valid
 */
export const isValidAddress = (address) => {
  return ethers.isAddress(address);
};

/**
 * Calculate gas estimate with buffer
 * @param {Object} contract - Contract instance
 * @param {string} method - Method name
 * @param {Array} params - Method parameters
 * @returns {BigNumber} Estimated gas with 20% buffer
 */
export const estimateGasWithBuffer = async (contract, method, params) => {
  const estimate = await contract[method].estimateGas(...params);
  return (estimate * 120n) / 100n; // Add 20% buffer
};

/**
 * Zama FHEVM network configuration
 */
export const ZAMA_TESTNET_CONFIG = {
  chainId: 8009,
  chainName: 'Zama FHEVM Testnet',
  nativeCurrency: {
    name: 'ZAMA',
    symbol: 'ZAMA',
    decimals: 18,
  },
  rpcUrl: 'https://devnet.zama.ai',
  blockExplorerUrls: [],
};

/**
 * Setup account change listener
 * @param {Function} callback - Callback function
 */
export const onAccountsChanged = (callback) => {
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', callback);
  }
};

/**
 * Setup chain change listener
 * @param {Function} callback - Callback function
 */
export const onChainChanged = (callback) => {
  if (window.ethereum) {
    window.ethereum.on('chainChanged', callback);
  }
};

/**
 * Remove MetaMask listeners
 */
export const removeListeners = () => {
  if (window.ethereum) {
    window.ethereum.removeAllListeners('accountsChanged');
    window.ethereum.removeAllListeners('chainChanged');
  }
};

/**
 * Format large numbers with commas
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
export const formatNumber = (num) => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/**
 * Get block timestamp
 * @param {Object} provider - Ethers provider
 * @returns {number} Current block timestamp
 */
export const getCurrentBlockTimestamp = async (provider) => {
  const block = await provider.getBlock('latest');
  return block.timestamp;
};

/**
 * Check if user is connected to correct network
 * @param {number} expectedChainId - Expected chain ID
 * @returns {boolean} True if on correct network
 */
export const isCorrectNetwork = async (expectedChainId) => {
  const currentChainId = await getCurrentChainId();
  return currentChainId === expectedChainId;
};

/**
 * Request network switch with fallback to add network
 * @param {Object} networkConfig - Network configuration
 */
export const ensureCorrectNetwork = async (networkConfig) => {
  try {
    await switchNetwork(networkConfig.chainId);
    return true;
  } catch (switchError) {
    // If switch fails, try adding the network
    if (switchError.code === 4902) {
      return await addNetwork(networkConfig);
    }
    console.error('Error ensuring correct network:', switchError);
    return false;
  }
};

/**
 * Get contract with signer
 * @param {string} address - Contract address
 * @param {Array} abi - Contract ABI
 * @param {Object} provider - Ethers provider
 * @returns {Object} Contract instance with signer
 */
export const getContractWithSigner = async (address, abi, provider) => {
  const signer = await provider.getSigner();
  return new ethers.Contract(address, abi, signer);
};

/**
 * Parse error message from contract revert
 * @param {Error} error - Error object
 * @returns {string} Parsed error message
 */
export const parseContractError = (error) => {
  if (error.reason) return error.reason;
  if (error.data?.message) return error.data.message;
  
  const revertMatch = error.message.match(/reverted with reason string '([^']+)'/);
  if (revertMatch) return revertMatch[1];
  
  const customErrorMatch = error.message.match(/reverted with custom error '([^']+)'/);
  if (customErrorMatch) return customErrorMatch[1];
  
  return handleTransactionError(error);
};

/**
 * Convert seconds to human readable duration
 * @param {number} seconds - Duration in seconds
 * @returns {string} Human readable duration
 */
export const formatDuration = (seconds) => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  const parts = [];
  if (days > 0) parts.push(`${days} day${days > 1 ? 's' : ''}`);
  if (hours > 0) parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
  if (minutes > 0) parts.push(`${minutes} minute${minutes > 1 ? 's' : ''}`);
  
  return parts.join(', ') || '0 minutes';
};

/**
 * Truncate text with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength = 50) => {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
};

/**
 * Check if address is zero address
 * @param {string} address - Address to check
 * @returns {boolean} True if zero address
 */
export const isZeroAddress = (address) => {
  return address === ethers.ZeroAddress || address === '0x0000000000000000000000000000000000000000';
};

/**
 * Compare addresses (case-insensitive)
 * @param {string} address1 - First address
 * @param {string} address2 - Second address
 * @returns {boolean} True if addresses match
 */
export const addressesEqual = (address1, address2) => {
  if (!address1 || !address2) return false;
  return address1.toLowerCase() === address2.toLowerCase();
};

/**
 * Get gas price in Gwei
 * @param {Object} provider - Ethers provider
 * @returns {string} Gas price in Gwei
 */
export const getGasPrice = async (provider) => {
  const feeData = await provider.getFeeData();
  const gasPriceGwei = ethers.formatUnits(feeData.gasPrice, 'gwei');
  return parseFloat(gasPriceGwei).toFixed(2);
};

/**
 * Estimate transaction cost in native currency
 * @param {Object} provider - Ethers provider
 * @param {number} gasLimit - Estimated gas limit
 * @returns {string} Cost in ETH/ZAMA
 */
export const estimateTransactionCost = async (provider, gasLimit) => {
  const feeData = await provider.getFeeData();
  const cost = feeData.gasPrice * BigInt(gasLimit);
  return ethers.formatEther(cost);
};

/**
 * Safe number conversion from BigInt/BigNumber
 * @param {BigInt|BigNumber|number} value - Value to convert
 * @returns {number} Converted number
 */
export const toNumber = (value) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  if (value && typeof value.toString === 'function') {
    return Number(value.toString());
  }
  return 0;
};

export default {
  shortenAddress,
  formatTimestamp,
  getTimeRemaining,
  isElectionActive,
  formatEther,
  parseEther,
  addNetwork,
  switchNetwork,
  isMetaMaskInstalled,
  getCurrentChainId,
  waitForTransaction,
  handleTransactionError,
  isValidAddress,
  estimateGasWithBuffer,
  ZAMA_TESTNET_CONFIG,
  onAccountsChanged,
  onChainChanged,
  removeListeners,
  formatNumber,
  getCurrentBlockTimestamp,
  isCorrectNetwork,
  ensureCorrectNetwork,
  getContractWithSigner,
  parseContractError,
  formatDuration,
  truncateText,
  isZeroAddress,
  addressesEqual,
  getGasPrice,
  estimateTransactionCost,
  toNumber,
};
