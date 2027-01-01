TO:R Sprite Studio v1.1.0
Tactics Ogre Reborn  /  Battle sprite editor and preview

Quick start on Windows

Run Start Sprite Studio.cmd to detect your Steam installation automatically.
Keep the files together. The launcher can also accept a game folder or its
Data folder dropped onto it. It uses Node.js 22.12 or newer. Once the page
loads you may close the console. Start the launcher again to reload.

You can also open Sprite Studio.html in a current desktop browser. Click
Locate game folder and choose Tactics Ogre Reborn or Data. The browser
requires folder access even when the HTML is beside the game executable.
On browsers that prompt for the whole folder, select Data. The reader
works offline, loads the local game including active mods, and never
writes to the game or uploads files. The HTML works without Node.js or
a separate editor. To switch or reload, use Game sprites > Locate game folder.
The game readers come from the TO:R Editor. Their source and the GNU GPL
v3 licence are included in the HTML and launcher module.

Game sprites lists the registered battle actors. Search by name, class or
file stem. Each card shows the starting palette. Hover over it to see the
source. Studio checks character and portrait matches, fixed base-class
colours, battle appearances and story cast records. For faction-dependent
units it estimates a default from the most frequent ordinary appearances.
The Sprite sheet palette menu lists the default and recorded alternatives
first, followed by the rest of the bank. P00 can be a real character colour.
An explicit Fallback label means no match was found. Selecting the unit
again in Game sprites restores the original colours.
The animation list marks missing poses. Some characters have limited art.

Without a game folder

Drop PNGs, choose New blank sprite or open Weapons for the light blue
placeholders. No stock sprite sheets or equipment artwork are bundled.
Open a previous Battle-Sheets.html to import its pre-rendered layers.
Custom weapons on the stage take priority over those layers.

Advanced mode

Open a sprite and choose Advanced in the top bar or in Edit pixels.
The left canvas opens on your sprite. The right one starts on another pose.
Click a canvas header or footer to focus it without drawing. Your active
canvas has a mint underline. Choose Single for more space.

Reference opens a game actor, an open sprite, the original, a matching pair
of body PNGs or one still. Reference pixels are read-only. Link poses follows
the same pose number, Link view connects pan and zoom, and Overlay traces
the opposite canvas at its pivot. Adjust opacity beside Overlay. The Motion
preview includes Weapon offset when an action uses a weapon. Each +1 raises
the weapon by four native pixels. Click the preview to edit the current
pose. Space pauses. Pick a pose while
paused to inspect it, or drag the motion slider to examine an action.
For a single still the pivot defaults to 84% down the image.

Use M for a rectangle, Q for a lasso, W for connected pixels or Ctrl-click
with the wand for all matching colours. Select colour finds every instance
of the current slot. Escape deselects. Cut, copy and flip operate on the
current layer. Without a selection they use the cell. Copying from a
reference focuses the editable canvas. Pasting between palettes matches
colours to the destination palette.

Ctrl+V starts a floating paste at the same pivot. Drag inside its outline,
nudge with arrow keys or use Flip X and Flip Y. The original pixels stay in
place while you position the piece. You can move it back from beyond a cell
edge. Click outside the outline, press Enter or choose Place to set it down.
The outline clears. Escape or Cancel paste discards the piece. Ctrl+Z
cancels a floating paste or undoes a completed placement in one step.
Changing tool or pose also places the piece. Paste across applies a batch
directly. V moves an ordinary selection by cutting it from its layer.

+ Scratch opens a 160 x 160 page for spare parts or colour studies. Find
earlier pages in either canvas menu. Each page uses the same layer stack.
Layers supports up to 12 layers. Rename, reorder, lock or hide them, or
adjust opacity. Indexed artwork blends into the available palette.

Shift-click pose thumbnails to mark several. The scope menu selects one
cell, marked poses or all poses for Paste across, Position and Finish. Shared
rectangles move once. Edit partial overlaps individually. On scratch pages
these operations only affect that page.

Position previews X and Y shifts, with an option to move all layers and
follow the body with water and aura settings. Positive Y moves down. Check
poses lists empty poses, edge contact and size. The delta column compares
the bottom pixel with the same pose on a reference of the same layout.
Match reference foot height uses the lowest visible pixel of the opposite
cell. Check tails, raised feet and flying poses before accepting a shift.
Edge contact alone does not establish that a pose has been clipped.

Finish previews shading on the active layer with outline and detail
protection. A selection restricts shading in This cell mode. For PSP-scale
art, choose 4x pen and Grid. Each brush pixel fills a 4 x 4 block. Preview
V5 render reads the entire active cell or batch as logical blocks and runs
the local Lodis enlargement model. It expects indexed Reborn colour slots.
For an RGB sheet load the game and use Convert to game palette on the stage
first. Check eyes, small details and silhouettes with Before. Apply keeps
the result as one undo step. Discard cancels the preview.

