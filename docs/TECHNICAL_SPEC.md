# Technical Specification

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        React App                            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   UI Layer  │  │ Control Panel│  │   Stats Dashboard   │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
│         │                │                     │             │
│         ▼                ▼                     ▼             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Zustand State Store                    │    │
│  │  - simulationParams  - gameState  - battleResults   │    │
│  └────────────────────────┬────────────────────────────┘    │
│                           │                                 │
│                           ▼                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │            Simulation Engine (Core)                 │    │
│  │  ┌───────────┐  ┌───────────┐  ┌───────────────┐   │    │
│  │  │   Boids   │  │ Predator  │  │   Collision   │   │    │
│  │  │  System   │  │  System   │  │   Detector    │   │    │
│  │  └───────────┘  └───────────┘  └───────────────┘   │    │
│  └────────────────────────┬────────────────────────────┘    │
│                           │                                 │
│                           ▼                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Canvas 2D Renderer                     │    │
│  │  - Fish rendering  - Predator rendering             │    │
│  │  - Trails/Heatmap  - UI overlays                    │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## 2. Core Systems

### 2.1 Boids System

The classic Boids algorithm with three fundamental rules:

#### Separation
Avoid crowding neighbors within a certain radius.
```typescript
function separation(fish: Fish, neighbors: Fish[]): Vector {
  let steer = new Vector(0, 0);
  for (const neighbor of neighbors) {
    const d = distance(fish.position, neighbor.position);
    if (d > 0 && d < SEPARATION_RADIUS) {
      let diff = Vector.sub(fish.position, neighbor.position);
      diff.normalize();
      diff.div(d); // Weight by distance
      steer.add(diff);
    }
  }
  return steer.limit(MAX_FORCE);
}
```

#### Alignment
Steer towards the average heading of neighbors.
```typescript
function alignment(fish: Fish, neighbors: Fish[]): Vector {
  let avgVelocity = new Vector(0, 0);
  for (const neighbor of neighbors) {
    avgVelocity.add(neighbor.velocity);
  }
  avgVelocity.div(neighbors.length);
  avgVelocity.setMag(MAX_SPEED);
  let steer = Vector.sub(avgVelocity, fish.velocity);
  return steer.limit(MAX_FORCE);
}
```

#### Cohesion
Steer towards the average position of neighbors.
```typescript
function cohesion(fish: Fish, neighbors: Fish[]): Vector {
  let center = new Vector(0, 0);
  for (const neighbor of neighbors) {
    center.add(neighbor.position);
  }
  center.div(neighbors.length);
  return seek(fish, center);
}
```

### 2.2 Predator System

#### Predator Behaviors

| Strategy | Description | Parameters |
|----------|-------------|------------|
| **Direct Chase** | Straight line pursuit | speed, predictionFactor = 0 |
| **Predictive** | Intercept based on prey velocity | predictionFactor = 1-3 |
| **Zigzag** | Erratic movement to confuse | zigzagFrequency, zigzagAmplitude |
| **Circle** | Circle around school before attack | circleRadius, attackTiming |

#### Predator AI (for Battle Mode)
```typescript
interface PredatorStrategy {
  name: string;
  pursuitType: 'direct' | 'predictive' | 'zigzag' | 'circle';
  speedMultiplier: number;      // 0.8 - 1.5
  predictionFactor: number;     // 0 - 3
  cooldownFrames: number;       // Frames between attacks
  targetSelection: 'nearest' | 'weakest' | 'random' | 'center';
}
```

### 2.3 Evasion System

Fish evasion behavior when predator is detected:

```typescript
function evade(fish: Fish, predator: Predator): Vector {
  const d = distance(fish.position, predator.position);
  if (d < EVASION_RADIUS) {
    let flee = Vector.sub(fish.position, predator.position);
    flee.normalize();
    flee.mult(MAX_SPEED * EVASION_BOOST);
    let steer = Vector.sub(flee, fish.velocity);
    return steer.limit(MAX_FORCE * EVASION_FORCE_MULT);
  }
  return new Vector(0, 0);
}
```

#### School Evasion Strategies

| Strategy | Description | Effect |
|----------|-------------|--------|
| **Compact** | Tight grouping, confusion effect | Higher collision risk, harder to target single fish |
| **Scatter** | Rapid dispersal on threat | Lower individual capture rate, harder to regroup |
| **Flash** | Quick directional change then regroup | Unpredictable movement |
| **Fountain** | Split around predator and merge behind | Elegant evasion pattern |

