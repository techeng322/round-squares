import React, { useState, useEffect } from 'react';
import axios from 'axios';
import GameBoard from './components/GameBoard';
import AdminPanel from './components/AdminPanel';
import LoginForm from './components/LoginForm';
import { Button } from './components/ui/button';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

type UserRole = 'survivor' | 'admin';
type RoundStatus = 'no_round' | 'cooldown' | 'active' | 'finished';

interface Round {
  id: string;
  startTime: number;
  endTime: number;
}

interface LeaderboardEntry {
  username: string;
  score: number;
}

function App() {
  const [username, setUsername] = useState<string>(
    localStorage.getItem('username') || ''
  );
  const [userRole, setUserRole] = useState<UserRole>(
    (localStorage.getItem('userRole') as UserRole) || 'survivor'
  );
  const [currentRound, setCurrentRound] = useState<Round | null>(null);
  const [roundStatus, setRoundStatus] = useState<RoundStatus>('no_round');
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [userScore, setUserScore] = useState<number>(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (username) {
      fetchCurrentRound();
      fetchUserScore();
      connectWebSocket();

      const interval = setInterval(() => {
        updateTimeRemaining();
        fetchUserScore();
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [username]);

  const connectWebSocket = () => {
    const ws = new WebSocket(`ws://localhost:3001`);

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'round_update' || data.type === 'round_created') {
        setCurrentRound(data.round);
        setRoundStatus(data.status);
        updateTimeRemaining();
      }

      if (data.type === 'tap_update') {
        if (data.userScore && data.userScore.username === username) {
          setUserScore(data.userScore.score);
        }
        if (data.leaderboard) {
          setLeaderboard(data.leaderboard);
        }
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  };

  const fetchCurrentRound = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/rounds/current`);
      setCurrentRound(response.data.round);
      setRoundStatus(response.data.status);
      updateTimeRemaining();

      if (response.data.round) {
        fetchLeaderboard(response.data.round.id);
      }
    } catch (error) {
      console.error('Error fetching round:', error);
    }
  };

  const fetchUserScore = async () => {
    if (!username) return;
    try {
      const response = await axios.get(`${API_URL}/api/scores/${username}`);
      setUserScore(response.data.score);
    } catch (error) {
      console.error('Error fetching score:', error);
    }
  };

  const fetchLeaderboard = async (roundId: string) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/rounds/${roundId}/leaderboard`
      );
      setLeaderboard(response.data);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    }
  };

  const updateTimeRemaining = () => {
    if (!currentRound) {
      setTimeRemaining(0);
      return;
    }

    const now = Date.now();
    let remaining = 0;

    if (roundStatus === 'cooldown') {
      remaining = Math.max(
        0,
        Math.floor((currentRound.startTime - now) / 1000)
      );
    } else if (roundStatus === 'active') {
      remaining = Math.max(0, Math.floor((currentRound.endTime - now) / 1000));
    } else {
      remaining = 0;
    }

    setTimeRemaining(remaining);
  };

  const handleLogin = async (name: string, role: UserRole) => {
    setUsername(name);
    setUserRole(role);
    localStorage.setItem('username', name);
    localStorage.setItem('userRole', role);

    // Set user role on backend
    if (role === 'admin') {
      try {
        await axios.post(`${API_URL}/api/users/${name}/admin`);
      } catch (error) {
        console.error('Error setting admin role:', error);
      }
    }
  };

  const handleLogout = () => {
    setUsername('');
    setUserRole('survivor');
    localStorage.removeItem('username');
    localStorage.removeItem('userRole');
    setCurrentRound(null);
    setRoundStatus('no_round');
    setUserScore(0);
    setLeaderboard([]);
  };

  if (!username) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-border pb-4">
          <h1 className="text-2xl font-bold text-foreground">
            The Last of Guss
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-foreground font-medium">{username}</span>
            {userRole === 'admin' && (
              <span className="px-3 py-1 rounded-md bg-secondary text-secondary-foreground text-sm font-semibold">
                Admin
              </span>
            )}
            <Button onClick={handleLogout} variant="destructive" size="sm">
              Logout
            </Button>
          </div>
        </div>

        {/* Admin Panel */}
        {userRole === 'admin' && (
          <AdminPanel
            username={username}
            onRoundCreated={fetchCurrentRound}
          />
        )}

        {/* Game Board */}
        <GameBoard
          currentRound={currentRound}
          roundStatus={roundStatus}
          timeRemaining={timeRemaining}
          username={username}
          userScore={userScore}
          leaderboard={leaderboard}
          onTap={async () => {
            try {
              const response = await axios.post(`${API_URL}/api/taps`, {
                username,
              });
              if (response.data.isBonus) {
                // Visual feedback for bonus
                console.log('Bonus tap!');
              }
            } catch (error) {
              console.error('Error tapping:', error);
              if (axios.isAxiosError(error)) {
                alert(error.response?.data?.error || 'Failed to tap');
              } else {
                alert('Failed to tap');
              }
            }
          }}
        />
      </div>
    </div>
  );
}

export default App;