Save project (Ctrl+S) downloads a layered .torstudio file. Use Open sheets
to reopen it. This file contains the actual reference and scratch artwork.
To detach a reference, choose Reference and Current sprite. Export makes a
flat copy from visible layers and excludes guides, scratch and references.
Scratch export is separate. Done leaves a copy in Open sheets until you
close the tab. Making changes in Standard creates a separate, flattened
copy. Save a project before leaving if you want to keep the layers.

Drawing and saving in Standard

Edit pixels opens the current pose at its original dimensions. Paint with B,
erase with E or the right mouse button, pick a colour with I or Alt, fill
with F and draw a line with L. G toggles the pixel grid and O shows the last
pose. Zoom with the wheel and pan with the middle button or Shift-drag.
Use square brackets to switch poses. Use the arrow keys to nudge a whole
cell by one pixel. Moving past the edges clips the drawing. Ctrl+C and
Ctrl+V copy and replace a cell at its pivot. Ctrl+Z and Ctrl+Y undo and
redo strokes. Multipart monsters have a Part selector. Shared cell edits
affect every pose that reads those pixels. Find in motion finds an action
using that cell in the current direction.

In the humanoid editor, use Guides or H to show the reference layer.
Gold rings mark the hands and mint lines mark boot tips, including raised
feet. F00 to F27 use Denam and F28 to F33 use Canopus. Hidden limbs can
have no mark. Toggle each set separately and adjust the opacity. Hover
over the reference name for coordinates in the cell. Choose half scale
for a 64-pixel grid. These targets follow the pose pivot and stay out of
saved images. Hover over the markers or their controls to see what they do.

Choose a weapon attack and Find strike, then open Edit pixels and press H.
Blue crosses estimate the weapon contact near each reference hand. Studio
finds the closest opaque weapon pixel within 8 native pixels of the reference
hand at offset zero. It moves that point with the weapon. Each +1 in Weapon
offset raises it by 4 native pixels. Gold hand rings stay fixed. Check the
preview visually since a nearby weapon pixel can be a guard or blade.
The grid keeps the last matching tick while playback visits other poses.
Hover over Grip for the action, tick, offset and any missing contact.

Game actors and new sheets created in game mode use the installed body
palette bank. Palette changes remap the complete indexed sheet, preserving
each palette slot. Index 0 stays transparent. Studio reads its own indexed
PNGs back with the slots intact. For RGB artwork, selecting a brush palette
only changes the available paint colours.

To try faction colours, open both indexed PNGs from the same set in game
mode. Under Sprite sheet, change Palette during playback. The viewer keeps
each pixel in its existing slot and shows that slot in the selected palette.
Choose Sheet palette to restore the embedded colours. When Studio recognises
the original palette, the label also shows its P number.

The animation and GIF use the preview colours. Edit pixels and body-sheet
exports retain the original colours unless you deliberately change them in
the editor. A preview is most useful when the sheet already uses Reborn's
slot assignments. An arbitrary indexed PNG may use different slots.

In game mode, open a body PNG and choose Convert to game palette under
Sprite sheet. Pick the target and compare poses. Create indexed copy opens
the new version for painting. Both versions stay in Open sheets for this
session. Use Save sheets before closing. This maps colours on the loaded
pages and keeps the existing dimensions and layout.

Conversion uses the editor's weighted RGB distance. Pixels below 50%
opacity become transparent and the others become opaque. It preserves
matching indexed slots where available. RGB alone cannot distinguish
identical colours used for different materials. Check faction variants and
correct any wrong slots in the pixel editor.

Done keeps a working copy for this tab. Open sheets lists your copies.
Save sheets downloads the body PNG or a ZIP of both pages. Save changes
before closing or reloading. The launcher never installs edited artwork.

Weapons

Open Weapons in the top bar, even with no unit loaded. Filter by type or
search by name, item ID or sheet ID. Game items can share sheet numbers.
Blue shows the placeholder set. Drafts holds your work until the tab closes.

Choose New weapon or Import PNG and match the attack type to your sheet.
Normal sheets use four 64 px cells across a 256 × 64 PNG. Whips use three
rows for a 256 × 192 PNG. New sheets can use the selected template colours,
a game weapon palette (W), or free colour. During import, selecting W maps
the nearest colours. Changing W in the editor instead preserves slot numbers.

Select a cell to paint it, or pause an attack and choose Edit weapon. On the
main stage, Find strike followed by Edit weapon opens the current cell.
Use Find use to see a matching attack frame. Change the direction, step
between frames or scrub the tick slider to see how a cell is reused.
Template shows a faint reference. Hands marks the estimated reference
hand centres inside the cell, including the effects of flips and offset.
Some frames show no hands. The centre cross marks the cell pivot.
Turn rotates 90 degrees clockwise. Reset restores the cell as opened.

