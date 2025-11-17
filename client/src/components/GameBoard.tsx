import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { cn } from '@/lib/utils';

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

interface GameBoardProps {
  currentRound: Round | null;
  roundStatus: RoundStatus;
  timeRemaining: number;
  username: string;
  userScore: number;
  leaderboard: LeaderboardEntry[];
  onTap: () => void;
}

function GameBoard({
  currentRound,
  roundStatus,
  timeRemaining,
  username,
  userScore,
  leaderboard,
  onTap,
}: GameBoardProps) {
  const [tapAnimation, setTapAnimation] = useState<boolean>(false);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleTap = () => {
    if (roundStatus === 'active') {
      setTapAnimation(true);
      setTimeout(() => setTapAnimation(false), 200);
      onTap();
    }
  };

  const getStatusText = (): string => {
    switch (roundStatus) {
      case 'cooldown':
        return 'Cooldown';
      case 'active':
        return 'Раунд активен!';
      case 'finished':
        return 'Раунд завершен';
      default:
        return 'Ожидание раунда';
    }
  };

  const getStatusSubtext = (): string => {
    if (roundStatus === 'cooldown') {
      return `до начала раунда ${formatTime(timeRemaining)}`;
    } else if (roundStatus === 'active') {
      return `До конца осталось: ${formatTime(timeRemaining)}`;
    } else if (roundStatus === 'finished') {
      return '';
    }
    return '';
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center border-b">
        <CardTitle className="text-2xl">{getStatusText()}</CardTitle>
        {getStatusSubtext() && (
          <p className="text-muted-foreground mt-2">{getStatusSubtext()}</p>
        )}
      </CardHeader>
      <CardContent className="pt-6">
        <div className="flex flex-col items-center gap-8">
          {/* Goose Container */}
          <div className="w-full flex justify-center">
            <div
              className={cn(
                'transition-transform duration-100 select-none',
                tapAnimation && 'scale-95',
                roundStatus === 'active' && 'hover:scale-105 cursor-pointer',
                roundStatus !== 'active' && 'cursor-not-allowed'
              )}
              onClick={handleTap}
            >
              <pre className="text-[8px] leading-tight font-mono text-foreground m-0">
                {`            ░░░░░░░░░░░░░░░            
          ░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░           
        ░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░         
        ░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░         
      ░░░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░       
    ░░▒▒▒▒░░░░▓▓▓▓▓▓▓▓▓▓▓▓░░░░▒▒▒▒░░   
    ░░▒▒▒▒▒▒▒▒░░░░░░░░░░░░▒▒▒▒▒▒▒▒░░   
    ░░▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒░░   
      ░░▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒░░     
        ░░░░░░░░░░░░░░░░░░░░░░░░░░     `}
              </pre>
            </div>
          </div>

          {/* Score Section */}
          {roundStatus === 'active' && (
            <Card className="w-full max-w-xs">
              <CardContent className="pt-6 text-center">
                <p className="text-sm text-muted-foreground mb-2">Мои очки</p>
                <p className="text-5xl font-bold text-primary">{userScore}</p>
              </CardContent>
            </Card>
          )}

          {/* Finished Section */}
          {roundStatus === 'finished' && currentRound && (
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-xl text-center">
                  Статистика раунда
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-foreground">Всего:</span>
                    <span className="font-semibold">
                      {leaderboard.reduce((sum, p) => sum + p.score, 0)}
                    </span>
                  </div>
                  {leaderboard.length > 0 && (
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-yellow-400 font-semibold">
                        Победитель - {leaderboard[0].username}:
                      </span>
                      <span className="text-yellow-400 font-bold text-lg">
                        {leaderboard[0].score}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-2">
                    <span className="text-foreground">Мои очки:</span>
                    <span className="font-semibold">{userScore}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default GameBoard;

