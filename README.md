# The Last of Guss - MVP

Browser-based tapping game where players compete to tap a virtual goose during timed rounds.

## Features

- **Rounds System**: Configurable round duration and cooldown period
- **Scoring**: 1 point per tap, 10 bonus points every 11th tap
- **Real-time Updates**: WebSocket-based live score and status updates
- **User Roles**: Survivors (players) and Admins (round creators)
- **Special Rules**: Users named "Nikita" can tap but their score stays at 0

## Project Structure

```
.
├── server/              # Backend (Node.js/Express)
│   ├── index.js         # Main server file
│   └── package.json
├── client/              # Frontend (React + Tailwind CSS + shadcn/ui)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/      # shadcn/ui components
│   │   │   ├── GameBoard.js
│   │   │   ├── LoginForm.js
│   │   │   └── AdminPanel.js
│   │   ├── lib/
│   │   │   └── utils.js # Utility functions
│   │   └── App.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
└── package.json         # Root package.json for convenience scripts
```

## Setup

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Frontend Stack

- **React** - UI framework
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - High-quality component library
- **Axios** - HTTP client

### Installation

1. Install all dependencies:
```bash
npm run install-all
```

2. Set up environment variables:
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```
PORT=3001
ROUND_DURATION=60      # Round duration in seconds
COOLDOWN_DURATION=30   # Cooldown before round starts in seconds
NODE_ENV=development
```

### Running the Application

**Option 1: Run both server and client together**
```bash
npm run dev
```

**Option 2: Run separately**

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

## Usage

1. **Login**: Enter a username and select your role (Survivor or Admin)
2. **Create Round** (Admin only): Click "Создать новый раунд" to start a new round
3. **Play**: During active rounds, click the goose to tap and earn points
4. **View Scores**: Your score updates in real-time. After a round ends, see the leaderboard

## API Endpoints

- `GET /api/rounds/current` - Get current round status
- `GET /api/rounds` - Get all rounds
- `POST /api/rounds` - Create new round (Admin only)
- `POST /api/taps` - Record a tap
- `GET /api/rounds/:roundId/leaderboard` - Get leaderboard for a round
- `GET /api/scores/:username` - Get user's score for current round
- `POST /api/users/:username/admin` - Set user as admin (for testing)

## Game Rules

- **Tapping**: Only allowed during active rounds (after cooldown, before end)
- **Scoring**: 
  - Regular tap: 1 point
  - Every 11th tap: 10 points (bonus)
- **Special Case**: Users named "Nikita" can tap but their score remains 0

## Round States

- **Cooldown**: Round created but not started yet (countdown to start)
- **Active**: Round is running, players can tap
- **Finished**: Round has ended, showing final leaderboard

## Development Notes

- Backend uses in-memory storage (data resets on server restart)
- WebSocket connection for real-time updates
- Frontend polls for score updates every second
- ASCII art goose display

## Future Improvements

- Database persistence
- User authentication system
- Multiple concurrent rounds
- Enhanced animations and effects
- Sound effects
- Mobile optimization

