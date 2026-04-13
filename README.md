# 🐟 Fish School Simulation

A beautiful interactive simulation of fish schooling behavior and predator-prey dynamics, built with React + TypeScript + Canvas.

![Demo](./docs/demo.png)

## ✨ Features

### 🐠 Boids Algorithm
Realistic fish schooling behavior with:
- **Separation** - Avoid crowding neighbors
- **Alignment** - Steer towards average heading
- **Cohesion** - Move toward center of local group

### 🦈 Predator-Prey Dynamics
- **4 Predator Strategies**: Hunter, Predictor, Zigzagger, Ambusher
- **4 Evasion Strategies**: Compact, Scatter, Flash, Balanced
- **Keyboard Control**: Take direct control of the predator (WASD + Shift for boost)

### 🎮 Game Modes
| Mode | Description |
|------|-------------|
| **Observe** | Watch AI predator hunt fish school |
| **Control** | Take direct control of the predator |
| **Battle** | Compare AI strategies against each other |

### 🎨 Visual Effects
- **Fish Trails** - See movement patterns
- **Heatmap** - Visualize activity density
- **Deep Ocean Theme** - Immersive underwater atmosphere

### 📊 Real-time Statistics
- Fish count & survival rate
- Capture rate over time
- Duration tracking

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

Open http://localhost:3000 in your browser.

## 🎯 Controls

### Control Mode (Keyboard)
| Key | Action |
|-----|--------|
| W / ↑ | Move Up |
| S / ↓ | Move Down |
| A / ← | Move Left |
| D / → | Move Right |
| Shift | Boost Speed |

### All Modes
| Key | Action |
|-----|--------|
| Space | Pause/Resume |
| R | Reset |

## ⚙️ Parameters

Adjust simulation parameters in real-time:

| Parameter | Description | Range |
|-----------|-------------|-------|
| Fish Count | Number of fish in school | 20-300 |
| Fish Speed | Maximum fish velocity | 1-8 |
| Perception Radius | How far fish can sense | 20-150 |
| Separation | Weight for avoiding neighbors | 0-4 |
| Alignment | Weight for matching direction | 0-4 |
| Cohesion | Weight for staying together | 0-4 |
| Evasion | Weight for fleeing predator | 0-5 |

## 🧠 AI Strategies

### Predator Strategies
| Strategy | Description |
|----------|-------------|
| **Hunter** | Direct pursuit - always chases nearest fish |
| **Predictor** | Anticipates fish movement - intercepts target |
| **Zigzagger** | Erratic movement - confuses fish |
| **Ambusher** | Waits patiently - sudden bursts of speed |

### School Strategies
| Strategy | Description |
|----------|-------------|
| **Compact** | Stay tight together - safety in numbers |
| **Scatter** | Spread out quickly - dilute predator focus |
| **Flash** | Sudden scatter and regroup - confuse predator |
| **Balanced** | Dynamic mix of strategies |

## 🛠 Tech Stack

| Technology | Purpose |
|------------|---------|
| React 18 | UI Framework |
| TypeScript | Type Safety |
| Canvas 2D | Rendering |
| Zustand | State Management |
| Vite | Build Tool |
| Tailwind CSS | Styling |

## 📁 Project Structure

```
src/
├── components/
│   ├── Simulation.tsx    # Main canvas & game loop
│   ├── ControlPanel.tsx  # Parameter controls
│   └── BattleMode.tsx    # AI strategy comparison
├── engine/
│   ├── BoidsEngine.ts    # Core flocking algorithm
│   ├── Predator.ts       # Predator behavior
│   ├── BattleEngine.ts   # AI battle system
│   └── EntityFactory.ts  # Entity creation
├── renderer/
│   └── CanvasRenderer.ts # Canvas drawing
├── store/
│   └── useSimulationStore.ts # Zustand store
└── types/
    └── types.ts          # TypeScript interfaces
```

## 📚 Documentation

- [Technical Specification](./docs/TECHNICAL_SPEC.md)
- [Development Roadmap](./docs/ROADMAP.md)

## 🎮 Demo

Visit the live demo: [Coming Soon]

## 📝 License

MIT License - feel free to use for your own projects!

---

Built with ❤️ for exploring emergent behavior and collective intelligence.