Keep draft returns to Weapons. Use on stage previews the weapon with the
current compatible unit. Use default on the main stage clears an override.
Save PNG writes the full sheet with the current colours, without the
height offset, template, unit or guides. Export before closing the tab.

Water and aura

Choose Water & aura after drawing your body sheets. Water mask estimates
a contact curve per pose from the battle layout and available local masks,
then fits it to the edited silhouette. Move the waterline for every pose
or just the selected cell. Drag on the sprite to redraw the contact line.
Turn off Touches water for a dry or airborne pose. Adjust Depth fade for
the green channel. Use Play walk to cycle through the source cells.
Contact overlay illustrates the mask data. Mask RGB and Alpha show the
individual texture information. The walk check shows the source pieces,
including separate monster parts. Confirm the final effect in battle.

Aura builds a blurred silhouette from a source pose. Adjust its softness,
strength and position. Brush on the intensity or right-click to erase.
The editor keeps red and alpha equal and tapers the outside edge.
An unused 8 × 8 companion stays blank. Actors with two small blank slots
retain both. For a custom sprite choose a matching target layout.

Save set packages both body PNGs, both _mask.png files and both _aura.png
files for a complete native pair. Match suffix 0 to Body 1 and suffix 1
to Body 2 in the TO:R Editor. Preserve all four channels of each mask.
A paint program can erase hidden RGB information when it saves a mask.
Grid exports keep grid dimensions and partial inputs have fewer files.
Use a complete native pair and the target's correct layout for import.
The exported images contain the result. Slider settings and undo history
are local to the current tab.

Preparing sheets

• Use transparent PNGs at their original size. The tool reads the colours
  displayed by the PNG. Leave transparent padding and the foot pivot intact.
• For native Reborn layouts, select both pages at once, in either order.
  Body 1 is 512 × 384. Body 2 is 1024 × 256. Both unit types use these sizes,
  so check the animation layout before confirming. A single page is allowed.
• For uniform grids, use pose order starting at 00 and reading left to right.
  Choose columns, rows and a common origin in pixels from the top left of
  each cell. A common humanoid layout uses 7 × 4 cells at 96 × 128, pivot
  48, 108. For 128 × 128 cells use 64, 108. Choose Uniform grid if a page
  happens to be the same size as an editor atlas.
• Humanoids use 28 ground poses and six optional flight poses. Large units
  have nine layout choices plus two special layouts. Dorgalua XL uses
  a 2048 × 1760 first body page. The Flood Dragon uses the regular Dragon bank.
  A 4 × 4 monster grid only supplies 16 poses. Use the native page pair for
  the complete set, including multipart attacks. Missing poses are flagged.
• Drop a revised sheet and enable Replace current sprite to keep your place.
  Replace a single native page this way to keep the other page. The layout
  has to match. Unit selections and offsets last for this tab only.

Animation and alignment

Action numbers are the game's battle tracks. The list also includes weapon
choices that share motion and two labelled review sequences. Some names
describe the visible motion. No story cutscenes, projectiles, sound, targets,
terrain effects, weapon trails from separate effects or spell particles are
simulated. Actions available in a layout can exceed what a class can use.
The dark dragon's action 95 references invalid poses 27 and 28, so it is
omitted. Front-only tracks display a front-view notice when needed.

Use the four arrows to face the unit. The frame strip shows the pose number
and duration in 60 Hz ticks. Choose a frame to pause. Take hit holds the
native impact pose. Choose Hit & recover to see a ready pose on either side.
Press the crosshair next to Sprite sheet to find the source rectangles.
The stage crosshair shows pivot and bounds. Drag to pan, scroll to zoom
and click the zoom value to fit. Onion skin shows the previous frame.

Weapon offset matches the editor's Weapon picture offset field. Add 1
to raise the weapon by four texture pixels. Use Show 0 to compare. Set
the final number in your project yourself. This tool never writes to it.
Base equipment uses the lowest attack value, with level and ID as tie
breakers. The hammer uses Halt Hammer. Bronze Knuckles demonstrate the
second fist motion. Punch, Slap, Throwing Dagger and Rail Against appear
among the other native actions. Custom weapon sheets use 256 × 64 PNGs,
or 256 × 192 for the whip.

Export

Export GIF saves one loop with a transparent or solid background.
Animation sheet lets you save up to 24 clips as one labelled GIF on a solid
background. Shorter clips repeat whole cycles and then hold their final
frame. The camera saves a transparent PNG. Guides and the tile are for
preview only. GIF has a 256-colour limit and timing rounds to hundredths
of a second. Very short steps can take longer in GIFs than in the viewer.

Space    Play or pause             Left / Right    Previous or next frame
Home     Restart                   Shift + arrows  Step one tick
F        Focus stage               G               Toggle guides
O        Onion skin                L               Toggle loop
/        Search                    0               Fit stage

