# QACC Tokens API

A TypeScript API server for fetching token circulating supply and related information.

## Features

- 🚀 Express.js server with TypeScript
- 🔒 Security middleware (Helmet, CORS)
- 📊 Token circulating supply endpoints
- 🛡️ Input validation and error handling
- 🔧 Environment configuration
- 📝 Comprehensive logging

## API Endpoints

### Health Check
- `GET /health` - Server health status

### Token Information
- `GET /api/tokens/circulating-supply/:tokenTicker` - Get circulating supply for a token
- `GET /api/tokens/supply/:tokenTicker` - Get total supply for a token

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd qacc-tokens
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp env.example .env
# Edit .env with your configuration
```

4. Start the development server:
```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run dev:watch` - Start development server with nodemon
- `npm run build` - Build the project for production
- `npm start` - Start production server
- `npm run clean` - Clean build directory

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `RPC_URL` | Blockchain RPC URL | https://api.mainnet-beta.solana.com |
| `API_KEY` | API key for blockchain access | (empty) |

## Project Structure

```
src/
├── controllers/     # Request handlers
├── middleware/      # Custom middleware
├── routes/         # API routes
├── services/       # Business logic
└── index.ts        # Application entry point
```

## Development

The project uses TypeScript with strict type checking. Make sure to:

1. Run `npm run build` before committing
2. Fix any TypeScript errors
3. Follow the existing code structure

## Production Deployment

1. Build the project:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and build
5. Submit a pull request

## License

MIT
