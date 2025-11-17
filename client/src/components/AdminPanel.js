import React, { useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

function AdminPanel({ username, onRoundCreated }) {
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');

  const handleCreateRound = async () => {
    setIsCreating(true);
    setMessage('');
    
    try {
      // First ensure user is admin
      await axios.post(`${API_URL}/api/users/${username}/admin`);
      // Then create round
      await axios.post(`${API_URL}/api/rounds`, { username, role: 'admin' });
      setMessage('Раунд успешно создан!');
      onRoundCreated();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage(error.response?.data?.error || 'Ошибка при создании раунда');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto mb-6 border-secondary">
      <CardHeader>
        <CardTitle className="text-secondary">Панель администратора</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={handleCreateRound} 
          disabled={isCreating}
          variant="secondary"
          className="w-full"
        >
          {isCreating ? 'Создание...' : 'Создать новый раунд'}
        </Button>
        {message && (
          <div className={cn(
            "p-3 rounded-md text-center text-sm font-medium",
            message.includes('Ошибка') 
              ? "bg-destructive text-destructive-foreground" 
              : "bg-primary text-primary-foreground"
          )}>
            {message}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AdminPanel;
