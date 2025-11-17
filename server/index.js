require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());

// Configuration
const PORT = process.env.PORT || 3001;
const ROUND_DURATION = parseInt(process.env.ROUND_DURATION || 60) * 1000; // Convert to milliseconds
const COOLDOWN_DURATION = parseInt(process.env.COOLDOWN_DURATION || 30) * 1000; // Convert to milliseconds

// In-memory storage (for MVP)
const rounds = [];
const taps = [];
const users = new Map(); // username -> { id, username, role }

// Helper function to get or create user
function getOrCreateUser(username, role = 'survivor') {
  if (!users.has(username)) {
    users.set(username, {
      id: uuidv4(),
      username,
      role
    });
  } else {
    // Update role if provided and different
    const user = users.get(username);
    if (role && role !== user.role) {
      user.role = role;
    }
  }
  return users.get(username);
}

// Helper function to get active round
function getActiveRound() {
  const now = Date.now();
  return rounds.find(round => {
    return now >= round.startTime && now < round.endTime;
  });
}

// Helper function to get current round (active or in cooldown)
function getCurrentRound() {
  const now = Date.now();
  return rounds.find(round => {
    return now >= round.createdAt && now < round.endTime;
  });
}

// Helper function to calculate score for a user in a round
function calculateScore(userId, roundId) {
  const userTaps = taps.filter(tap => 
    tap.userId === userId && tap.roundId === roundId
  );
  
  let score = 0;
  userTaps.forEach((tap, index) => {
    if ((index + 1) % 11 === 0) {
      score += 10; // Bonus for every 11th tap
    } else {
      score += 1;
    }
  });
  
  return score;
}

// Helper function to get leaderboard for a round
function getLeaderboard(roundId) {
  const roundTaps = taps.filter(tap => tap.roundId === roundId);
  const userScores = new Map();
  
  roundTaps.forEach(tap => {
    const user = Array.from(users.values()).find(u => u.id === tap.userId);
    // Special case: Nikita's score is always 0
    if (user && user.username === 'Nikita') {
      if (!userScores.has(user.id)) {
        userScores.set(user.id, { userId: user.id, username: user.username, score: 0, taps: 0 });
      }
      const scoreData = userScores.get(user.id);
      scoreData.taps += 1;
    } else {
      if (!userScores.has(tap.userId)) {
        const user = Array.from(users.values()).find(u => u.id === tap.userId);
        userScores.set(tap.userId, { 
          userId: tap.userId, 
          username: user ? user.username : 'Unknown', 
          score: 0, 
          taps: 0 
        });
      }
      const scoreData = userScores.get(tap.userId);
      scoreData.taps += 1;
      if (scoreData.taps % 11 === 0) {
        scoreData.score += 10;
      } else {
        scoreData.score += 1;
      }
    }
  });
  
  return Array.from(userScores.values())
    .sort((a, b) => b.score - a.score);
}

// Broadcast to all connected clients
function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
}

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('Client connected');
  
  // Send current round status on connection
  const currentRound = getCurrentRound();
  if (currentRound) {
    ws.send(JSON.stringify({
      type: 'round_update',
      round: currentRound,
      status: getRoundStatus(currentRound)
    }));
  }
  
  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

// Helper function to get round status
function getRoundStatus(round) {
  const now = Date.now();
  if (now < round.startTime) {
    return 'cooldown';
  } else if (now >= round.startTime && now < round.endTime) {
    return 'active';
  } else {
    return 'finished';
  }
}

// API Routes

// Get current round
app.get('/api/rounds/current', (req, res) => {
  const currentRound = getCurrentRound();
  if (!currentRound) {
    return res.json({ round: null, status: 'no_round' });
  }
  
  res.json({
    round: currentRound,
    status: getRoundStatus(currentRound)
  });
});

// Get all rounds
app.get('/api/rounds', (req, res) => {
  res.json(rounds.sort((a, b) => b.createdAt - a.createdAt));
});

// Create new round (Admin only)
app.post('/api/rounds', (req, res) => {
  const { username, role } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: 'Username required' });
  }
  
  // Set user role if provided
  const userRole = role || 'survivor';
  const user = getOrCreateUser(username, userRole);
  
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can create rounds' });
  }
  
  const now = Date.now();
  const newRound = {
    id: uuidv4(),
    createdAt: now,
    startTime: now + COOLDOWN_DURATION,
    endTime: now + COOLDOWN_DURATION + ROUND_DURATION
  };
  
  rounds.push(newRound);
  
  // Broadcast new round
  broadcast({
    type: 'round_created',
    round: newRound,
    status: getRoundStatus(newRound)
  });
  
  res.json(newRound);
});

// Tap endpoint
app.post('/api/taps', (req, res) => {
  const { username } = req.body;
  
  if (!username) {
    return res.status(400).json({ error: 'Username required' });
  }
  
  const user = getOrCreateUser(username, 'survivor');
  const activeRound = getActiveRound();
  
  if (!activeRound) {
    return res.status(400).json({ error: 'No active round' });
  }
  
  // Create tap
  const tap = {
    id: uuidv4(),
    userId: user.id,
    roundId: activeRound.id,
    timestamp: Date.now()
  };
  
  taps.push(tap);
  
  // Calculate score
  const score = calculateScore(user.id, activeRound.id);
  
  // Broadcast update
  const leaderboard = getLeaderboard(activeRound.id);
  broadcast({
    type: 'tap_update',
    roundId: activeRound.id,
    leaderboard,
    userScore: { userId: user.id, username: user.username, score }
  });
  
  res.json({
    success: true,
    tap,
    score,
    isBonus: taps.filter(t => t.userId === user.id && t.roundId === activeRound.id).length % 11 === 0
  });
});

// Get leaderboard for a round
app.get('/api/rounds/:roundId/leaderboard', (req, res) => {
  const { roundId } = req.params;
  const leaderboard = getLeaderboard(roundId);
  res.json(leaderboard);
});

// Get user score for current round
app.get('/api/scores/:username', (req, res) => {
  const { username } = req.params;
  const user = users.get(username);
  
  if (!user) {
    return res.json({ score: 0, taps: 0 });
  }
  
  const currentRound = getCurrentRound();
  if (!currentRound) {
    return res.json({ score: 0, taps: 0 });
  }
  
  const userTaps = taps.filter(tap => 
    tap.userId === user.id && tap.roundId === currentRound.id
  );
  
  const score = calculateScore(user.id, currentRound.id);
  
  res.json({
    score: user.username === 'Nikita' ? 0 : score,
    taps: userTaps.length
  });
});

// Set user as admin (for testing)
app.post('/api/users/:username/admin', (req, res) => {
  const { username } = req.params;
  const user = getOrCreateUser(username, 'admin');
  user.role = 'admin';
  res.json(user);
});

// Start round status update interval
setInterval(() => {
  const currentRound = getCurrentRound();
  if (currentRound) {
    broadcast({
      type: 'round_update',
      round: currentRound,
      status: getRoundStatus(currentRound)
    });
  }
}, 1000); // Update every second

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Round duration: ${ROUND_DURATION / 1000}s`);
  console.log(`Cooldown duration: ${COOLDOWN_DURATION / 1000}s`);
});

