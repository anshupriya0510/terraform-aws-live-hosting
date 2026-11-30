# 🚀 SPACE DEFENDER

A high-performance 2D arcade space shooter built with **HTML5 `<canvas>`**, **Vanilla JavaScript (ES6+ classes)**, and **Tailwind CSS**. Designed in a vibrant **Neon Synthwave** aesthetic with procedural graphics, procedural Web Audio API sound synthesis, multi-layer parallax starfield, boss battles, power-up systems, object-pooled particle engines, and cross-platform keyboard + mobile touch controls.

---

## 🎮 Live Preview & Visual Aesthetic

- **Theme**: Neon Synthwave (Deep cosmic violet background `#05010f` to `#0b1030` with glowing `#00f5ff` Cyan, `#ff00ff` Magenta, `#ffb300` Amber, and `#00ff88` Emerald accents).
- **Typography**: Google Font **Orbitron** with glowing text-shadow animations.
- **Visuals**: Procedural vector drawing (no external images or sprites), CRT scanlines & radial vignette overlay, screen shake, and hit flash effects.
- **Audio**: 100% procedural Web Audio API synthesizer (no external audio files) with lasers, noise-filtered explosions, arpeggio power-up chimes, damage rumble, and game over fanfares.

---

## 🕹️ Controls

### ⌨️ Desktop (Keyboard)
| Key | Action |
|---|---|
| **W / A / S / D** or **Arrow Keys** | Move player ship (smooth acceleration & friction) |
| **Space** | Fire plasma lasers (hold for auto-fire) |
| **P** or **Escape** | Pause / Resume mission |
| **R** | Quick restart (on Pause or Game Over screens) |
| **M** | Toggle audio mute |
| **Enter** or **Space** | Start game / Play again |

### 📱 Mobile & Touch Devices
Touch controls appear automatically on touch-capable screens and mobile viewports:
- **Drag-to-Fly**: Touch and drag anywhere on the canvas to guide your ship with smooth touch interpolation.
- **On-Screen Directional Buttons**: Tap **◀** and **▶** buttons at the bottom-left to steer.
- **On-Screen Fire Button**: Large neon **FIRE** button at the bottom-right to auto-fire lasers.
- **Auto-Fire on Drag**: Holding your finger on the canvas automatically fires plasma bolts while steering.

---

## ⚡ Game Features

1. **State Machine & Glassmorphic UI**:
   - `START`, `PLAYING`, `PAUSED`, and `GAME_OVER` states with animated scale/opacity transitions.
   - Live HUD showing Score, Wave Counter, Hull Integrity bar, and High Score.
   - Auto-pause when the browser tab loses focus.

2. **Wave Progression & Boss Battles**:
   - Dynamic difficulty scaling with enemy speed, health, and spawn frequency.
   - **Enemies**:
     - **Drone**: Quick scout ship, straightforward trajectory.
     - **Zigzag Fighter**: Sine-wave maneuvering craft that returns fire at higher waves.
     - **Asteroid**: Tumbling cosmic rock that shatters into smaller high-velocity shards upon destruction.
     - **Boss Mothership (Every 5th Wave)**: Heavy warship with dedicated health bar, horizontal strafing, and 3-way spread plasma cannons.

3. **Power-Up System**:
   - **Rapid Fire (⚡)**: High-speed laser burst.
   - **Shield (🛡)**: Absorbs damage and generates a visual energy bubble around your hull.
   - **Triple Shot (⟨⟩)**: Multi-angle spread cannons.
   - **Hull Repair (♥)**: Restores ship integrity.
   - Active countdown timers rendered in the bottom-left glassmorphism bar.

4. **Scoring & High Score Persistence**:
   - Combo multiplier system rewards chaining rapid kills up to 8✕.
   - High score is saved persistently in `localStorage` (wrapped safely in `try/catch`).
   - Celebratory **"★ NEW HIGH SCORE! ★"** glowing animation triggers when a new record is set.

5. **Performance Pass (Rock-solid 60 FPS)**:
   - Zero allocation during combat via **Object Pooling** for player lasers, enemy bullets, and particles.
   - Adaptive particle limits (`CONFIG.PARTICLE_CAP_DESKTOP` vs `CONFIG.PARTICLE_CAP_MOBILE`) tailored to device capabilities.
   - Strict delta-time physics capping to eliminate frame-rate spikes.

---

## 💻 How to Run Locally

Because Space Defender has **zero build steps, zero node dependencies, and zero external asset downloads**, you can run it instantly using any of the methods below:

### Method 1: Open Directly in Browser
Double-click `index.html` or open it with your browser:
```bash
# Windows
start index.html

# macOS
open index.html

# Linux
xdg-open index.html
```

### Method 2: Local Static HTTP Server
Using Python:
```bash
# Python 3
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your browser.

Using Node.js:
```bash
npx serve .
```

---

## 🌐 How to Deploy

### Option 1: GitHub Pages (Free & 1-Click)
1. Initialize git and commit your files:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of Space Defender"
   ```
2. Create a new repository on [GitHub](https://github.com).
3. Push to your repository:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git branch -M main
   git push -u origin main
   ```
4. In GitHub repository settings:
   - Go to **Settings** > **Pages**.
   - Under **Source**, choose **Deploy from a branch**.
   - Select branch **main** and folder **/(root)**, then click **Save**.
5. Your game will be live at `https://<your-username>.github.io/<your-repo-name>/`.

### Option 2: Vercel (Instant Zero-Config)
1. Install Vercel CLI or deploy via the dashboard:
   ```bash
   npx vercel
   ```
2. Or connect your GitHub repository in [vercel.com](https://vercel.com/new).
3. Framework preset: **Other** / **None** (Root directory: `./`).
4. Click **Deploy**. All relative asset links work out of the box!

### Option 3: Netlify
1. Drag and drop the project folder directly into [Netlify Drop](https://app.netlify.com/drop).
2. The game will be online with an SSL URL immediately.

---

## 📁 Project Structure

```
├── index.html        # Main HTML5 Canvas markup, HUD, and state overlays
├── style.css         # Neon glow filters, CRT scanlines, and UI animations
├── game.js           # ES6+ classes: Game, Player, WaveManager, AudioManager, etc.
└── README.md         # Documentation, controls, and deployment guides
```

---

## 📜 License
MIT License. Free for personal and commercial game development learning.
