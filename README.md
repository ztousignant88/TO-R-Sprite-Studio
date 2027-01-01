# Sprite Studio for Tactics Ogre: Reborn

Draw a battle sprite, play its walk cycle and check where a weapon lands before importing it into a mod. Sprite Studio runs locally in a desktop browser and works with humanoids and large monsters.

**[Download Sprite-Studio.zip](https://github.com/ztousignant88/tor-reborn-sprite-studio/releases/latest/download/Sprite-Studio.zip)** · [Full user guide and keyboard shortcuts](src/Readme.txt) · [Releases](https://github.com/ztousignant88/tor-reborn-sprite-studio/releases)

## Get started

1. Download **Sprite-Studio.zip** from Releases and extract the folder.
2. Open **Sprite Studio.html** in a current version of Chrome or Edge. You can start with a blank sprite, drop in a PNG or open **Weapons**.
3. To see your installed sprites and equipment, choose **Locate game folder** and select the **Tactics Ogre Reborn** folder or its **Data** folder. In Steam, use **Manage → Browse local files** to find it.

For automatic detection on Windows, install [Node.js](https://nodejs.org/) 22.12 or newer on your PATH and run **Start Sprite Studio.cmd**. You can also drop the game folder onto the launcher. The HTML file works on its own without Node.js.

**Save your work before closing or reloading the tab.** Drafts stay in the current session. Studio reads your game locally, including active mods. It never installs edits or uploads files.

## What you can do

| Tool | Use it to |
| --- | --- |
| Animation preview | Review walks, hits, recovery, attacks, casting and available flight poses in four directions. Step through poses or individual 60 Hz ticks. |
| Pixel editor | Paint, fill, pick colours, trace the previous pose and check the hand, grip and foot guides. |
| Weapon editor | Create or import a weapon, edit individual cells and check the grip on a moving unit. Try the blue placeholders without a game installation. |
| Palette tools | Preview faction colours and convert artwork to an indexed game palette. |
| Water and aura | Generate companion textures and adjust the waterline, fade and aura by hand. |
| Export | Save PNGs, a complete sheet set, a single GIF or a labelled GIF of up to 24 actions. |

### Check a weapon grip

Select an attack and choose **Find strike**. Open **Edit pixels** and press **H**. Gold rings show reference hands. Blue crosses estimate contact with the weapon. Each +1 on **Weapon offset** raises the weapon by four texture pixels. Use **Show 0** to compare, then enter the chosen value in your mod project.

### Preparing your artwork

Select both native body pages together, typically 512 × 384 and 1024 × 256 pixels. Choose the correct layout for the unit. For evenly spaced cells, use **Uniform grid** and set the pivot. Studio flags missing poses. The preview focuses on body and weapon motion. Separate spell effects, targets, projectiles and terrain are outside its scope.

## Build from source

With Node.js 22.12 or newer, run `node build.mjs` from a checkout. This checks the scripts and motion data and writes the complete app to `dist/Sprite Studio/`. No package install, game files or separate editor checkout are required.

The `src` folder contains the UI, rendering and editing code. `editor-readers.js` contains the bundled game reader source shared by both loading methods. `tracks.b64` and `light.b64` contain compressed JSON for motion and layout data and the blue placeholder set. The optional Windows launcher loads the local library through a loopback server.

## Credits and licence

This unofficial community tool uses the [TO:R Editor](https://github.com/ztousignant88/tor-reborn-editor) readers. See the [GNU GPL v3 licence](LICENSE) and [third-party notices](NOTICE.txt). Tactics Ogre: Reborn and its artwork belong to their respective owners. The download includes no stock unit sheets, portraits or original equipment textures.
