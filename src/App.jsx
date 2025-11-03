import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import './App.css';

// Import contract ABI
import FHEVoteABI from './contracts/FHEVote.json';

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [fhevmInstance, setFhevmInstance] = useState(null);
  const [currentView, setCurrentView] = useState('home');
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(false);

  // Connect Wallet
  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert('Please install MetaMask!');
        return;
      }

      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();

      setAccount(address);
      setProvider(provider);

      // Initialize contract
      const contractInstance = new ethers.Contract(
        CONTRACT_ADDRESS,
        FHEVoteABI.abi,
        signer
      );
      setContract(contractInstance);

      console.log('✅ Connected:', address);
    } catch (error) {
      console.error('❌ Error connecting wallet:', error);
      alert('Failed to connect wallet: ' + error.message);
    }
  };

  // Disconnect Wallet
  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setContract(null);
    setFhevmInstance(null);
    setElections([]);
    setCurrentView('home');
    console.log('✅ Wallet disconnected');
  };

  // Load Elections
  const loadElections = async () => {
    if (!contract) return;

    try {
      setLoading(true);
      const count = await contract.electionCounter();
      const electionsData = [];

      for (let i = 0; i < count; i++) {
        const election = await contract.getElection(i);
        const hasVoted = await contract.hasVoted(i, account);
        
        electionsData.push({
          id: i,
          title: election.title,
          options: election.options,
          organizer: election.organizer,
          startTime: Number(election.startTime),
          endTime: Number(election.endTime),
          finalized: election.finalized,
          hasVoted,
        });
      }

      setElections(electionsData);
    } catch (error) {
      console.error('Error loading elections:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (contract && account) {
      loadElections();
    }
  }, [contract, account]);

  // Render different views
  const renderView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView elections={elections} setCurrentView={setCurrentView} />;
      case 'create':
        return <CreateElectionView contract={contract} loadElections={loadElections} setCurrentView={setCurrentView} />;
      case 'vote':
        return <VoteView elections={elections} contract={contract} account={account} loadElections={loadElections} />;
      case 'results':
        return <ResultsView elections={elections} contract={contract} />;
      default:
        return <HomeView elections={elections} setCurrentView={setCurrentView} />;
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <div className="logo">🗳️</div>
          <div className="header-content">
            <h1>FHEVote</h1>
            <p className="tagline">Confidential On-Chain Voting with FHEVM</p>
          </div>
        </div>
        {!account ? (
          <button onClick={connectWallet} className="connect-btn">
            🔗 Connect Wallet
          </button>
        ) : (
          <div className="account-info">
            <span className="account-address">
              {account.slice(0, 6)}...{account.slice(-4)}
            </span>
            <button onClick={disconnectWallet} className="disconnect-btn" title="Disconnect Wallet">
              🚪 Disconnect
            </button>
          </div>
        )}
      </header>

      {account && (
        <>
          <div className="main-wrapper">
            <nav className="nav">
              <button onClick={() => setCurrentView('home')} className={currentView === 'home' ? 'active' : ''}>
                🏠 Home
              </button>
              <button onClick={() => setCurrentView('create')} className={currentView === 'create' ? 'active' : ''}>
                ➕ Create Election
              </button>
              <button onClick={() => setCurrentView('vote')} className={currentView === 'vote' ? 'active' : ''}>
                🗳️ Vote
              </button>
              <button onClick={() => setCurrentView('results')} className={currentView === 'results' ? 'active' : ''}>
                📊 Results
              </button>
            </nav>

            <main className="main-content">
              {loading ? <div className="loading">Loading...</div> : renderView()}
            </main>
          </div>

          <aside className="tutorial-sidebar">
            <div className="tutorial-header">
              <div className="tutorial-icon">📱</div>
              <h3>Quick Guide</h3>
            </div>
            <div className="tutorial-steps">
              <div className="tutorial-step">
                <div className="step-number">1</div>
                <div className="step-content">
                  <h4>Connect Your Wallet</h4>
                  <p>Click "Connect Wallet" and approve MetaMask to get started</p>
                  <span className="tutorial-badge">Required</span>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="step-number">2</div>
                <div className="step-content">
                  <h4>Create an Election</h4>
                  <p>Set up a new election with title, options, and duration</p>
                  <span className="tutorial-badge">Organizer</span>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="step-number">3</div>
                <div className="step-content">
                  <h4>Cast Your Vote</h4>
                  <p>Choose your option - secure on-chain voting 🔐</p>
                  <span className="tutorial-badge">Voter</span>
                </div>
              </div>
              <div className="tutorial-step">
                <div className="step-number">4</div>
                <div className="step-content">
                  <h4>View Results</h4>
                  <p>After the election ends, results are revealed publicly</p>
                  <span className="tutorial-badge">Public</span>
                </div>
              </div>
            </div>
            <div style={{marginTop: '24px', padding: '16px', background: 'rgba(124, 58, 237, 0.1)', borderRadius: '12px', border: '1px solid rgba(124, 58, 237, 0.3)'}}>
              <p style={{fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.6}}>
                💡 <strong style={{color: 'var(--text)'}}>Pro Tip:</strong> Your votes are secure on the blockchain. Nobody can change or manipulate the results!
              </p>
            </div>
          </aside>
        </>
      )}

      {!account && (
        <div className="welcome">
          <h2>Welcome to FHEVote</h2>
          <p>A decentralized voting platform powered by blockchain technology</p>
          <ul className="features">
            <li>🔒 Vote securely - your choices are recorded on-chain</li>
            <li>📊 Transparent tallying - results computed on-chain</li>
            <li>🚫 Prevent double voting - one vote per address</li>
            <li>🌐 Decentralized - no central authority</li>
          </ul>
          <p style={{marginTop: '40px', fontSize: '1.1rem', fontWeight: '600'}}>Connect your wallet to get started!</p>
        </div>
      )}
    </div>
  );
}

