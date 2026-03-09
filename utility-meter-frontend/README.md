# UtiliSync Pro - Monitoring Dashboard

A modern, interactive frontend dashboard for visualizing utility meter data and managing devices in real-time.

## Preview

![Platform Overview](/C:/Users/Asus/.gemini/antigravity/brain/623608d4-e274-4160-97d9-949bf449cbd8/media__1773054541277.png)
*Platform Overview showing real-time insights and system consumption.*

![Meters Management](/C:/Users/Asus/.gemini/antigravity/brain/623608d4-e274-4160-97d9-949bf449cbd8/media__1773054581748.png)
*Meters Management interface for device registration and status monitoring.*


## Features

- Real-time data visualization with dynamic charts
- Meter management interface (add, update, delete meters)
- Real-time alerts and notifications via WebSockets
- Historical data analysis and reporting
- Premium dark-mode aesthetic
- Responsive design for mobile and desktop

## Tech Stack

- **Frontend**: React, Vite
- **Styling**: Vanilla CSS, Tailwind CSS
- **State Management**: React Hooks
- **Icons**: Lucide React
- **Charts**: Recharts (or similar charting library)
- **Real-time**: Socket.IO Client

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Configure the environment:
Create a `.env` file in the root directory and add your API URL:
```env
VITE_API_URL=http://localhost:3000
```

3. Run the development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Project Structure

```
utility-meter-frontend/
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Page layouts and views
│   ├── hooks/           # Custom React hooks
│   ├── services/        # API and Socket.IO services
│   ├── assets/          # Static assets
│   └── main.jsx         # App entry point
├── public/              # Static public files
└── index.html           # Main HTML entry
```

## License

MIT
