# PulseCast — Live Multi-Sport FantasyCast

A customizable, multi-sport FantasyCast web app for watching live **Pro & College** sports (**NFL**, **NCAAF**, **NBA**, **NCAAM**, **MLB**, **NHL**) with customizable visual styles, per-player X's & O's shot charts, WR target/catch/YAC/drop field maps, and live ESPN stats.

**Live Website:** https://alexanderboecking.github.io/pulsecast-fantasycast/

## Features

- **Pro + College Coverage**: NFL, **College Football (NCAAF)**, NBA, **College Basketball (NCAAM)**, MLB, and NHL — with quick `ALL` / `PRO` / `COLLEGE` filters.
- **Customizable Non-Videogamy Visuals & Scoreboards**: Choose your field/arena style (**Tactical Analytic**, **Coach's X & O Chalkboard**, or **Broadcast Live**), scoreboard header (**Minimal Wire**, **Compact Bar**, or **Broadcast Banner**), and animation intensity (**Subtle**, **Full Motion**, or **Static**).
- **Per-Player Advanced Visual Analytics**: Inspect any player on the main stage or in the Player Spotlight Drawer:
  - **Football (NFL & NCAAF)**: Route & Target Map plotting Line of Scrimmage, Air Target, Catch Spot (`●`), YAC Run vector, Tackle/Down spot (`■`), Drops/Incompletions (`✕`), and TDs (`★`) with Air vs. YAC splits.
  - **Basketball (NBA & NCAAM)**: Half-court X's & O's Shot Chart (`O` 2PT makes, `⊙` 3PT makes, `✕` misses) with live FG / 3PT / 2PT efficiency splits.
  - **Baseball & Hockey**: Individual spray charts, pitcher strike-zone plots, and attacking-zone shot maps.

- **Live Animated Sports Visualizers**
  - **NFL Football Field**: 100-yard turf with team endzones, Line of Scrimmage & 1st Down lines, Red Zone glow, curved passing arcs with flying football, rushing trails, yardage gain/loss highlights, touchdown celebrations, sacks, interceptions, and drive progression nodes.
  - **NBA Basketball Court**: Hardwood court, team-colored keys, live shot chart, assist lines, shot arcs, swish bursts, blocks, and steals.
  - **MLB Baseball Diamond + PitchCast**: Active baserunner indicators, batted-ball & home run trajectories, and a live 3×3 PitchCast strike zone with velocity, pitch type, and B/S/O LEDs.
  - **NHL Hockey Rink**: Ice surface, passing lanes, puck shot streaks, flashing goal lamps, and goalie save bursts.
- **3 Switchable UI Themes**: Choose between **Broadcast Dark** (ESPN obsidian studio), **Streamlined Light** (crisp white canvas with straight gray lines & sharp accents), and **Twilight Slate** (mid-tone steel slate) from the top-right theme menu.
- **Real Live ESPN Stats + Demo Sim**: Switch between **Live ESPN** (real-time NFL, NBA, MLB & NHL scoreboards, boxscores, team stats, win probability & plays via ESPN's public CORS API) and **Demo Sim** (instant interactive multi-sport play-by-play simulation).
- **4 Interactive Views**: Live Cast, Multi-Cast RedZone Grid, Player Stats Board, and Team Stats Center.
- **Fully Customizable (`localStorage` persisted)**: Pin watched players & teams across all 4 sports, toggle exact player stat columns and team metrics per sport, switch fantasy scoring (`Full PPR`, `Half PPR`, `Standard`), and toggle live scoring alerts.
- **Zero-Build Architecture**: Pure HTML5, CSS3, SVG, and modular JavaScript—works directly via `index.html` or over localhost with `serve.ps1`.

## Quick Start

1. Open `index.html` directly in any modern browser, **or**
2. Run the included PowerShell static server:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080
   ```
   Then open http://localhost:8080/.

## Keyboard Shortcuts

- `Space` — Pause / Resume live play stream
- `N` — Trigger next play immediately
- `B` — Trigger a highlight / big play
- `Esc` — Close Spotlight Drawer or Customize Studio
