# Fish School Simulation

A web-based interactive simulation of fish schooling behavior and predator-prey dynamics.

## Overview

This project simulates the emergent behavior of fish schools using the Boids algorithm, combined with predator-prey interactions. Users can control either the predator or influence the fish school's strategy to explore what tactics maximize survival or hunting success.

## Features

- **Real-time Fish Schooling**: Classic Boids algorithm (separation, alignment, cohesion)
- **Predator-Prey Dynamics**: Multiple predator strategies and evasion behaviors
- **Dual Control Mode**: Keyboard control OR parameter adjustment mode
- **Visual Analytics**: Survival rates, capture statistics, trajectory heatmaps
- **AI Battle Mode**: Pit predefined strategies against each other

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Rendering**: Canvas 2D (optionally p5.js)
- **State Management**: Zustand
- **Build**: Vite
- **Styling**: Tailwind CSS

## Quick Start

```bash
npm install
npm run dev
```

## Documentation

- [Technical Specification](docs/TECHNICAL_SPEC.md)
- [Development Roadmap](docs/ROADMAP.md)

## License

MIT