// Home View Component
function HomeView({ elections, setCurrentView }) {
  const activeElections = elections.filter(
    (e) => Date.now() / 1000 < e.endTime && !e.finalized
  );

  return (
    <div className="view">
      <h2>Dashboard</h2>
      <div className="stats">
        <div className="stat-card">
          <h3>{elections.length}</h3>
          <p>Total Elections</p>
        </div>
        <div className="stat-card">
          <h3>{activeElections.length}</h3>
          <p>Active Elections</p>
        </div>
        <div className="stat-card">
          <h3>{elections.filter((e) => e.hasVoted).length}</h3>
          <p>Your Votes</p>
        </div>
      </div>

      <div className="quick-actions">
        <button onClick={() => setCurrentView('create')} className="action-btn primary">
          Create New Election
        </button>
        <button onClick={() => setCurrentView('vote')} className="action-btn">
          Cast Your Vote
        </button>
      </div>

      {activeElections.length > 0 && (
        <div className="recent-elections">
          <h3>Active Elections</h3>
          {activeElections.map((election) => (
            <div key={election.id} className="election-card">
              <div>
                <h4>{election.title}</h4>
                <p>Ends: {new Date(election.endTime * 1000).toLocaleString()}</p>
              </div>
              <span className={election.hasVoted ? 'badge voted' : 'badge active'}>
                {election.hasVoted ? 'Voted ✓' : 'Active'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Create Election View
function CreateElectionView({ contract, loadElections, setCurrentView }) {
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [duration, setDuration] = useState(24);
  const [creating, setCreating] = useState(false);

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, '']);
    }
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const createElection = async () => {
    if (!title.trim() || options.some((o) => !o.trim())) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setCreating(true);
      const durationInSeconds = duration * 3600;
      const tx = await contract.createElection(title, options, durationInSeconds);
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Election created!');
      alert('Election created successfully!');
      await loadElections();
      setCurrentView('home');
    } catch (error) {
      console.error('Error creating election:', error);
      alert('Failed to create election: ' + error.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="view">
      <h2>Create New Election</h2>
      <div className="form">
        <div className="form-group">
          <label>Election Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Board Member Election 2024"
          />
        </div>

        <div className="form-group">
          <label>Voting Options</label>
          {options.map((option, index) => (
            <div key={index} className="option-input">
              <input
                type="text"
                value={option}
                onChange={(e) => updateOption(index, e.target.value)}
                placeholder={`Option ${index + 1}`}
              />
              {options.length > 2 && (
                <button onClick={() => removeOption(index)} className="remove-btn">
                  ✕
                </button>
              )}
            </div>
          ))}
          {options.length < 10 && (
            <button onClick={addOption} className="add-option-btn">
              + Add Option
            </button>
          )}
        </div>

        <div className="form-group">
          <label>Duration (hours)</label>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            min="1"
            max="720"
          />
        </div>

        <div className="form-actions">
          <button onClick={createElection} disabled={creating} className="submit-btn">
            {creating ? 'Creating...' : 'Create Election'}
          </button>
          <button onClick={() => setCurrentView('home')} className="cancel-btn">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// Vote View
function VoteView({ elections, contract, account, loadElections }) {
  const [selectedElection, setSelectedElection] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [voting, setVoting] = useState(false);

  const activeElections = elections.filter(
    (e) => Date.now() / 1000 < e.endTime && !e.finalized && !e.hasVoted
  );

  const castVote = async () => {
    if (!selectedElection || selectedOption === null) {
      alert('Please select an election and option');
      return;
    }

    try {
      setVoting(true);

      // Simple vote - just send the option index
      const tx = await contract.castVote(
        selectedElection.id,
        selectedOption
      );
      
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      console.log('✅ Vote confirmed!');

      alert('✅ Vote cast successfully!');
      await loadElections();
      setSelectedElection(null);
      setSelectedOption(null);
    } catch (error) {
      console.error('❌ Error casting vote:', error);
      alert('Failed to cast vote: ' + error.message);
    } finally {
      setVoting(false);
    }
  };

  return (
    <div className="view">
      <h2>Cast Your Vote</h2>

      {activeElections.length === 0 ? (
        <div className="empty-state">
          <p>No active elections available for voting.</p>
        </div>
      ) : (
        <>
          <div className="form-group">
            <label>Select Election</label>
            <select
              value={selectedElection?.id ?? ''}
              onChange={(e) => {
                const election = activeElections.find(
                  (el) => el.id === parseInt(e.target.value)
                );
                setSelectedElection(election);
                setSelectedOption(null);
              }}
            >
              <option value="">Choose an election...</option>
              {activeElections.map((election) => (
                <option key={election.id} value={election.id}>
                  {election.title}
                </option>
              ))}
            </select>
          </div>

          {selectedElection && (
            <>
              <div className="election-details">
                <h3>{selectedElection.title}</h3>
                <p>Ends: {new Date(selectedElection.endTime * 1000).toLocaleString()}</p>
              </div>

              <div className="form-group">
                <label>Choose Your Option</label>
                <div className="options-list">
                  {selectedElection.options.map((option, index) => (
                    <label key={index} className="option-label">
                      <input
                        type="radio"
                        name="vote"
                        checked={selectedOption === index}
                        onChange={() => setSelectedOption(index)}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="vote-info">
                <p>🔒 Your vote will be recorded on the blockchain</p>
                <p>✓ No one can change or manipulate your vote</p>
                <p>📊 Results will be revealed after the election ends</p>
              </div>

              <button
                onClick={castVote}
                disabled={voting || selectedOption === null}
                className="submit-btn"
              >
                {voting ? 'Casting Vote...' : 'Cast Vote'}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}

// Results View
function ResultsView({ elections, contract }) {
  const [selectedElection, setSelectedElection] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadResults = async (electionId) => {
    try {
      setLoading(true);
      const resultsData = await contract.getResults(electionId);
      setResults(resultsData.map((r) => Number(r)));
    } catch (error) {
      console.error('Error loading results:', error);
      alert('Failed to load results: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const finalizeElection = async (electionId) => {
    try {
      setLoading(true);
      const tx = await contract.finalizeElection(electionId);
      console.log('Finalizing election:', tx.hash);
      await tx.wait();
      alert('Election finalized! Results are now available.');
      await loadResults(electionId);
    } catch (error) {
      console.error('Error finalizing election:', error);
      alert('Failed to finalize election: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="view">
      <h2>Election Results</h2>

      <div className="form-group">
        <label>Select Election</label>
        <select
          value={selectedElection?.id ?? ''}
          onChange={(e) => {
            const election = elections.find((el) => el.id === parseInt(e.target.value));
            setSelectedElection(election);
            if (election?.finalized) {
              loadResults(election.id);
            } else {
              setResults(null);
            }
          }}
        >
          <option value="">Choose an election...</option>
          {elections.map((election) => (
            <option key={election.id} value={election.id}>
              {election.title} {election.finalized ? '(Finalized)' : ''}
            </option>
          ))}
        </select>
      </div>

      {selectedElection && (
        <div className="results-container">
          <h3>{selectedElection.title}</h3>
          <p>Ended: {new Date(selectedElection.endTime * 1000).toLocaleString()}</p>

          {!selectedElection.finalized && Date.now() / 1000 > selectedElection.endTime && (
            <button onClick={() => finalizeElection(selectedElection.id)} className="submit-btn" disabled={loading}>
              {loading ? 'Finalizing...' : 'Finalize & View Results'}
            </button>
          )}

          {selectedElection.finalized && results && (
            <div className="results-chart">
              {selectedElection.options.map((option, index) => {
                const total = results.reduce((a, b) => a + b, 0);
                const percentage = total > 0 ? ((results[index] / total) * 100).toFixed(1) : 0;

                return (
                  <div key={index} className="result-bar">
                    <div className="result-label">
                      <span>{option}</span>
                      <span className="result-count">{results[index]} votes ({percentage}%)</span>
                    </div>
                    <div className="bar-container">
                      <div
                        className="bar-fill"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
              <div className="total-votes">
                Total Votes: {results.reduce((a, b) => a + b, 0)}
              </div>
            </div>
          )}

          {!selectedElection.finalized && Date.now() / 1000 < selectedElection.endTime && (
            <div className="info-message">
              Election is still active. Results will be available after finalization.
            </div>
          )}
        </div>
      )}

      {loading && <div className="loading">Loading...</div>}
    </div>
  );
}

export default App;