### 2.4 Collision Detection

Simple circle-based collision for MVP:
```typescript
function checkCapture(predator: Predator, fish: Fish): boolean {
  return distance(predator.position, fish.position) < CAPTURE_RADIUS;
}
```

Optimization: Spatial hashing for O(n) neighbor lookup instead of O(n²).
```typescript
class SpatialHash {
  private cells: Map<string, Entity[]> = new Map();
  private cellSize: number;

  insert(entity: Entity) {
    const key = this.getCellKey(entity.position);
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key)!.push(entity);
  }

  getNearby(position: Vector): Entity[] {
    const results: Entity[] = [];
    // Check 3x3 grid of cells
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const key = this.getCellKey({
          x: position.x + dx * this.cellSize,
          y: position.y + dy * this.cellSize
        });
        const cell = this.cells.get(key);
        if (cell) results.push(...cell);
      }
    }
    return results;
  }
}
```

## 3. Data Models

```typescript
// Core entities
interface Vector {
  x: number;
  y: number;
}

interface Entity {
  id: string;
  position: Vector;
  velocity: Vector;
  acceleration: Vector;
  rotation: number;
}

interface Fish extends Entity {
  size: number;
  color: string;
  isAlive: boolean;
  perceptionRadius: number;
  separationRadius: number;
}

interface Predator extends Entity {
  size: number;
  color: string;
  strategy: PredatorStrategy;
  captures: number;
  lastCaptureFrame: number;
}

// Simulation state
interface SimulationParams {
  fishCount: number;
  fishSpeed: number;
  fishPerceptionRadius: number;
  separationWeight: number;
  alignmentWeight: number;
  cohesionWeight: number;
  evasionWeight: number;
  predatorCount: number;
  predatorSpeed: number;
  captureRadius: number;
  boundsWidth: number;
  boundsHeight: number;
}

interface GameState {
  mode: 'control' | 'observe' | 'battle';
  isPaused: boolean;
  frame: number;
  fish: Fish[];
  predators: Predator[];
  stats: SimulationStats;
}

interface SimulationStats {
  initialFishCount: number;
  capturedFish: number;
  survivalRate: number;
  captureRate: number; // captures per second
  averageCaptureTime: number;
  duration: number; // seconds
}
```

## 4. Rendering System

### 4.1 Canvas Renderer

```typescript
class Renderer {
  private ctx: CanvasRenderingContext2D;
  private showTrails: boolean = false;
  private showPerception: boolean = false;

  clear() {
    this.ctx.fillStyle = '#0a1628'; // Deep ocean blue
    this.ctx.fillRect(0, 0, this.width, this.height);
  }

  drawFish(fish: Fish) {
    this.ctx.save();
    this.ctx.translate(fish.position.x, fish.position.y);
    this.ctx.rotate(fish.rotation);

    // Fish body (triangle shape)
    this.ctx.beginPath();
    this.ctx.moveTo(fish.size, 0);
    this.ctx.lineTo(-fish.size * 0.7, fish.size * 0.4);
    this.ctx.lineTo(-fish.size * 0.7, -fish.size * 0.4);
    this.ctx.closePath();
    this.ctx.fillStyle = fish.isAlive ? fish.color : '#666';
    this.ctx.fill();

    this.ctx.restore();
  }

  drawPredator(predator: Predator) {
    this.ctx.save();
    this.ctx.translate(predator.position.x, predator.position.y);
    this.ctx.rotate(predator.rotation);

    // Shark-like shape
    this.ctx.beginPath();
    this.ctx.moveTo(predator.size, 0);
    this.ctx.lineTo(-predator.size * 0.6, predator.size * 0.5);
    this.ctx.lineTo(-predator.size * 0.8, 0);
    this.ctx.lineTo(-predator.size * 0.6, -predator.size * 0.5);
    this.ctx.closePath();
    this.ctx.fillStyle = predator.color;
    this.ctx.fill();

    this.ctx.restore();
  }
}
```

### 4.2 Visual Effects

- **Motion Trails**: Optional fading trail behind each entity
- **Perception Radius**: Visualize fish's field of awareness (debug mode)
- **Heatmap**: Track areas of high activity/capture
- **Water Ripple**: Subtle effect on fish movement

## 5. User Interaction

### 5.1 Control Mode (Keyboard)

