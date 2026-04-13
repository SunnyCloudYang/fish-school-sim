# Development Roadmap

## Overview

Project timeline: ~2-3 weeks for full featured MVP
Approach: Incremental delivery with working demos at each phase

---

## Phase 1: Foundation (Day 1-2)

**Goal**: Basic fish school animation, no interaction yet

### Tasks
- [ ] Initialize project (Vite + React + TypeScript)
- [ ] Setup Tailwind CSS
- [ ] Create basic project structure
- [ ] Implement Vector class with basic operations
- [ ] Implement single Fish entity
- [ ] Implement Canvas renderer for single fish
- [ ] Add basic game loop (requestAnimationFrame)

### Deliverable
Single fish swimming around the canvas

---

## Phase 2: Boids System (Day 3-4)

**Goal**: Emergent flocking behavior

### Tasks
- [ ] Implement separation behavior
- [ ] Implement alignment behavior
- [ ] Implement cohesion behavior
- [ ] Combine all three with configurable weights
- [ ] Add boundary wrapping/avoidance
- [ ] Scale to 50+ fish
- [ ] Performance check: 60 FPS target

### Deliverable
A cohesive fish school with natural-looking movement

---

## Phase 3: Predator & Interaction (Day 5-6)

**Goal**: User-controlled predator

### Tasks
- [ ] Create Predator entity
- [ ] Implement keyboard controls (arrow keys + boost)
- [ ] Add collision detection (capture fish)
- [ ] Remove captured fish from simulation
- [ ] Basic stats: fish remaining, captures
- [ ] Visual feedback on capture

### Deliverable
Playable predator hunting fish school

---

## Phase 4: Evasion & Refinement (Day 7-8)

**Goal**: Fish react to predator

### Tasks
- [ ] Implement evasion behavior (flee from predator)
- [ ] Add evasion radius parameter
- [ ] Tune evasion vs. schooling balance
- [ ] Add visual effects (capture flash, etc.)
- [ ] Polish fish/predator rendering (better shapes)
- [ ] Add trail effect option

### Deliverable
Dynamic predator-prey interaction

---

## Phase 5: Control Panel & Stats (Day 9-10)

**Goal**: Full parameter control

### Tasks
- [ ] Create ControlPanel component
- [ ] Add sliders for all simulation parameters
  - Fish count, speed, perception
  - Boids weights (separation, alignment, cohesion)
  - Evasion strength
  - Predator settings
- [ ] Implement real-time parameter updates
- [ ] Create StatsPanel component
  - Survival rate
  - Capture rate
  - Simulation duration
- [ ] Add pause/reset controls
- [ ] Save parameter presets

### Deliverable
Full interactive simulation with adjustable parameters

---

## Phase 6: Battle Mode (Day 11-12)

**Goal**: AI vs AI strategy comparison

### Tasks
- [ ] Define predator strategies (3-4 presets)
- [ ] Define school strategies (3-4 presets)
- [ ] Implement AI-controlled predator
- [ ] Create BattleMode UI
  - Strategy selection dropdowns
  - Run N rounds option
- [ ] Aggregate battle results
- [ ] Display win rates and statistics

### Deliverable
Automated strategy comparison mode

---

## Phase 7: Polish & Extras (Day 13-14)

**Goal**: Visual appeal and UX

### Tasks
- [ ] Improve fish/predator visuals
  - Better shapes or sprites
  - Smooth rotation
  - Size variation
- [ ] Add heatmap overlay option
- [ ] Add sound effects (optional)
- [ ] Mobile touch controls (optional)
- [ ] UI polish (animations, tooltips)
- [ ] Dark/light theme
- [ ] Performance optimization pass

### Deliverable
Visually polished, user-friendly application

---

## Phase 8: Documentation & Release (Day 15)

**Goal**: Production ready

### Tasks
- [ ] Write user-facing README
- [ ] Add inline code comments
- [ ] Create demo GIF/video
- [ ] Test across browsers (Chrome, Firefox, Safari)
- [ ] Fix any remaining bugs
- [ ] Deploy (Vercel/Netlify)

### Deliverable
Released web application

---

## Future Enhancements (Post-MVP)

These are **not** in scope for initial release but good to consider:

- [ ] 3D mode with Three.js
- [ ] Genetic algorithm for evolving strategies
- [ ] Multiple predators with cooperation
- [ ] Environmental obstacles (rocks, plants)
- [ ] Different fish species with varying behaviors
- [ ] Save/load simulation states
- [ ] Export statistics to CSV/JSON
- [ ] Educational mode with explanations
- [ ] Leaderboard for capture records

---

## Milestone Checkpoints

| Milestone | Target | Key Feature |
|-----------|--------|-------------|
| M1 | Day 2 | Fish swimming animation |
| M2 | Day 4 | Full boids flocking |
| M3 | Day 6 | Playable predator |
| M4 | Day 8 | Evasion behavior |
| M5 | Day 10 | Parameter controls |
| M6 | Day 12 | Battle mode |
| M7 | Day 14 | Polished UI |
| M8 | Day 15 | Released |

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Performance issues with many fish | Implement spatial hashing early (Phase 2) |
| Boids behavior doesn't look natural | Reference existing implementations, tune parameters |
| UI too complex | Keep controls minimal, use sensible defaults |
| Battle mode too simplistic | Start with clear strategy differences, iterate |

---

## Development Notes

### Branch Strategy
```
main        # Stable releases
├── dev     # Development
│   ├── feature/boids
│   ├── feature/predator
│   ├── feature/control-panel
│   └── feature/battle-mode
```

### Commit Convention
```
feat: add boids separation behavior
fix: correct boundary wrapping
docs: update roadmap
style: improve fish rendering
refactor: extract Vector class
perf: add spatial hashing
test: add collision detection tests
```

---

## Quick Start Commands

```bash
# Create project
npm create vite@latest fish-school-sim -- --template react-ts
cd fish-school-sim

# Setup dependencies
npm install zustand
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p

# Development
npm run dev

# Build
npm run build
```
