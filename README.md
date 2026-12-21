# Famidash Editor
This is a web-based level editor for the game [Famidash](https://github.com/tfdsoft/famidash), a remake of Geometry Dash for the NES. It's designed to look like the regular Geometry Dash editor. It is made for a laptop or PC but a phone should be able to run it in some capacity.
This is still under development. You can suggest features or report bugs on the GitHub Issues page.

## How to use
### Basic Interactions
 - Left-click to place something. You can drag to place several things at once.
 - Right-click to select whatever's under the mouse. Right-click and drag to make a rectangular selection.
 - With a trackpad, swipe with two fingers to move around. With a mouse, you can either middle-click and drag, or use the scroll wheel to move horizontally and hold shift while scrolling to move vertically.
 - With a trackpad, pinch to zoom. With a mouse, use the scroll wheel while holding Control.
### UI
 - The objects are organized into tabs. Click on a tab to view each group of objects, and click on the object's icon to select it. Click the blue arrows to scroll through more objects if they don't all fit on the screen at once.
 - The Hide Tiles/Sprites buttons will hide all objects on the corresponding layer when clicked.
 - If you have selected multiple objects, ↻ and ↺ will rotate them clockwise and counterclockwise, and ↔︎ and ↕︎ will flip them horizontally and vertically. (These actions may not work great if the selection isn't a square)
 - Click the Tools button to show various editing tools, including pen, line, rectangle, fill, slope, move, and structure.
	 - Hold shift while moving a sprite to move it with pixel precision.
 - The top of the screen has the undo/redo, eraser, save, settings, and playtest buttons (click the save icon to reveal the save, load, and export buttons), as well as the GMD overlay menu.
	 - When playtesting, press X or the up arrow to jump (or tap on mobile).
	 - You can import a GMD file (geometry dash level) into this editor by dropping it onto the map or uploading it from the menu, and the level will be displayed behind the tile map so you can easily reference it when copying a level. The menu contains horizontal/vertical offset options.
### Settings
The settings menu contains settings for the starting speed, gamemode, position, and colors, tileset options, etc, as well as the title, difficulty, and song. You can select one of the preset songs or upload your own audio file (you can't put an audio file ingame, this will only work when playtesting).
To export the level settings, press the Copy button and paste the data somewhere; you can import it back with the Load button.
The settings menu also contains these editor options:
- Autosave - the editor will automatically save any edits to local storage or the file you downloaded
- Hide/show gridlines, attempt counter, playtest shadow
- Color preview - if disabled, everything will display with the default colors; useful for if there is a section in the level with dark colors
- Sprite preview - if disabled, sprites will show their one-tile icon; if enabled, sprites will look like they do ingame
- Detect set on import - when you upload a level it will try to auto detect some of the settings
- Pathline - shows the path the player took during playtesting
- Fix song drift - enabled by default, keeps your audio file in sync with the game. Disable if the audio is stuttering even when the game is running smoothly.
### Limitations
- Famidash levels have two layers; a tile and a sprite layer. There can only be one object at each spot on each layer.
- The level height is limited to 57 blocks high.
- In platformer mode you cannot scroll backwards.
- If the parallax background is enabled you can't use slopes and some sprites. The sprites that won't render properly in the current tileset will be highlighted in red.
### Objects Not in Geometry Dash
- Ninja portal (dark green) - like the cube, but you get three mid-air jumps
- Pogo (dark blue) - bounces on land, click = black orb
- Snake (light red) - like the wave; hold to go straight, release to switch gravity
- Football (gray) - hold to charge a jump, release to jump; holding longer = higher jump, holding too long = no jump
- Extra slow speed portal
- Random portal