```typescript
const keyState = {
  up: false,
  down: false,
  left: false,
  right: false,
  boost: false
};

// In game loop
function updatePredatorControl(predator: Predator) {
  const acceleration = new Vector(0, 0);

  if (keyState.up) acceleration.y -= PREDATOR_ACCEL;
  if (keyState.down) acceleration.y += PREDATOR_ACCEL;
  if (keyState.left) acceleration.x -= PREDATOR_ACCEL;
  if (keyState.right) acceleration.x += PREDATOR_ACCEL;

  if (keyState.boost) acceleration.mult(2);

  predator.acceleration = acceleration;
}
```

### 5.2 Observe Mode (Parameter Panel)

Users adjust simulation parameters via sliders/inputs:
- Fish count, speed, perception
- Boids weights (separation, alignment, cohesion)
- Evasion strength
- Predator settings

## 6. Battle Mode

Predefined strategy combinations compete automatically:

```typescript
const BATTLE_STRATEGIES = {
  predator: [
    { name: 'Hunter', pursuitType: 'predictive', speedMultiplier: 1.2, targetSelection: 'nearest' },
    { name: 'Ambusher', pursuitType: 'circle', speedMultiplier: 0.9, targetSelection: 'center' },
    { name: 'Chaotic', pursuitType: 'zigzag', speedMultiplier: 1.1, targetSelection: 'random' },
  ],
  school: [
    { name: 'Compact', cohesionWeight: 2.0, separationWeight: 0.5, evasionType: 'compact' },
    { name: 'Scatter', cohesionWeight: 0.5, separationWeight: 2.0, evasionType: 'scatter' },
    { name: 'Flash', cohesionWeight: 1.0, separationWeight: 1.0, evasionType: 'flash' },
  ]
};

interface BattleResult {
  predatorStrategy: string;
  schoolStrategy: string;
  winner: 'predator' | 'school';
  survivalRate: number;
  duration: number;
  captures: number;
}
```

## 7. Performance Considerations

### 7.1 Optimization Strategies

1. **Spatial Hashing**: O(n) neighbor queries
2. **Object Pooling**: Reuse fish entities instead of create/destroy
3. **Throttled Rendering**: Cap at 60 FPS, skip frames if needed
4. **Web Workers**: Offload heavy calculations (optional for larger scales)

### 7.2 Scalability

| Fish Count | Performance Target | Notes |
|------------|-------------------|-------|
| 50-100 | 60 FPS | Baseline, smooth |
| 100-300 | 60 FPS | Spatial hashing required |
| 300-500 | 30+ FPS | Consider Web Worker |
| 500+ | 30 FPS | Reduce visual fidelity |

## 8. Project Structure

```
fish-school-sim/
├── src/
│   ├── main.tsx                 # Entry point
│   ├── App.tsx                  # Main app component
│   ├── components/
│   │   ├── Simulation.tsx       # Canvas container
│   │   ├── ControlPanel.tsx     # Parameter controls
│   │   ├── StatsPanel.tsx       # Statistics display
│   │   └── BattleMode.tsx       # Battle mode UI
│   ├── engine/
│   │   ├── Simulation.ts        # Main simulation loop
│   │   ├── BoidsSystem.ts       # Boids calculations
│   │   ├── PredatorSystem.ts    # Predator behavior
│   │   ├── EvasionSystem.ts     # Evasion behavior
│   │   ├── SpatialHash.ts       # Spatial optimization
│   │   └── types.ts             # Type definitions
│   ├── renderer/
│   │   ├── CanvasRenderer.ts    # Main canvas renderer
│   │   ├── TrailEffect.ts       # Trail rendering
│   │   └── Heatmap.ts           # Heatmap overlay
│   ├── store/
│   │   └── useSimulationStore.ts  # Zustand store
│   ├── hooks/
│   │   ├── useGameLoop.ts       # RAF loop
│   │   └── useKeyboard.ts       # Keyboard input
│   └── utils/
│       ├── Vector.ts            # Vector math
│       └── math.ts              # Helper functions
├── docs/
│   ├── TECHNICAL_SPEC.md
│   └── ROADMAP.md
├── public/
│   └── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## 9. Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "zustand": "^4.5.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0"
  }
}
```

## 10. Future Enhancements

- 3D rendering with Three.js
- Genetic algorithm for strategy evolution
- Multiple predator cooperation
- Environmental obstacles
- Save/load simulation states
- Export statistics to CSV/JSON
