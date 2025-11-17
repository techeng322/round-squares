import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

function LoginForm({ onLogin }) {
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('survivor');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim()) {
      onLogin(username.trim(), role);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">The Last of Guss</CardTitle>
          <CardDescription>Enter your username to play</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                required
                autoFocus
                className="w-full"
              />
            </div>
            <div className="space-y-3">
              <Label>Role</Label>
              <RadioGroup value={role} onValueChange={setRole} className="flex gap-6">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="survivor" id="survivor" />
                  <Label htmlFor="survivor" className="cursor-pointer font-normal">Survivor</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="admin" id="admin" />
                  <Label htmlFor="admin" className="cursor-pointer font-normal">Admin</Label>
                </div>
              </RadioGroup>
            </div>
            <Button type="submit" className="w-full" size="lg">
              Enter Game
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default LoginForm;
