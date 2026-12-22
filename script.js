function sleep(t) {return new Promise(resolve => setTimeout(resolve, t))};
function gid(x) {return document.getElementById(x)};
function gcl(x) {return document.getElementsByClassName(x)[0]};
function mod(a,b) { return ((a%b)+b)%b };
function dispToGrid(x,y) {return [Math.floor((x-camera.x)/camera.z/cellSize),Math.floor((y-camera.y)/camera.z/cellSize)]};
function pinchDist(a,b) {return Math.sqrt((a.clientX-b.clientX)**2 + (a.clientY-b.clientY)**2)};

for (let el of [
    'canvas', 'parallaxCanvas', 'groundCanvas', 'tilesetCanvas', 'attemptCanvas', 'setBg', 'setG', 'gameCanvas', 'imageCanvas', 'gmdCanvas'
]) {window[el] = gid(el)};
canvas.width = window.innerWidth;
canvas.height = window.innerHeight-240;
setBg.width = setG.width = 280;
setBg.height = setG.height = 70;
gameCanvas.width = 256;
gameCanvas.height = 240;
gmdCanvas.width = canvas.width;
gmdCanvas.height = canvas.height;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const parallaxCtx = parallaxCanvas.getContext('2d');
const groundCtx = groundCanvas.getContext('2d');
const tilesetCtx = tilesetCanvas.getContext('2d');
const attemptCtx = attemptCanvas.getContext('2d');
const setBgCtx = setBg.getContext('2d');
const setGCtx = setG.getContext('2d');
const gameCtx = gameCanvas.getContext('2d');
const imageCtx = imageCanvas.getContext('2d');
for (let context of [parallaxCtx, groundCtx, tilesetCtx, attemptCtx, setBgCtx, setGCtx, gameCtx, imageCtx]) {
    context.imageSmoothingEnabled = false;
    context.willReadFrequently = true;
};
const [parallaxImg,noParallaxImg,groundImg,attemptImg,playerImg,startPosImg,colorsImg]
    = ['parallax.bmp','noparallax.bmp','ground.bmp','attempt.png','icon/cube.png','startpos.png','colors.png']
    .map(i => Object.assign(new Image(), {src: i}));
let tileImg = new Image(); tileImg.src = `tilesets/BlocksaSpikesaSawsaSlopesnone.png`;
let spriteImg = new Image(); spriteImg.src = `sprites.png`;
let previewSpriteImg = new Image();

let fileHandle, autosaveTimeout;
let compiledState = false; //editor state from when game was last compiled, don't recompile if identical to current state
let openTab = 0;
let tool = 0; //pen, line, rect, fill, move, slope, structure, insert, startpos
let camera = {x: 40, y: -1650+window.innerHeight, z: 1.01};
let selectedTile = 16;
let selectionGrid = false;
let selectedArea = false;
let shiftingSprite = false;
let layerShown = [true,true];
let history = [];
let historyIndex = -1;
let openPopup = false;
let prefs = [1,1,1,1,0,0,1,1,1];
const prefNames = ['autosave','gridline','attempt','colorPreview','spritePreview','shadow','autoDetect','pathline','fixSongDrift'];
let gridSize = [128,32];
let bgColor = 146;
let groundColor = 130;
let objColor = 176;
let prevColors = [0,0,0];
let playtesting = false;
let playtestState = {x:0,y:0};
let playtestScroll = [0,0];
const levelSong = new Audio();
let songFrames = -1;
let muteGame = false; // replace ingame audio with uploaded audio
let startPos = [0,gridSize[1]-1];
let gmdRenderer, gmd;
const cellSize = 40;
const optionsDefault = [
    'A', //block set (0)
    'A', //spike set (1)
    false, //slopes (2)
    'DECO1', // sprite set (3)
    false, //platformer (4)
    18, //bg color (5)
    2, //ground color (6)
    0, //gamemode (7)
    0, //speed (8)
    7, //maxfallspeed (9)
    3, //stars (10)
    'NORMAL', //difficulty (11)
    'LEVEL', 'NAME',
    [], //sprite shifts (14)
    0xB0, 0x00, 0x02, 0xEF, //player spawn and scroll y (15-18)
    'stereo_madness' //song (19)
];
let options = JSON.parse(JSON.stringify(optionsDefault));
let tileGrid = Array.from({length: gridSize[1]},()=>Array(gridSize[0]).fill(0));
let spriteGrid = Array.from({length: gridSize[1]},()=>Array(gridSize[0]).fill(-1));
if (localStorage.getItem('famidash_editor_version')!=2) {
    localStorage.setItem('famidash_editor_version',2);
    localStorage.setItem('famidash_editor_autosave',JSON.stringify([tileGrid,spriteGrid,gridSize,options]));
    localStorage.setItem('famidash_editor_prefs', JSON.stringify(prefs));
};
if (localStorage.getItem('famidash_editor_prefs')) prefs = JSON.parse(localStorage.getItem('famidash_editor_prefs'));
while (prefs.length < 9) {prefs.push(1)};
for (let i = 0; i < 9; i++) {
    gid(prefNames[i]+'Enable').checked = prefs[i];
};
if (localStorage.getItem('famidash_editor_autosave')&&prefs[0]) {
    let loaded = JSON.parse(localStorage.getItem('famidash_editor_autosave'));
    [tileGrid,spriteGrid,gridSize,] = loaded;
    startPos = [0,gridSize[1]-1];
    for (let i = 0; i < 20; i++) {
        updateJson(i,loaded[3][i])
    };
};

const bgTriggers = [128,129,130,131,132,133,134,135,136,137,138,139,140,143,144,145,146,147,148,149,150,151,152,153,154,155,156,160,161,162,163,164,165,166,167,168,169,170,171,172];
const bgColors = [
    [[102,102,102],[0,0,0]],
    [[13,41,131],[0,0,0]],
    [[20,18,160],[0,0,0]],
    [[53,5,157],[0,0,0]],
    [[84,12,121],[0,0,0]],
    [[100,16,63],[0,0,0]],
    [[99,19,9],[0,0,0]],
    [[79,33,8],[0,0,0]],
    [[51,53,10],[0,0,0]],
    [[32,71,15],[0,0,0]],
    [[33,81,18],[0,0,0]],
    [[31,78,22],[0,0,0]],
    [[24,63,76],[0,0,0]],
    [[0,0,0],[0,0,0]],
    [[173,173,173],[102,102,102]],
    [[45,94,209],[13,41,131]],
    [[66,64,205],[20,18,160]],
    [[108,44,244],[53,5,157]],
    [[147,40,197],[84,12,121]],
    [[168,47,120],[100,16,63]],
    [[167,60,42],[99,19,9]],
    [[143,82,27],[79,33,8]],
    [[107,109,31],[51,53,10]],
    [[78,133,37],[32,71,15]],
    [[66,145,40],[33,81,18]],
    [[62,141,62],[31,78,22]],
    [[53,122,139],[24,63,76]],
    [[255,255,255],[173,173,173]],
    [[118,174,249],[45,94,209]],
    [[146,144,248],[66,64,205]],
    [[187,122,247],[108,44,244]],
    [[226,114,248],[147,40,197]],
    [[236,119,200],[168,47,120]],
    [[238,136,118],[167,60,42]],
    [[223,161,65],[143,82,27]],
    [[188,190,60],[107,109,31]],
    [[154,214,66],[78,133,37]],
    [[131,225,82],[66,145,40]],
    [[118,221,139],[62,141,62]],
    [[112,202,219],[53,122,139]],
];
const objColors = [
    [255,255,255],
    [45,94,209],
    [66,64,205],
    [108,44,244],
    [147,40,197],
    [168,47,120],
    [167,60,42],
    [223,161,65],
    [188,190,60],
    [154,214,66],
    [131,225,82],
    [118,221,139],
    [112,202,219],
    [118,174,249],
    [143,82,27],
    [0,0,0]
];
const spriteFrames = [
    1,1,1,1,1,4,4,4,1,1,4,4,4,4,4,0,
    1,1,1,1,1,1,1,1,1,1,4,4,0,0,0,0,
    1,1,1,1,1,4,4,4,4,0,2,2,2,1,1,1,
    1,1,2,2,2,2,2,2,2,2,2,2,2,1,2,2,
    0,0,0,0,4,2,2,0,0,2,2,1,2,2,1,1,
    2,2,4,4,2,2,1,1,1,2,2,2,2,2,2,1,
    1,1,1,1,0,4,1,1,1,1,0,0,0,1,4,0,
    0,0,0,0,0,0,0,0,0,0,4,0,0,0,0,0,
];
// PRELOAD IMAGES
let imgPreload = [];
preloadImages();
function preloadImages() {
    imgPreload = [];
    for (let i of ['parallax.bmp','noparallax.bmp']) {
        const img = new Image();
        img.src = i;
        imgPreload.push(img);
    };
    for (let blocks of ['a','b','c','d']) {
        for (let spikes of ['a','b','c']) {
            for (let slopes of ['a','none']) {
                const img = new Image();
                img.src = `tilesets/Blocks${blocks}Spikes${spikes}SawsaSlopes${slopes}.png`;
                imgPreload.push(img);
            }}};
    for (let i = 0; i < 128; i++) {
        if (spriteFrames[i]) {
            for (let j = 0; j < spriteFrames[i]; j++) {
                const img = new Image();
                img.src = `sprites/${i}_${j}.png`;
                imgPreload.push(img);
            }}};
};

let mousepos = [0,0];
let drag = [0,0,0,0];
let mouseState = 0; // 0=none, 1=left, 2=right
const isMobile = window.matchMedia('(pointer: coarse)').matches;
let swiping = false;
let initZoom, prevZoomDistance;
document.addEventListener('mousemove', (e)=>{
    if (mouseState == 3) {
        let deltaX = e.clientX-mousepos[0];
        let deltaY = e.clientY-mousepos[1];
        if (playtesting) {
            playtestScroll[0] += e.shiftKey?deltaY:deltaX;
            playtestScroll[1] += e.shiftKey?deltaX:deltaY;
        } else {
            camera.x += e.shiftKey?deltaY:deltaX;
            camera.y += e.shiftKey?deltaX:deltaY;
        }
    };
    mousepos = [e.clientX,e.clientY];
    [drag[2],drag[3]] = mousepos;
    if (tool==0 && mouseState==1) placeBlock();
    draw();
    if (mousepos[1]>125) {
        gid('saveContainer').style.width = '0px';
    };
});
canvas.addEventListener('touchmove', (e)=>{
    e.preventDefault();
    if (e.touches.length > 1) {
        const prevZoom = camera.z;
        camera.z = initZoom * (pinchDist(e.touches[0],e.touches[1]) / prevZoomDistance);
        camera.z = Math.max(0.2, Math.min(camera.z, 8));
        mousepos = [(e.touches[0].clientX+e.touches[1].clientX)/2,(e.touches[0].clientY+e.touches[1].clientY)/2];
        camera.x += (mousepos[0] - camera.x) * (1 - (camera.z/prevZoom));
        camera.y += (mousepos[1] - camera.y) * (1 - (camera.z/prevZoom));
        draw();
    } else {
        document.dispatchEvent(new MouseEvent('mousemove', {
            clientX: e.touches[0].clientX,
            clientY: e.touches[0].clientY
        }));
    };
}, {passive: false});

gid('triangleLeft').addEventListener('click', ()=>{
    gid(`tc${openTab}`).scrollTop -= 219;
});
gid('triangleRight').addEventListener('click', ()=>{
    if (gid(`tc${openTab}`).scrollTop/219 < (gid(`tc${openTab}`).childElementCount-1)/(Math.floor((window.innerWidth-665)/69)*3)-1) gid(`tc${openTab}`).scrollTop += 219;
});
gid('btn-1').addEventListener('click', ()=>{selectTile(-1)});
gid('undo').addEventListener('click', undo);
gid('redo').addEventListener('click', redo);
gid('saveIcon').addEventListener('click', ()=>{
    if (gid('saveContainer').style.width == '0px') {
        gid('save').style.opacity = gid('load').style.opacity = gid('exportRom').style.opacity = gid('exportImage').style.opacity = gid('exportFdlvl').style.opacity = gid('loadFdlvl').style.opacity = '100%';
        gid('saveContainer').style.width = '480px';
    } else {
        gid('save').style.opacity = gid('load').style.opacity = gid('exportRom').style.opacity = gid('exportImage').style.opacity = gid('exportFdlvl').style.opacity = gid('loadFdlvl').style.opacity = '0%';
        gid('saveContainer').style.width = '0px';
    }
});
gid('save').addEventListener('click', save);
gid('load').addEventListener('click', ()=>{gid('fileLoad').click()});
gid('fileLoad').addEventListener('change', (e)=>{
    let file = e.target.files[0];
    if (file.name.endsWith('.fdlvl')) { loadFDLVL(file) }
    else { load(file) };
});
gid('exportRom').addEventListener('click', async ()=>{
    let currentState = JSON.stringify([tileGrid,spriteGrid,gridSize,options,startPos]);
    if (currentState!=compiledState) {
        compiledState = currentState;
        await buildMain(true);
        levelSong.pause();
    };
    const url = URL.createObjectURL(new Blob([nes.romData], { type: 'application/octet-stream' }));
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'famidash.nes';
    a.click();
    URL.revokeObjectURL(url);
});
gid('exportImage').addEventListener('click', exportImage);
gid('exportFdlvl').addEventListener('click', saveFDLVL);
gid('loadFdlvl').addEventListener('click', ()=>{gid('fileLoad').click()});
gid('play').addEventListener('click', async ()=>{
    if (playtesting) {
        playtesting = false;
        gid('play').src = 'ui/play.png';
        levelSong.pause();
    } else {
        let currentState = JSON.stringify([tileGrid,spriteGrid,gridSize,options,startPos]);
        if (currentState==compiledState) {
            nes.reloadROM();
        } else {
            compiledState = currentState;
            await buildMain();
        };
        playtesting = true;
        gid('play').src = 'ui/pause.png';
    }
});
gid('buildButton').addEventListener('click', ()=>{
    gid('buildContainer').style.display = 'block';
    gid('toolsContainer').style.display = 'none';
    gid('buildButton').classList.add('cyanButton');
    gid('toolsButton').classList.remove('cyanButton');
});
gid('toolsButton').addEventListener('click', ()=>{
    gid('buildContainer').style.display = 'none';
    gid('toolsContainer').style.display = 'block';
    gid('toolsButton').classList.add('cyanButton');
    gid('buildButton').classList.remove('cyanButton');
});
if (isMobile) {
    gid('swipeButton').hidden = false;
    gid('transformContainer').style.right = '120px';
    gid('transformContainer').style.width = '90px';
};
gid('swipeButton').addEventListener('click', ()=>{
    swiping = !swiping;
    if (swiping) {
        gid('swipeButton').classList.add('cyanButton');
    } else {
        gid('swipeButton').classList.remove('cyanButton');
    };
});
gid('penTool').addEventListener('click', ()=>{toolButton(0)});
gid('lineTool').addEventListener('click', ()=>{toolButton(1)});
gid('rectTool').addEventListener('click', ()=>{toolButton(2)});
gid('fillTool').addEventListener('click', ()=>{toolButton(3)});
gid('slopeTool').addEventListener('click', ()=>{toolButton(4)});
gid('moveTool').addEventListener('click', ()=>{toolButton(5)});
gid('structureTool').addEventListener('click', ()=>{toolButton(6)});
gid('insertTool').addEventListener('click', ()=>{toolButton(7)});
gid('startPosTool').addEventListener('click', ()=>{toolButton(8)});
function toolButton(x) {
    tool = x;
    const tools = ['pen','line','rect','fill','slope','move','structure','insert','startPos'];
    for (let i of tools) {gid(`${i}Tool`).classList.remove('cyanButton')};
    gid(`${tools[tool]}Tool`).classList.add('cyanButton');
};
gid('widthInput').value = gridSize[0];
gid('heightInput').value = gridSize[1];
gid('widthInput').addEventListener('change', ()=>{
    gridSize[0] = parseInt(gid('widthInput').value);
    tileGrid = tileGrid.map(row => {
        let newRow = row.slice(0, gridSize[0]);
        while (newRow.length < gridSize[0]) newRow.push(0);
        return newRow;
    });
    spriteGrid = spriteGrid.map(row => {
        let newRow = row.slice(0, gridSize[0]);
        while (newRow.length < gridSize[0]) newRow.push(-1);
        return newRow;
    });
    draw();
});
gid('heightInput').addEventListener('change', ()=>{
    camera.y += (gridSize[1] - gid('heightInput').value)*cellSize*camera.z;
    startPos[1] += gid('heightInput').value-gridSize[1];
    for (let i = 0; i < options[14].length; i++) {
        let temp = JSON.parse(options[14][i][0]);
        temp[1] += heightInput.value - gridSize[1];
        options[14][i][0] = JSON.stringify(temp);
    };
    gridSize[1] = parseInt(heightInput.value);
    let newTileGrid = tileGrid.slice(-gridSize[1]);
    let newSpriteGrid = spriteGrid.slice(-gridSize[1]);
    while (newTileGrid.length < gridSize[1]) {
        newTileGrid.unshift(Array(parseInt(gridSize[0])).fill(0));
        newSpriteGrid.unshift(Array(parseInt(gridSize[0])).fill(-1));
    }
    tileGrid = newTileGrid;
    spriteGrid = newSpriteGrid;
    draw();
});
gid('clearButton').addEventListener('click', ()=>{
    if (window.confirm('Are you sure you want to clear all tiles and sprites?')) {
        gridSize = [128,32];
        startPos = [0,gridSize[1]-1];
        [widthInput.value, heightInput.value] = gridSize;
        widthText.textContent = `Width: ${widthInput.value}`;
        heightText.textContent = `Height: ${heightInput.value}`;
        tileGrid = Array.from({length: gridSize[1]},()=>Array(gridSize[0]).fill(0));
        spriteGrid = Array.from({length: gridSize[1]},()=>Array(gridSize[0]).fill(-1));
        options = JSON.parse(JSON.stringify(optionsDefault));
        bgColor = 146; groundColor = 130; objColor = 176;
        fileHandle = undefined;
        saveHistory(); updateJson(14,[]);
    };
});
gid('settingsButton').addEventListener('click', ()=>{gid('levelSettings').style.display = 'block'});
for (let i = 0; i < 6; i++) {
    gid(`setSpeed${i}`).addEventListener('mousedown', (e)=>{
        e.preventDefault(); updateJson(8, parseInt(e.srcElement.id[8]));
    });
};
for (let i = 0; i < 8; i++) {
    gid(`setGamemode${i}`).addEventListener('mousedown', (e)=>{
        e.preventDefault(); updateJson(7, parseInt(e.srcElement.id[11]));
    });
};
gid('setPlatformer').addEventListener('change', (e)=>{updateJson(4, e.srcElement.checked)});
gid('setBg').addEventListener('mousedown', (e)=>{
    if (e.offsetX==280 || e.offsetY==70) return;
    if (Math.floor(e.offsetX/280*13)==0) {
        result = [15,0,16,32][Math.floor(e.offsetY/70*4)];
    } else {
        result = Math.floor(e.offsetY/70*3)*16+Math.floor(e.offsetX/280*13);
    };
    options[5] = result; setColor(true); draw();
});
gid('setG').addEventListener('mousedown', (e)=>{
    if (e.offsetX==280 || e.offsetY==70) return;
    if (Math.floor(e.offsetX/280*13)==0) {
        result = [15,0,16,32][Math.floor(e.offsetY/70*4)];
    } else {
        result = Math.floor(e.offsetY/70*3)*16+Math.floor(e.offsetX/280*13);
    };
    options[6] = result; setColor(true); draw();
});
for (let i = 0; i < 4; i++) {
    gid(`setBlock${'ABCD'[i]}`).addEventListener('mousedown', (e)=>{updateJson(0, e.srcElement.id[8])});
};
for (let i = 0; i < 3; i++) {
    gid(`setSpike${'ABC'[i]}`).addEventListener('mousedown', (e)=>{updateJson(1, e.srcElement.id[8])});

    gid(`setSprite${'ABC'[i]}`).addEventListener('mousedown', (e)=>{
        const spriteSets = ['DECO1','DECOCLOUD','EXTRASPRITES1'];
        updateJson(3,spriteSets['ABC'.indexOf(e.srcElement.id[9])]);
    });
};
gid('setSlopes').addEventListener('change', (e)=>{updateJson(2, e.srcElement.checked)});
for (let i = 6; i <= 7; i++) {
    gid(`setMax${i}`).addEventListener('mousedown', (e)=>{
        e.preventDefault();
        updateJson(9, parseInt(e.srcElement.id[6]));
    });
};
gid('setStars').addEventListener('input', (e)=>{updateJson(10, parseInt(e.srcElement.value))});
gid('setDifficulty').addEventListener('change', (e)=>{updateJson(11, e.srcElement.value)});
gid('setUpperText').addEventListener('input', (e)=>{updateJson(12, e.srcElement.value)});
gid('setLowerText').addEventListener('input', (e)=>{updateJson(13, e.srcElement.value)});
gid('setSpawnHi').addEventListener('change', (e)=>{updateJson(15, parseInt(0+e.srcElement.value,16))});
gid('setSpawnLo').addEventListener('change', (e)=>{updateJson(16, parseInt(0+e.srcElement.value,16))});
gid('setScrollHi').addEventListener('change', (e)=>{updateJson(17, parseInt(0+e.srcElement.value,16))});
gid('setScrollLo').addEventListener('change', (e)=>{updateJson(18, parseInt(0+e.srcElement.value,16))});
updateJson(0,options[0]);
gid('audioLoad').addEventListener('change', (e)=>{
    if (levelSong.src) URL.revokeObjectURL(levelSong.src);
    levelSong.src = URL.createObjectURL(e.srcElement.files[0]);
    gid('audioLoadButton').textContent = e.srcElement.files[0].name.split('.').slice(0, -1).join('.');
});
gid('saveMetadata').addEventListener('click', saveMetadata);
gid('loadMetadata').addEventListener('click', ()=>{navigator.clipboard.readText().then((pastedText)=>{loadMetadata(pastedText)})});
gid('editorSettingsButton').addEventListener('click', ()=>{gid('editorSettings').style.display = 'block'});
gid('gmdButton').addEventListener('click', ()=>{gid('gmdSettings').style.display = 'block'});
gid('gmdLoad').addEventListener('change', (e)=>{loadGMD(e.srcElement.files[0])});
for (let i = 0; i < prefNames.length; i++) {
    gid(`${prefNames[i]}Enable`).addEventListener('click', ()=>{prefsButton(i)})
};
function prefsButton(x) {
    prefs[x] = gid(`${prefNames[x]}Enable`).checked?1:0;
    localStorage.setItem('famidash_editor_prefs', JSON.stringify(prefs));
};
window.addEventListener('resize', ()=>{
    canvas.width = gmdCanvas.width = window.innerWidth;
    canvas.height = gmdCanvas.height = window.innerHeight-240;
    ctx.imageSmoothingEnabled = false;
    draw();
});
document.addEventListener('contextmenu', (e)=>{e.preventDefault()});
canvas.addEventListener('wheel', (e)=>{
    e.preventDefault();
    if (e.ctrlKey) {
        const prevZoom = camera.z;
        camera.z *= 2**(-Math.min(Math.max(e.deltaY,-50),50)/30);
        camera.z = Math.max(0.2, Math.min(camera.z, 8));
        camera.x += (mousepos[0] - camera.x) * (1 - (camera.z/prevZoom));
        camera.y += (mousepos[1] - camera.y) * (1 - (camera.z/prevZoom));
    } else {
        if (playtesting) {
            playtestScroll[0] -= e.shiftKey?e.deltaY:e.deltaX;
            playtestScroll[1] -= e.shiftKey?e.deltaX:e.deltaY;
        } else {
            camera.x -= e.shiftKey?e.deltaY:e.deltaX;
            camera.y -= e.shiftKey?e.deltaX:e.deltaY;
        };
    };
    draw();
}, { passive: false });
canvas.addEventListener('mousedown', (e)=>{
    e.preventDefault();
    if (gid('levelSettings').style.display == 'block') return;
    if (playtesting) return;
    [drag[0],drag[1]] = mousepos;
    if (e.button == 0) {
        mouseState = 1;
        if ((tool==0 || selectionGrid) && tool!=5) {placeBlock()} else {
            if (tool==5) {
                let pos = dispToGrid(drag[0],drag[1]);
                if (selectionGrid) {
                    for (let y = selectedArea[1]; y <= selectedArea[3]; y++) {
                        for (let x = selectedArea[0]; x <= selectedArea[2]; x++) {
                            tileGrid[y][x] = 0;
                            spriteGrid[y][x] = -1;
                        };
                    };
                } else {
                    let movingSprite = spriteGrid[pos[1]][pos[0]]!=-1;
                    selectedTile = (movingSprite?spriteGrid:tileGrid)[pos[1]][pos[0]]+256*movingSprite;
                    if (e.shiftKey) {shiftingSprite = pos} else {
                        (movingSprite?spriteGrid:tileGrid)[pos[1]][pos[0]] = movingSprite?-1:0;
                    };
                };
            } else if (tool==6) structure();
            else if (tool==8) {
                let [x,y] = dispToGrid(drag[0],drag[1]);
                if (x>=0 && x<gridSize[0] && y>=0 && y<gridSize[1]) {
                    startPos = [x,Math.max(y,gridSize[1]-16)];
                };
            }
        };
        draw();
    };
    if (e.button == 2) {
        mouseState = 2;
        selectionGrid = selectedArea = false;
    };
    if (e.button == 1) {
        mouseState = 3;
    };
}, {passive: false});
document.addEventListener('mouseup', ()=>{
    if (mouseState==1) {
        if (tool>0 && tool<5 && !selectionGrid) {drawShape(); draw()};
        if (tool==5) {
            if (selectionGrid) {
                placeBlock();
                let pos = dispToGrid(mousepos[0],mousepos[1]);
                selectedArea = [pos[0],pos[1],pos[0]+selectionGrid[0][0].length-1,pos[1]+selectionGrid[0].length-1];
                draw();
            } else {
                if (shiftingSprite && spriteGrid[shiftingSprite[1]][shiftingSprite[0]]!=-1) {
                    result = [JSON.stringify(shiftingSprite),
                        [Math.max(-16,Math.min(Math.floor((drag[2]-drag[0])/camera.z/cellSize*16),16)),
                        Math.max(-16,Math.min(Math.floor((drag[3]-drag[1])/camera.z/cellSize*16),16))]
                    ];
                    idx = options[14].findIndex(i=>i[0]==JSON.stringify(shiftingSprite));
                    if (idx>-1) {
                        options[14][idx] = result
                    } else {
                        options[14].push(result);
                    };
                    updateJson(14,options[14]);
                } else {
                    placeBlock();
                };
                draw();
                shiftingSprite = false;
            };
        } else if (tool==7) {
            const adjustShifts = (dir,position,remove=false) => {
                if (remove) {
                    for (let i = options[14].length-1; i >= 0; i--) {
                        let temp = JSON.parse(options[14][i][0]);
                        if (temp[dir]==position) {
                            options[14].splice(i,1);
                        } else if (temp[dir]>position) {
                            temp[dir]--;
                            options[14][i][0] = JSON.stringify(temp);
                        };
                    };
                } else {
                    for (let i = 0; i < options[14].length; i++) {
                        let temp = JSON.parse(options[14][i][0]);
                        if (temp[dir]>=position) {
                            temp[dir]++;
                            options[14][i][0] = JSON.stringify(temp);
                        };
                    };
                };
            };
            if (gid('insertType').value==0) {
                if (gridSize[1]==57) return;
                gridSize[1]++;
                let position = dispToGrid(0,mousepos[1]+camera.z*cellSize*.5)[1];
                adjustShifts(1,position);
                tileGrid.splice(position, 0, new Array(gridSize[0]).fill(0));
                spriteGrid.splice(position, 0, new Array(gridSize[0]).fill(-1));
            } else if (gid('insertType').value==1) {
                gridSize[0]++;
                let position = dispToGrid(mousepos[0]+camera.z*cellSize*.5,0)[0];
                adjustShifts(0,position);
                tileGrid = tileGrid.map(row => row.toSpliced(position, 0, 0));
                spriteGrid = spriteGrid.map(row => row.toSpliced(position, 0, -1));
            } else if (gid('insertType').value==2) {
                gridSize[1]--;
                let position = dispToGrid(...mousepos)[1];
                adjustShifts(1,position,true);
                tileGrid.splice(position, 1);
                spriteGrid.splice(position, 1);
            } else if (gid('insertType').value==3) {
                gridSize[0]--;
                let position = dispToGrid(...mousepos)[0];
                adjustShifts(0,position,true);
                tileGrid = tileGrid.map(row => row.toSpliced(position, 1));
                spriteGrid = spriteGrid.map(row => row.toSpliced(position, 1));
            };
            [widthInput.value, heightInput.value] = gridSize;
            draw();
        };
    } else if (mouseState==2) {
        let coords = dispToGrid(drag[0],drag[1]);
        let newCoords = dispToGrid(drag[2],drag[3]);
        if (coords[0] == newCoords[0] && coords[1] == newCoords[1]) {
            let bgTile = tileGrid[coords[1]][coords[0]];
            let spriteTile = spriteGrid[coords[1]][coords[0]];
            if (bgTile == 0 && spriteTile != -1) {
                selectTile(spriteTile+256);
            } else if (bgTile != 0 && spriteTile == -1) {
                selectTile(bgTile);
            } else if (bgTile == 0 && spriteTile == -1) {
                selectTile(-1);
            } else {
                let selectingSprite = spriteGrid[coords[1]][coords[0]]!=-1;
                let newTile = (selectingSprite?spriteGrid:tileGrid)[coords[1]][coords[0]] + selectingSprite*256;
                selectTile(newTile);
            }
        } else {
            selectedArea = [...coords,...newCoords];
            selectionGrid = [[],[]];
            let [x0,y0,x1,y1] = selectedArea;
            if (x0>x1) [x0,x1] = [x1,x0];
            if (y0>y1) [y0,y1] = [y1,y0];
            selectedArea = [x0,y0,x1,y1];
            for (let y = y0; y <= y1; y++) {
                selectionGrid[0].push([]);
                selectionGrid[1].push([]);
                for (let x = x0; x <= x1; x++) {
                    selectionGrid[0][y-y0].push(tileGrid[y][x]);
                    selectionGrid[1][y-y0].push(spriteGrid[y][x]);
                };
            };
        };
    };
    if (mouseState != 0) {
        mouseState = 0;
        saveHistory();
    };
});
canvas.addEventListener('touchstart', (e)=>{
    if (e.touches.length === 2) {
        prevZoomDistance = pinchDist(e.touches[0], e.touches[1]);
        initZoom = camera.z;
    } else {
        if (playtesting) {
            document.dispatchEvent(new KeyboardEvent('keydown', {keyCode: 38}));
        };
        mousepos = [e.touches[0].clientX,e.touches[0].clientY];
        [drag[2],drag[3]] = mousepos;
        canvas.dispatchEvent(new MouseEvent('mousedown', {
            clientX: e.touches[0].clientX,
            clientY: e.touches[0].clientY,
            button: swiping?0:1
        }));
    };
});
canvas.addEventListener('touchend', ()=>{
    if (playtesting) {
        document.dispatchEvent(new KeyboardEvent('keyup', {keyCode: 38}));
    };
    canvas.dispatchEvent(new MouseEvent('mouseup'));
});
document.addEventListener('keydown', (e)=>{
    if (e.key == 'z' && (e.ctrlKey||e.metaKey) && !e.shiftKey) {e.preventDefault(); undo()};
    if (e.key == 'z' && (e.ctrlKey||e.metaKey) && e.shiftKey) {e.preventDefault(); redo()};
    if (e.key == 'y' && (e.ctrlKey||e.metaKey)) {e.preventDefault(); redo()};
    if (e.key == 's' && (e.ctrlKey||e.metaKey)) {e.preventDefault(); gid('save').click()};
    if (e.key == 'c' && (e.ctrlKey||e.metaKey) && selectionGrid) {
        e.preventDefault();
        navigator.clipboard.writeText(JSON.stringify(selectionGrid));
    };
    if (e.key == 'v' && (e.ctrlKey||e.metaKey) && gid('levelSettings').style.display != 'block') {
        e.preventDefault();
        navigator.clipboard.readText().then((pastedText)=>{selectionGrid = JSON.parse(pastedText)});
    };
});
document.addEventListener('dragover', (e) => {
    e.preventDefault();
});
document.addEventListener('drop', async (e) => {
    e.preventDefault();
    let droppedFile = e.dataTransfer.files[0];
    if (droppedFile.name.endsWith('.tmx') || droppedFile.name.endsWith('.xml')) load(droppedFile);
    if (droppedFile.name.endsWith('.json5') || droppedFile.name.endsWith('.txt')) {
        let input = await droppedFile.text();
        gid('metadataSelect').innerHTML = '<option></option>';
        for (let song of input.replaceAll(' ','').split('level:"').map(x=>x.split('"')[0]).slice(1)) {
            gid('metadataSelect').innerHTML += `<option>${song}</option>`
        };
        gid('metadataPopup').style.display = 'block';
        gid('metadataSelect').input = input;
    };
    if (droppedFile.name.endsWith('.fdlvl')) loadFDLVL(droppedFile);
    if (droppedFile.name.endsWith('.gmd')) loadGMD(droppedFile);
    draw();
});
gid('metadataSelect').addEventListener('change', (e)=>{
    if (gid('metadataSelect').value) {
        gid('metadataPopup').style.display = 'none';
        loadMetadata(`level: "${gid('metadataSelect').value}${gid('metadataSelect').input.split('"'+gid('metadataSelect').value)[1].split('level:')[0]}`);
    };
});

window.addEventListener('load', () => {
    createTileButtons(); draw(); saveHistory();
});

function createTileButtons() {
    function addButtons(tiles,tab,icon) {
        const invalidSprites = [
            [332,333,334,335,336,337,345,346,347,348,349,350,358,359,360,361,366,377], //deco 1
            [298,299,300,301,302,303,304,305,306,307,308,309,311,312,313,314,315,316,317,318,319,330], //extra sprites
            [279,331,344,356,362,363,364,382] //parallax
        ];
        let container = document.createElement('div');
        container.classList.add('tileContainer');
        container.id = `tc${tab}`;
        for (let i of tiles) {
            let btn = document.createElement('canvas');
            btn.classList.add('tileButton');
            if (i==selectedTile) btn.classList.add('selectedTileButton');
            if (invalidSprites[options[3]=='EXTRASPRITES1'?1:0].includes(i)) btn.classList.add('invalidTileButton');
            if (invalidSprites[2].includes(i) && !options[2]) btn.classList.add('invalidTileButton');
            btn.width = 16;
            btn.height = 16;
            btn.id = `btn${i}`;
            btn.idx = i;
            let btnctx = btn.getContext('2d');
            btnctx.imageSmoothingEnabled = false;
            let [x,y] = [i%16,Math.floor(i/16)%16];
            btnctx.drawImage((i<256?tileImg:spriteImg),-x*16,-y*16,256,256);
            //btnctx.font = 'bold 10px Arial';
            //btnctx.fillStyle = '#FFF';
            //btnctx.fillRect(0,16,16,8)
            //btnctx.fillStyle = '#000';
            //btnctx.fillText(i,1,24);
            btn.addEventListener('click', (e)=>{selectTile(e.srcElement.idx)});
            container.appendChild(btn);
        }
        let spacer = document.createElement('div');
        spacer.classList.add('paletteSpacer');
        container.appendChild(spacer);
        if (tab==openTab) container.style.display = 'block';
        gid('buildContainer').appendChild(container);
        let newTab = document.createElement('canvas');
        newTab.classList.add('tileTab');
        if (tab==openTab) newTab.classList.add('selectedTab');
        newTab.id = `tab${tab}`;
        newTab.idx = tab;
        newTab.width = 16;
        newTab.height = 16;
        let newTabctx = newTab.getContext('2d');
        newTabctx.imageSmoothingEnabled = false;
        let [x,y] = [icon%16,Math.floor(icon/16)%16];
        newTabctx.drawImage((icon<256?tileImg:spriteImg),-x*16,-y*16,256,256);
        newTab.addEventListener('click', (e)=>{setTab(e.srcElement.idx)});
        gcl('tabContainer').appendChild(newTab);
    }
    
    tileImg.onload = () => {
        setColor(true);
        gcl('tabContainer').replaceChildren();
        document.querySelectorAll('.tileContainer').forEach(el => el.remove());
        addButtons([
            32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,164,165,166,167,16, 126,136,137,2,6,1,5,
            64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,
            96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115, 140,141,247,248
        ],0,32); // blocks
        addButtons([3,25,21,55,199,200,22,201,202,56,57,58,60,61,62,63,84,85,86,87,88,89,90,91],1,25); // slabs
        addButtons([17,26,27,28,18,29,30,31,244,245,246,249,250,251,193,194,195,196,240,241,242,243,24,23,94,95,92,93,130,131,59,12,13,133,134,135,138,139],2,17); // spikes
        addButtons([125,127,4,8,9,10,11,116,117,118,119,120,121,122,123,124],3,125); // saws
        if (options[2]) addButtons([144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,215,216],4,144); // slopes
        addButtons([7,19,20,14,15,132,197,198,203,204,205,206,207,208,209,210,52,53,54,232,233,234,142,235,236,237,238,239,128,129,212,213,214],5,197); // deco
        addButtons([176,177,178,179,180,181,182,183,184,185,186,187,188,189,211,168,169,170,171,172,173,174,175,190,191,192,227,223,254,255],6,211); // miniblocks
        addButtons([143,217,218,219,220,221,222,224,225,226,228,229,230,231,252,253],7,252); // customcollision
        addButtons([
            267,261,262,287,295,296,297,324,325,326,332,333,336,337,340,341,345,346,347,348,349,350,378,379,380,381,377,
            266,268,269,270,293,294,338,339,342,343,357,509,510, 263,282,283,366,284,285,286
        ],8,267); // orbs, etc
        addButtons([
            256,257,258,259,260,279,292,331,344,362,363,364,356,382,264,265,272,273,274,275,280,281,351,352,353,354,355,334,335,358,359,360,361,
            276,277,278,288,289,365,290,291
        ],9,256); // portals
        addButtons([298,299,300,301,302,303,304,305,306,307,308,309,310,311,312,313,314,315,316,317,318,319,329,330],10,299) // pulse
        addButtons([399,384,400,416,385,386,387,388,389,390,391,392,393,394,395,396,401,402,403,404,405,406,407,408,409,410,411,412,417,418,419,420,421,422,423,424,425,426,427,428,415],11,399); // bg triggers
        addButtons([447,432,433,434,435,436,437,438,439,440,441,442,443,444,445,446,431],12,447); // obj triggers
        addButtons([463,448,464,480,449,450,451,452,453,454,455,456,457,458,459,460,465,466,467,468,469,470,471,472,473,474,475,476,481,482,483,484,485,486,487,488,489,490,491,492,430],13,463); // ground triggers
        addButtons([271,367,383,398,414,477,478,479,493,494,495,496,497,498,499,500,501,502,503,504,505,506,507,508,327,328,368,369,370,371,372,373,374,375,376],14,271); // misc triggers
        //addButtons([320,321,322,323,397,413,429,461,462,511],15,511); // invalid
    };
    tileImg.src = `tilesets/Blocks${options[0].toLowerCase()}Spikes${options[1].toLowerCase()}SawsaSlopes${options[2]?'a':'none'}.png`;
    gid('slopeTool').style.display = options[2]?'inline-block':'none';
};
function setTab(tab) {
    gid(`tab${openTab}`).classList.remove('selectedTab');
    gid(`tc${openTab}`).style.display = 'none';
    openTab = tab;
    gid(`tab${openTab}`).classList.add('selectedTab');
    gid(`tc${openTab}`).style.display = 'block';
};
function selectTile(tile) {
    if (selectedTile==-1) { gid('btn-1').style.transform = 'scale(1)' }
    else {gid(`btn${selectedTile}`).classList.remove('selectedTileButton')};
    selectedTile = tile;
    selectionGrid = selectedArea = false;
    if (selectedTile==-1) {gid('btn-1').style.transform = 'scale(1.1)'}
    else {gid(`btn${selectedTile}`).classList.add('selectedTileButton')};
};

function drawCell(set, cx, cy, dx, dy, context=ctx) {
    if (layerShown[set] || (playtesting && !gmd)) {
        context.drawImage(
            set?spriteImg:tilesetCanvas,
            cx, cy, 16, 16, dx, dy,
            cellSize*camera.z, cellSize*camera.z
        );
    };
};
function draw() {
    if (imgPreload.length == 0) preloadImages();
    if (!prefs[3]) {bgColor = 146; groundColor = 130; objColor = 176};
    if (playtesting) {
        [bgColor, groundColor, objColor] = [playtestState.bgColor, playtestState.groundColor, playtestState.objColor]
    };
    try {setColor()} catch {};
    if (camera.x*cellSize*camera.z>=0) {bgColor = options[5]+128; groundColor = options[6]+128; objColor = 176};
    widthText.textContent = `Width: ${widthInput.value}`;
    heightText.textContent = `Height: ${heightInput.value}`;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    let parallaxOffset = [
        -mod(-camera.x/2.75-canvas.width/2,(camera.z*cellSize*9)),
        -mod(-camera.y,(camera.z*cellSize*4.5))
    ];
    if (playtesting) {
        parallaxOffset = [
            -mod(
                -camera.x-((
                    playtestState.parallaxScroll-
                    (!nes.cpu.mem[0x05BB]&&playtestState.x>0?1:0)
                    +startPos[0]*16
                )/144*9*cellSize)*camera.z,
                camera.z*cellSize*9
            ),
            -mod(
                -camera.y+(playtestState.y-2270*gridSize[1]-580)*camera.z*4.5/256,
                camera.z*cellSize*4.5
            )
        ];
    };
    for (let x = parallaxOffset[0]; x <= canvas.width; x+=camera.z*cellSize*9) {
        for (let y = parallaxOffset[1]; y <= canvas.height; y+= camera.z*cellSize*4.5) {
            ctx.drawImage(parallaxCanvas, x, y, Math.ceil(camera.z*cellSize*9), Math.ceil(camera.z*cellSize*4.5));
        };
    };
    if (gmd) {
        let scaledZoom = camera.z*cellSize/30;
        renderer.camera.x = (-camera.x+canvas.width/2)/scaledZoom-parseFloat(gid('gmdOffsetX').value)*30;
        renderer.camera.y = (camera.y-canvas.height/2)/scaledZoom+(gridSize[1]-parseFloat(gid('gmdOffsetY').value))*30;
        renderer.camera.zoom = scaledZoom;
        renderer.render(gmd)
        ctx.drawImage(gmdCanvas, 0, 0, canvas.width, canvas.height);
    };
    for (let x = Math.max(-mod(-camera.x,(camera.z*4*cellSize)),camera.x); x<=Math.min(canvas.width,camera.x+cellSize*(gridSize[0]-.5)*camera.z); x+=camera.z*4*cellSize) {
        ctx.drawImage(groundCanvas, x, camera.y+cellSize*gridSize[1]*camera.z, camera.z*4*cellSize, camera.z*8*cellSize);
    };
    if (prefs[1] && !playtesting) {
        ctx.strokeStyle = '#eee';
        ctx.lineWidth = 2;
        ctx.strokeRect(camera.x,camera.y,cellSize*gridSize[0]*camera.z,cellSize*gridSize[1]*camera.z);
        ctx.strokeStyle = '#eee8'
        ctx.lineWidth = 1;
        for (let i = 1; i < gridSize[0]; i++) {
            ctx.beginPath();
            ctx.moveTo(camera.x+i*cellSize*camera.z,camera.y);
            ctx.lineTo(camera.x+i*cellSize*camera.z,camera.y+gridSize[1]*cellSize*camera.z);
            ctx.stroke();
            if (camera.x+i*cellSize*camera.z>canvas.width) break;
        };
        for (let i = 1; i < gridSize[1]; i++) {
            ctx.beginPath();
            ctx.moveTo(camera.x,camera.y+i*cellSize*camera.z);
            ctx.lineTo(camera.x+gridSize[0]*cellSize*camera.z,camera.y+i*cellSize*camera.z);
            ctx.stroke();
            if (camera.y+i*cellSize*camera.z>canvas.height) break;
        };
    };
    for (let x = 0; x < gridSize[0]; x++) {
        if (camera.x+x*cellSize*camera.z<-cellSize*camera.z) continue;
        if (camera.x+x*cellSize*camera.z>canvas.width) break;
        for (let y = 0; y < gridSize[1]; y++) {
            if (camera.y+y*cellSize*camera.z<-cellSize*camera.z) continue;
            if (camera.y+y*cellSize*camera.z>canvas.height) break;
            if (tileGrid[y][x]!=0) {
                drawCell(
                    0,16*(tileGrid[y][x]%16),16*Math.floor(tileGrid[y][x]/16),
                    x*cellSize*camera.z + camera.x, y*cellSize*camera.z + camera.y,
                );
            };
            if (spriteGrid[y][x]!=-1) {
                if (!playtesting) {
                    if (bgTriggers.includes(spriteGrid[y][x])) {
                        bgColor = spriteGrid[y][x]
                    }
                    if (bgTriggers.includes(spriteGrid[y][x]-64)) {
                        groundColor = spriteGrid[y][x]-64
                    }
                    if (spriteGrid[y][x]>=176 && spriteGrid[y][x]<192) {
                        objColor = spriteGrid[y][x]
                    }
                }
                let shift = false;
                try {shift = options[14].find(i=>i[0]==JSON.stringify([x,y]))} catch {};
                if (shift) {shift = structuredClone(shift[1])} else {shift = [0,0]};
                if ((prefs[4] || playtesting) && spriteFrames[spriteGrid[y][x]]) {
                    previewSpriteImg.src = `sprites/${spriteGrid[y][x]}_0.png`;
                    const previewOffsets = {
                        16: [0,-8], 18: [0,-8], 103:[0,-8], 104:[0,-8],
                        24: [-8,0], 95: [-8,0], 96: [-8,0], 97: [-8,0],
                        42: [0,-16],43: [0,-8], 45: [0,-8], 62: [-8,0],
                        46: [0,-4], 47: [0,4],  48: [0,-4], 49: [0,4],
                    };
                    if (previewOffsets[spriteGrid[y][x]]) {
                        shift[0] += previewOffsets[spriteGrid[y][x]][0];
                        shift[1] += previewOffsets[spriteGrid[y][x]][1];
                    };
                    if (layerShown[1]) {
                        ctx.drawImage(
                            previewSpriteImg,
                            (x+shift[0]/16)*cellSize*camera.z + camera.x, (y+shift[1]/16)*cellSize*camera.z + camera.y,
                            cellSize*camera.z*previewSpriteImg.naturalWidth/16, cellSize*camera.z*previewSpriteImg.naturalHeight/16
                        );
                    };
                    if (previewSpriteImg.naturalWidth == 0) {
                        console.log('Image unloaded');
                        imgPreload = [];
                    };
                } else {
                    drawCell(
                        1, 16*(spriteGrid[y][x]%16), 16*Math.floor(spriteGrid[y][x]/16),
                        (x+shift[0]/16)*cellSize*camera.z + camera.x, (y+shift[1]/16)*cellSize*camera.z + camera.y,
                    );
                };
            };
        };
    };
    if (prefs[2]) {
        ctx.drawImage(attemptCanvas, camera.x+3*cellSize*camera.z, camera.y+(gridSize[1]-4.5)*cellSize*camera.z, 7.4375*cellSize*camera.z, .5*cellSize*camera.z);
    };
    ctx.globalAlpha = 0.5;
    if (!isMobile) {
        if (tool==7) {
            ctx.fillStyle = (gid('insertType').value==0 && gridSize[1]==57)?'#F40':'#04F';
            if (dispToGrid(...mousepos)[0]>=gridSize[0] || dispToGrid(...mousepos)[0]<0
            || dispToGrid(...mousepos)[1]>=gridSize[1] || dispToGrid(...mousepos)[1]<0) {} //draw nothing if mouse is outside of grid
            else {
                const drawInsert = (dir,offset=false) => {
                    if (dir==1) {
                        ctx.fillRect(
                            Math.max(0,camera.x),
                            camera.y+(dispToGrid(0,mousepos[1]+camera.z*cellSize*.5*offset)[1]-.5*offset)*cellSize*camera.z,
                            Math.min((gridSize[0])*cellSize*camera.z+Math.min(0,camera.x),canvas.width),
                            cellSize*camera.z,
                        );
                    } else {
                        ctx.fillRect(
                            camera.x+(dispToGrid(mousepos[0]+camera.z*cellSize*.5*offset,0)[0]-.5*offset)*cellSize*camera.z,
                            Math.max(0,camera.y),
                            cellSize*camera.z,
                            Math.min((gridSize[1])*cellSize*camera.z+Math.min(0,camera.y),canvas.height),
                        );
                    };
                };
                if (gid('insertType').value==0) {drawInsert(1,true)}
                else if (gid('insertType').value==1) {drawInsert(0,true)}
                else if (gid('insertType').value==2) {drawInsert(1)}
                else if (gid('insertType').value==3) {drawInsert(0)};
            };
        } else if (!selectionGrid && !(tool==5 && mouseState!=1) && (tool<4 || tool==5)) {
            if (shiftingSprite) {
                drawCell(
                    1, 16*(selectedTile%16), 16*(Math.floor(selectedTile/16)%16),
                    shiftingSprite[0]*camera.z*cellSize+camera.x+Math.round((drag[2]-drag[0])/(camera.z*cellSize)*16)*(camera.z*cellSize)/16,
                    shiftingSprite[1]*camera.z*cellSize+camera.y+Math.round((drag[3]-drag[1])/(camera.z*cellSize)*16)*(camera.z*cellSize)/16,
                );
            } else {
                drawCell(
                    (selectedTile>255)?1:0, 16*(selectedTile%16), 16*(Math.floor(selectedTile/16)%16),
                    Math.floor((mousepos[0]-camera.x)/camera.z/cellSize)*cellSize*camera.z+camera.x,
                    Math.floor((mousepos[1]-camera.y)/camera.z/cellSize)*cellSize*camera.z+camera.y,
                );
            };
        } else if (tool==4 && mouseState==0) {
            drawCell(
                0, 0, 144,
                Math.floor((mousepos[0]-camera.x)/camera.z/cellSize)*cellSize*camera.z+camera.x,
                Math.floor((mousepos[1]-camera.y)/camera.z/cellSize)*cellSize*camera.z+camera.y,
            );
        } else if (tool==8) {
            ctx.drawImage(
                startPosImg, 0, 0, 16, 16,
                Math.floor((mousepos[0]-camera.x)/camera.z/cellSize)*cellSize*camera.z+camera.x,
                Math.floor((mousepos[1]-camera.y)/camera.z/cellSize)*cellSize*camera.z+camera.y,
                cellSize*camera.z, cellSize*camera.z
            );
        } else if (tool==6) { // do nothing
        } else if (selectionGrid && (tool==0 || (tool==5 && mouseState==1))) {
            for (let i = 0; i < 2; i++) {
                for (let y = 0; y < selectionGrid[i].length; y++) {
                    for (let x = 0; x < selectionGrid[i][y].length; x++) {
                        if (selectionGrid[i][y][x]) {
                            drawCell(
                                i, 16*(selectionGrid[i][y][x]%16), 16*(Math.floor(selectionGrid[i][y][x]/16)),
                                (Math.floor((mousepos[0]-camera.x)/camera.z/cellSize)+x)*cellSize*camera.z+camera.x,
                                (Math.floor((mousepos[1]-camera.y)/camera.z/cellSize)+y)*cellSize*camera.z+camera.y,
                            );
                        };
                    };
                };
            };
        };
    };
    if (tool==8) {
        ctx.drawImage(
            startPosImg,
            startPos[0]*cellSize*camera.z + camera.x,
            (startPos[1])*cellSize*camera.z + camera.y,
            cellSize*camera.z, cellSize*camera.z
        )
    };
    if (selectionGrid && !playtesting) {
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#04F';
        ctx.fillRect(
            camera.x+selectedArea[0]*cellSize*camera.z,
            camera.y+selectedArea[1]*cellSize*camera.z,
            (selectedArea[2]-selectedArea[0]+1)*cellSize*camera.z,
            (selectedArea[3]-selectedArea[1]+1)*cellSize*camera.z,
        );
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#48F';
        ctx.lineWidth = 5*camera.z;
        ctx.strokeRect(
            camera.x+selectedArea[0]*cellSize*camera.z,
            camera.y+selectedArea[1]*cellSize*camera.z,
            (selectedArea[2]-selectedArea[0]+1)*cellSize*camera.z,
            (selectedArea[3]-selectedArea[1]+1)*cellSize*camera.z,
        );
    };
    ctx.globalAlpha = 1;
    if ((mouseState==1) && (tool>0)&&(tool<5) && !selectionGrid) {
        drawShape(true)
    };
    ctx.fillStyle = '#FFF';
    let cornerText = `${dispToGrid(mousepos[0],0)[0]},${dispToGrid(0,mousepos[1])[1]}  `;
    if (!selectedArea) cornerText += `Selected ID: ${selectedTile}  `;
    try {
        const [x,y] = dispToGrid(mousepos[0],mousepos[1]);
        if (x<gridSize[0] && x>=0 && y<gridSize[1] && y>=0) {
            cornerText += `Tile ID: ${tileGrid[y][x]}  `
            cornerText += `Sprite ID: ${spriteGrid[y][x]}`
        };
    } catch {};
    ctx.fillText(cornerText,10,15);
    if (playtesting) {
        ctx.save();
        if (prefs[5]) {
            ctx.shadowColor = 'rgba(0, 0, 0, 1)';
            ctx.shadowBlur = 100;
        };
        ctx.drawImage(
            gameCanvas,
            8,8,240,224,
            camera.x+(playtestState.x+8)*cellSize*camera.z/16,
            camera.y+(playtestState.y+8-(43-gridSize[1])*16)*cellSize*camera.z/16,
            cellSize*camera.z*15,cellSize*camera.z*14,
        );
        ctx.restore();
    };
    if (prefs[7]) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#eee';
        ctx.beginPath();
        for (let i = 0; i < pathline.length; i++) {
            ctx.moveTo(camera.x+(pathline[i][0]*2.5+20)*camera.z,camera.y+(pathline[i][1]*2.5-cellSize*(42.5-gridSize[1]))*camera.z);
            ctx.lineTo(camera.x+(pathline[i+1]?.[0]*2.5+20)*camera.z,camera.y+(pathline[i+1]?.[1]*2.5-cellSize*(42.5-gridSize[1]))*camera.z);
            if (pathline[i][2]!==null && pathline[i+1]?.[2]!==null) {
                ctx.moveTo(camera.x+(pathline[i][0]*2.5+20)*camera.z,camera.y+(pathline[i][2]*2.5-cellSize*(42.5-gridSize[1]))*camera.z);
                ctx.lineTo(camera.x+(pathline[i+1]?.[0]*2.5+20)*camera.z,camera.y+(pathline[i+1]?.[2]*2.5-cellSize*(42.5-gridSize[1]))*camera.z);
            };
        };
        ctx.stroke();
    };
};
async function exportImage() {
    const prevCameraZ = camera.z;
    camera.z = 0.4;
    imageCanvas.width = gridSize[0]*16; imageCanvas.height = gridSize[1]*16+50;
    bgColor = options[5]+128; groundColor = options[6]+128; objColor = 176;
    setColor();
    imageCtx.clearRect(0,0,canvas.width,canvas.height);
    let parallaxOffset = [
        -mod(-0/2.75-imageCanvas.width/2,(16*9)),
        -mod(-0,(16*4.5))
    ];
    for (let x = parallaxOffset[0]; x <= imageCanvas.width; x+=16*9) {
        for (let y = parallaxOffset[1]; y <= imageCanvas.height; y+= 16*4.5) {
            imageCtx.drawImage(parallaxCanvas, x, y, Math.ceil(16*9), Math.ceil(16*4.5));
        };
    };
    for (let x = 0; x<=Math.min(imageCanvas.width,16*(gridSize[0]-.5)); x+=16*4) {
        imageCtx.drawImage(groundCanvas, x, 16*gridSize[1], 16*4, 16*8);
    };
    if (prefs[1]) {
        imageCtx.strokeStyle = '#eee';
        imageCtx.lineWidth = 2;
        imageCtx.strokeRect(0,0,16*gridSize[0],16*gridSize[1]);
        imageCtx.strokeStyle = '#eee8'
        imageCtx.lineWidth = 1;
        for (let i = 1; i < gridSize[0]; i++) {
            imageCtx.beginPath();
            imageCtx.moveTo(i*16,0);
            imageCtx.lineTo(i*16,gridSize[1]*16);
            imageCtx.stroke();
        };
        for (let i = 1; i < gridSize[1]; i++) {
            imageCtx.beginPath();
            imageCtx.moveTo(0,i*16);
            imageCtx.lineTo(0+gridSize[0]*16,i*16);
            imageCtx.stroke();
        };
    };
    for (let layer = 0; layer < 2; layer++) {
        for (let x = 0; x < gridSize[0]; x++) {
            for (let y = 0; y < gridSize[1]; y++) {
                if (layer==0 && tileGrid[y][x]!=0) {
                    drawCell(
                        0,16*(tileGrid[y][x]%16),16*Math.floor(tileGrid[y][x]/16),
                        x*16, y*16, imageCtx
                    );
                };
                if (layer==1 && spriteGrid[y][x]!=-1) {
                    let shift = false;
                    try {shift = options[14].find(i=>i[0]==JSON.stringify([x,y]))} catch {};
                    if (shift) {shift = structuredClone(shift[1])} else {shift = [0,0]};
                    if (prefs[4] && spriteFrames[spriteGrid[y][x]]>0) {
                        previewSpriteImg.src = `sprites/${spriteGrid[y][x]}_0.png`;
                        const previewOffsets = {
                            16: [0,-8], 18: [0,-8], 103:[0,-8], 104:[0,-8],
                            24: [-8,0], 95: [-8,0], 96: [-8,0], 97: [-8,0],
                            42: [0,-16],43: [0,-8], 45: [0,-8], 62: [-8,0],
                            46: [0,-4], 47: [0,4],  48: [0,-4], 49: [0,4],
                        };
                        if (previewOffsets[spriteGrid[y][x]]) {
                            shift[0] += previewOffsets[spriteGrid[y][x]][0];
                            shift[1] += previewOffsets[spriteGrid[y][x]][1];
                        };
                        if (layerShown[1]) {
                            imageCtx.drawImage(
                                previewSpriteImg,
                                (x+shift[0]/16)*16, (y+shift[1]/16)*16,
                                16*previewSpriteImg.naturalWidth/16, 16*previewSpriteImg.naturalHeight/16
                            );
                        };
                    } else {
                        drawCell(
                            1, 16*(spriteGrid[y][x]%16), 16*Math.floor(spriteGrid[y][x]/16),
                            (x+shift[0]/16)*16, (y+shift[1]/16)*16, imageCtx
                        );
                    };
                };
            };
        };
    };
    if (prefs[2]) {
        imageCtx.drawImage(attemptCanvas, 3*16, (gridSize[1]-4.5)*16, 7.4375*16, .5*16);
    };
    camera.z = prevCameraZ;
    imageCanvas.toBlob((blob) => {
        if (!blob) {
            alert('Export failed because the level is too big!')
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url
            a.download = 'level.png';
            a.click();
            URL.revokeObjectURL(url);
        };
    }, 'image/png');
};

function placeBlock(pos=false,tile=selectedTile%256) {
    if (selectionGrid) {
        for (let i = 0; i < 2; i++) {
            for (let y = 0; y < selectionGrid[i].length; y++) {
                for (let x = 0; x < selectionGrid[i][y].length; x++) {
                    let pos = dispToGrid(mousepos[0],mousepos[1]);
                    if (pos[0]+x < 0 || pos[1]+y < 0 || pos[0]+x >= gridSize[0] || pos[1]+y >= gridSize[1]) continue;
                    (i?spriteGrid:tileGrid)[pos[1]+y][pos[0]+x] = selectionGrid[i][y][x];
                };
            };
        };
    } else {
        if (!layerShown[(selectedTile>255)?1:0]) return;
        let [x,y] = dispToGrid(mousepos[0],mousepos[1]);
        if (pos) [x,y] = pos;
        if (x < 0 || y < 0 || x >= gridSize[0] || y >= gridSize[1]) return;
        if (selectedTile==-1) {
            if (spriteGrid[y][x]!=-1) {
                spriteGrid[y][x] = -1;
                idx = options[14].findIndex(i=>i[0]==`[${x},${y}]`);
                if (idx>-1) options[14].splice(idx,1);
            } else {
                tileGrid[y][x] = 0;
            }
        } else {
            ((selectedTile>255)?spriteGrid:tileGrid)[y][x] = tile;
        };
    }
};

function drawShape(preview=false) {
    function place(x,y) {
        if (preview) {
            drawCell(
                (selectedTile>255)?1:0, 16*(selectedTile%16), 16*(Math.floor(selectedTile/16)),
                x*cellSize*camera.z+camera.x, y*cellSize*camera.z+camera.y,
            );
        } else { placeBlock([x,y]) }
    };
    function bucketFill(x,y,target) {
        if (x<0 || x>=gridSize[0] || y<0 || y>=gridSize[1]) return;
        if (((selectedTile>255)?spriteGrid:tileGrid)[y][x]!=target || ((selectedTile>255)?spriteGrid:tileGrid)[y][x]==selectedTile) return;
        placeBlock([x,y]);
        bucketFill(x+1,y,target);
        bucketFill(x,y+1,target);
        bucketFill(x-1,y,target);
        bucketFill(x,y-1,target);
    };
    let [x0,y0] = dispToGrid(drag[0],drag[1]);
    let [x1,y1] = dispToGrid(drag[2],drag[3]);
    let [dx,dy] = [x1-x0,y1-y0];
    let [sx,sy] = [Math.sign(dx),Math.sign(dy)];
    if (tool==1) { //draw line
        [dx,dy] = [Math.abs(dx),Math.abs(dy)];
        let err;
        if (dx>dy) {
            err = dx/2;
            while (x0!=x1) {
                place(x0,y0);
                err -= dy;
                if (err<0) {
                    y0 += sy;
                    err += dx;
                }
                x0 += sx;
            }
        } else {
            err = dy/2;
            while (y0!=y1) {
                place(x0,y0);
                err -= dx;
                if (err<0) {
                    x0 += sx;
                    err += dy;
                }
                y0 += sy;
            }
        }
        place(x1,y1)
    };
    if (tool==2) { //draw rectangle
        if (x0>x1) [x0,x1] = [x1,x0];
        if (y0>y1) [y0,y1] = [y1,y0];
        for (let x = x0; x < x1; x++) {place(x,y0)}
        for (let y = y0; y < y1; y++) {place(x1,y)}
        for (let x = x1; x > x0; x--) {place(x,y1)}
        for (let y = y1; y > y0; y--) {place(x0,y)}
    };
    if (tool==3) { //fill
        bucketFill(x0,y0,((selectedTile>255)?spriteGrid:tileGrid)[y0][x0])
    };
    if (tool==4) { //slope
        let prevSelected = selectedTile;
        let dmax = Math.max(Math.abs(dx),Math.abs(dy));
        if (Math.abs(dy)/Math.abs(dx) < 0.75) { // 26deg
            let baseTile = 148+(dy>0)*2+(dx<0)*4;
            let slopeShift = dx<0;
            for (let i = 0; i <= dmax; i++) {
                selectedTile = baseTile + slopeShift;
                place(x0+i*(dx<0?-1:1),y0+Math.floor(i/2)*(dy<=0?-1:1));
                slopeShift = !slopeShift;
            };
        } else if (Math.abs(dx)/Math.abs(dy) < 0.75) { // 63deg
            let baseTile = 156+(dy>0)*2+(dx<0)*4;
            let slopeShift = dx>=0;
            for (let i = 0; i <= dmax; i++) {
                selectedTile = baseTile + slopeShift;
                place(x0+Math.floor(i/2)*(dx<0?-1:1),y0+i*(dy<0?-1:1));
                slopeShift = !slopeShift;
            };
        } else { //45deg
            selectedTile = 144+(dy>0)+(dx<0)*2;
            for (let i = 0; i <= dmax; i++) {
                place(x0+i*(dx<0?-1:1),y0+i*(dy<0?-1:1));
            };
        };
        selectedTile = prevSelected;
    };
};

function structure(x=false,y=false,target=false) {
    let structureIdx = parseInt(structureType.value);
    if (x===false) {
        [x,y] = dispToGrid(drag[0],drag[1]);
        target = tileGrid[y][x];
    };
    if (x<0 || x>=gridSize[0] || y<0 || y>=gridSize[1]) return;
    if (tileGrid[y][x]!=target || (tileGrid[y][x]>=structureIdx && tileGrid[y][x]<structureIdx+20)) return;
    let surroundings = [
        (y<=0)?0:tileGrid[y-1][x],
        (x<=0)?0:tileGrid[y][x-1],
        (x+1>=gridSize[0])?0:tileGrid[y][x+1],
        (y+1>=gridSize[1])?structureIdx:tileGrid[y+1][x]
    ].map((x)=>(x==target||(x>=structureIdx&&x<structureIdx+20))?1:0);
    let combinations = [
        '[0,0,0,0]',
        '[0,1,1,1]','[1,1,0,1]','[1,1,1,0]','[1,0,1,1]',
        '[0,0,1,1]','[0,1,0,1]','[1,1,0,0]','[1,0,1,0]',
        false,false,false,false,
        '[1,0,0,1]','[0,1,1,0]',
        '[1,1,1,1]',
        '[0,0,0,1]','[0,1,0,0]','[1,0,0,0]','[0,0,1,0]'
    ];
    placeBlock([x,y],structureIdx+combinations.indexOf(JSON.stringify(surroundings)));
    structure(x+1,y,target);
    structure(x,y+1,target);
    structure(x-1,y,target);
    structure(x,y-1,target);
};

function rotate(dir) {
    if (!selectionGrid) return;
    const rotatedIndexes = [
        0,  1,  2,  3,  4,  5,  6,  7,  9,  10, 11, 8,  12, 13, 20, 19,
        16, 26, 29, 14, 15, 21, 22, 23, 24, 25, 27, 28, 17, 30, 31, 18,
        32, 34, 35, 36, 33, 38, 39, 40, 37, 42, 43, 44, 41, 46, 45, 47,
        49, 50, 51, 48, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63,
        64, 66, 67, 68, 65, 70, 71, 72, 69, 74, 75, 76, 73, 78, 77, 79,
        81, 82, 83, 80, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95,
        96, 98, 99, 100,97 ,102,103,104,101,106,107,108,105,110,109,111,
        113,114,115,112,118,121,124,117,120,123,116,119,122,125,126,127,
        128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,
        145,147,144,146,159,158,162,163,156,157,161,160,151,150,154,155,
        148,149,153,152,165,166,167,164,168,169,170,171,172,173,174,175,
        177,179,176,178,183,182,180,181,185,187,184,186,189,188,190,191,
        192,195,193,196,194,197,198,199,200,201,202,203,204,205,206,207,
        208,209,210,211,212,213,214,215,216,217,218,219,220,221,222,254,
        224,225,226,223,228,229,230,231,238,239,234,235,236,237,233,232,
        240,241,242,243,244,245,246,247,248,249,250,251,252,253,255,227
    ];

    const temp = new Map();
    const centerY = (selectedArea[1] + selectedArea[3]) / 2;
    const centerX = (selectedArea[0] + selectedArea[2]) / 2;
    for (let r = selectedArea[1]; r <= selectedArea[3]; r++) {
        for (let c = selectedArea[0]; c <= selectedArea[2]; c++) {
            const newY = Math.round(centerY + (c - centerX)*dir);
            const newX = Math.round(centerX - (r - centerY)*dir);
            temp.set(`${newY},${newX}`, tileGrid[r][c]);
        };
    };
    for (let [key, value] of temp.entries()) {
        const [y, x] = key.split(',').map(Number);
        try {
            if (dir==1) {
                tileGrid[y][x] = rotatedIndexes[value];
            } else {
                tileGrid[y][x] = rotatedIndexes.indexOf(value);
            };
        } catch {};
    };
    saveHistory(); draw();
};

function flip(dir) {
    if (!selectionGrid) return;
    const flippedX = [
        0,  1,  2,  3,  4,  5,  6,  7,  9,  8,  11, 10, 12, 13, 15, 14,
        16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 28, 27, 26, 31, 30, 29,
        32, 33, 36, 35, 34, 38, 37, 40, 39, 42, 41, 44, 43, 45, 46, 47,
        48, 51, 50, 49, 52, 53, 54, 55, 58, 57, 56, 59, 62, 61, 60, 63,
        64, 65, 68, 67, 66, 70, 69, 72, 71, 74, 73, 76, 75, 77, 78, 79,
        80, 83, 82, 81, 86, 85, 84, 87, 90, 89, 88, 91, 92, 93, 95, 94,
        96, 97, 100,99, 98 ,102,101,104,103,106,105,108,107,109,110,111,
        112,115,114,113,118,117,116,121,120,119,124,123,122,125,126,127,
        128,129,130,131,132,133,134,135,136,137,139,138,141,140,142,143,
        145,144,147,146,151,150,149,148,155,154,153,152,159,158,157,156,
        163,162,161,160,165,164,167,166,169,168,171,170,172,174,173,175,
        177,176,179,178,180,181,183,182,185,184,187,186,189,188,191,190,
        192,194,193,196,195,197,198,199,200,201,202,203,204,206,205,207,
        209,208,210,211,212,213,214,215,216,218,217,220,219,222,221,227,
        224,225,226,223,228,229,230,231,233,232,235,234,237,236,238,239,
        241,240,243,242,245,244,246,248,247,250,249,251,252,253,255,254
    ];
    const flippedY = [
        0,  136,2,  25, 127,137,6,  7,  10, 11, 8,  9,  13, 12, 14, 15,
        16, 27, 30, 20, 19, 200,22, 24, 23, 3,  26, 17, 28, 29, 18, 31,
        32, 35, 34, 33, 36, 40, 39, 38, 37, 44, 43, 42, 41, 45, 46, 47,
        50, 49, 48, 51, 52, 54, 53, 199,56, 57, 58, 59, 60, 61, 62, 63,
        64, 67, 66, 65, 68, 72, 71, 70, 69, 76, 75, 74, 73, 77, 78, 79,
        82, 81, 80, 83, 88, 89, 90, 91, 84, 85, 86, 87, 93, 92, 94, 95,
        96, 99, 98, 97, 100,104,103,102,101,108,107,106,105,109,110,111,
        114,113,112,115,122,123,124,119,120,121,116,117,118,125,126,4  ,
        129,128,131,130,133,132,135,134,1  ,5  ,138,139,140,141,142,143,
        146,147,144,145,152,153,154,155,148,149,150,151,160,161,162,163,
        156,157,158,159,167,166,165,164,168,169,170,171,172,190,191,192,
        178,179,176,177,181,180,182,183,186,187,184,185,189,188,173,174,
        175,195,196,193,194,198,197,55 ,21 ,202,201,204,203,208,209,210,
        205,206,207,211,212,213,214,215,216,220,219,218,217,221,222,254,
        224,225,226,255,228,229,231,230,232,233,236,237,234,235,239,238,
        242,243,240,241,249,250,251,247,248,244,245,246,252,253,223,227
    ];

    const temp = new Map();
    const centerY = (selectedArea[1] + selectedArea[3]) / 2;
    const centerX = (selectedArea[0] + selectedArea[2]) / 2;
    for (let r = selectedArea[1]; r <= selectedArea[3]; r++) {
        for (let c = selectedArea[0]; c <= selectedArea[2]; c++) {
            let newX, newY;
            if (dir==1) {
                newX = c;
                newY = 2*centerY - r;
            } else {
                newX = 2*centerX - c;
                newY = r;
            };
            temp.set(`${newY},${newX}`, tileGrid[r][c]);
        };
    };
    for (let [key, value] of temp.entries()) {
        const [y, x] = key.split(',').map(Number);
        try {
            if (dir==1) {
                tileGrid[y][x] = flippedY[value];
            } else {
                tileGrid[y][x] = flippedX[value];
            };
        } catch {};
    };
    saveHistory(); draw();
};

const ShaderProcessor = (function() { // made with ai because i don't know how shaders work
    const gl = gid('webglCanvas').getContext('webgl', { premultipliedAlpha: false });

    const vsSource = `
        attribute vec2 a_position;
        attribute vec2 a_texCoord;
        varying vec2 v_texCoord;
        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            v_texCoord = a_texCoord;
        }
    `;

    const fsSource = `
        precision mediump float;
        varying vec2 v_texCoord;
        uniform sampler2D u_image;
        uniform vec2 u_resolution;
        
        uniform int u_numColors;
        uniform vec3 u_fromColors[8];
        uniform vec3 u_toColors[8];
        uniform int u_isAsteriskRule[8];
        
        uniform bool u_isTileset;

        void main() {
            vec4 color = texture2D(u_image, v_texCoord);
            vec3 rgb = floor((color.rgb * 255.0) + 0.5);
            vec3 finalColor = rgb;
            float alpha = color.a;

            bool isAsterisk = false;
            if (u_isTileset) {
                float x = floor(v_texCoord.x * u_resolution.x);
                float y = floor(v_texCoord.y * u_resolution.y);
                
                if ((y < 16.0 && ((x >= 16.0 && x < 48.0) || (x >= 80.0 && x < 112.0))) ||
                    (y >= 128.0 && y < 144.0 && x >= 128.0 && x < 160.0)) {
                    isAsterisk = true;
                }
            }

            for (int i = 0; i < 8; i++) {
                if (i >= u_numColors) break;

                if (distance(rgb, u_fromColors[i]) < 1.0) {
                    bool ruleMatches = !u_isTileset || (u_isAsteriskRule[i] == 1 && isAsterisk) || (u_isAsteriskRule[i] == 0 && !isAsterisk);
                    if (ruleMatches) {
                        finalColor = u_toColors[i];
                        alpha = 1.0;
                        break;
                    }
                }
            }

            gl_FragColor = vec4(finalColor / 255.0, alpha);
        }
    `;

    function createShader(gl, type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        return shader;
    }

    const program = gl.createProgram();
    gl.attachShader(program, createShader(gl, gl.VERTEX_SHADER, vsSource));
    gl.attachShader(program, createShader(gl, gl.FRAGMENT_SHADER, fsSource));
    gl.linkProgram(program);
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1,  1,  0, 0,
        -1, -1,  0, 1,
        1,  1,  1, 0,
        1, -1,  1, 1
    ]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, "a_position");
    const texLoc = gl.getAttribLocation(program, "a_texCoord");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const locs = {
        res: gl.getUniformLocation(program, "u_resolution"),
        num: gl.getUniformLocation(program, "u_numColors"),
        from: gl.getUniformLocation(program, "u_fromColors"),
        to: gl.getUniformLocation(program, "u_toColors"),
        ast: gl.getUniformLocation(program, "u_isAsteriskRule"),
        tileset: gl.getUniformLocation(program, "u_isTileset")
    };

    return {
        process: function(targetCtx, width, height, mappings, isTileset = false) {
            gid('webglCanvas').width = width;
            gid('webglCanvas').height = height;
            gl.viewport(0, 0, width, height);

            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, targetCtx.canvas);

            const fromData = new Float32Array(24);
            const toData = new Float32Array(24);
            const astData = new Int32Array(8);

            for(let i=0; i<mappings.length; i++) {
                fromData[i*3] = mappings[i].from[0];
                fromData[i*3+1] = mappings[i].from[1];
                fromData[i*3+2] = mappings[i].from[2];
                
                toData[i*3] = mappings[i].to[0];
                toData[i*3+1] = mappings[i].to[1];
                toData[i*3+2] = mappings[i].to[2];

                astData[i] = mappings[i].asterisk ? 1 : 0;
            }

            gl.uniform2f(locs.res, width, height);
            gl.uniform1i(locs.num, mappings.length);
            gl.uniform3fv(locs.from, fromData);
            gl.uniform3fv(locs.to, toData);
            gl.uniform1iv(locs.ast, astData);
            gl.uniform1i(locs.tileset, isTileset ? 1 : 0);

            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

            targetCtx.clearRect(0, 0, width, height);
            targetCtx.drawImage(gid('webglCanvas'), 0, 0);
        }
    };
})();

function setColor(forceUpdate=false) {
    if (JSON.stringify(prevColors) == JSON.stringify([bgColor,groundColor,objColor]) && !forceUpdate) return; // i hate javascript list comparisons
    tilesetCtx.clearRect(0,0,256,256);
    parallaxCtx.drawImage(options[2]?noParallaxImg:parallaxImg,0,0);
    groundCtx.drawImage(groundImg,0,0);
    tilesetCtx.drawImage(tileImg,0,0);
    attemptCtx.drawImage(attemptImg,0,0);
    if (window.WebGLRenderingContext) {
        const bgCurrent = bgColors[bgTriggers.indexOf(bgColor)];
        const groundCurrent = bgColors[bgTriggers.indexOf(groundColor)];
        const objCurrent = objColors[objColor - 176];

        ShaderProcessor.process(
            parallaxCtx, 144, 72, 
            [
                { from: [0, 0, 0],   to: bgCurrent[0], asterisk: false },
                { from: [0, 0, 128], to: bgCurrent[1], asterisk: false }
            ]
        );
        ShaderProcessor.process(
            groundCtx, 64, 128, 
            [
                { from: [0, 0, 255],     to: groundCurrent[0], asterisk: false },
                { from: [0, 31, 157],    to: groundCurrent[1], asterisk: false },
                { from: [255, 255, 255], to: objCurrent,       asterisk: false }
            ]
        );
        ShaderProcessor.process(
            tilesetCtx, 256, 256, 
            [
                { from: [0, 66, 198],    to: bgCurrent[0],     asterisk: false },
                { from: [0, 16, 132],    to: bgCurrent[1],     asterisk: false },
                { from: [239, 239, 239], to: objCurrent,       asterisk: false },
                
                { from: [0, 66, 198],    to: groundCurrent[0], asterisk: true },
                { from: [0, 16, 132],    to: groundCurrent[1], asterisk: true },
                { from: [239, 239, 239], to: objCurrent,       asterisk: true }
            ], 
            true
        );
        ShaderProcessor.process(
            attemptCtx, 119, 8, 
            [
                { from: [20, 18, 167],   to: bgCurrent[0], asterisk: false },
                { from: [66, 64, 255],   to: bgCurrent[1], asterisk: false },
                { from: [255, 254, 255], to: objCurrent,   asterisk: false }
            ]
        );
    } else {
        function applyMap(data,tilesetMap=false) {
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                let key = `${r},${g},${b}`;
                if (tilesetMap) {
                    if (i<16384&&(i%1024>=64&&i%1024<192||i%1024>=320&&i%1024<448) || i>131072&&i<147456&&i%1024>=512&&i%1024<640) {
                        key = `${r},${g},${b}*`;
                    };
                };
                if (map[key]) {
                    const [nr, ng, nb] = map[key];
                    data[i] = nr;
                    data[i + 1] = ng;
                    data[i + 2] = nb;
                    data[i + 3] = 255;
                };
            }
            return data;
        };
        let map, imageData, data;
        map = {
            '0,0,0':bgColors[bgTriggers.indexOf(bgColor)][0],
            '0,0,128':bgColors[bgTriggers.indexOf(bgColor)][1],
        };
        imageData = parallaxCtx.getImageData(0,0,144,72);
        imageData.data = applyMap(imageData.data);
        parallaxCtx.putImageData(imageData, 0, 0);

        map = {
            '0,0,255':bgColors[bgTriggers.indexOf(groundColor)][0],
            '0,31,157':bgColors[bgTriggers.indexOf(groundColor)][1],
            '255,255,255':objColors[objColor-176],
        };
        imageData = groundCtx.getImageData(0,0,64,128);
        imageData.data = applyMap(imageData.data);
        groundCtx.putImageData(imageData, 0, 0);

        map = {
            '0,66,198':bgColors[bgTriggers.indexOf(bgColor)][0],
            '0,16,132':bgColors[bgTriggers.indexOf(bgColor)][1],
            '0,66,198*':bgColors[bgTriggers.indexOf(groundColor)][0],
            '0,16,132*':bgColors[bgTriggers.indexOf(groundColor)][1],
            '239,239,239':objColors[objColor-176],
            '239,239,239*':objColors[objColor-176],
        };
        imageData = tilesetCtx.getImageData(0,0,256,256);
        imageData.data = applyMap(imageData.data,true);
        tilesetCtx.putImageData(imageData, 0, 0);

        map = {
            '20,18,167':bgColors[bgTriggers.indexOf(bgColor)][0],
            '66,64,255':bgColors[bgTriggers.indexOf(bgColor)][1],
            '255,254,255':objColors[objColor-176],
        }
        imageData = attemptCtx.getImageData(0,0,119,8);
        imageData.data = applyMap(imageData.data);
        attemptCtx.putImageData(imageData, 0, 0);
    };
    prevColors = [bgColor,groundColor,objColor];

    setBgCtx.drawImage(colorsImg,0,0,280,70);
    let x,y;
    if ((options[5]+128)%16 == 0 || (options[5]+128)%16 == 15) {
        [x,y] = [6,(options[5]+128)==143?12:Math.floor((options[5]+128)/16-7)*17+12]
    } else {
        [x,y] = [(options[5]+128)%16*21.5+6,Math.floor((options[5]+128)/16-8)*23+14]
    };
    setBgCtx.lineCap = 'round'; 
    for (let style of [['white',3],['black',2]]) {
        setBgCtx.strokeStyle = style[0];
        setBgCtx.lineWidth = style[1];
        setBgCtx.beginPath();
        setBgCtx.moveTo(x,y);
        setBgCtx.lineTo(x+5,y+5);
        setBgCtx.lineTo(x+10,y-10);
        setBgCtx.stroke();
    };
    setGCtx.drawImage(colorsImg,0,0,280,70);
    if ((options[6]+128)%16 == 0 || (options[6]+128)%16 == 15) {
        [x,y] = [6,(options[6]+128)==143?12:Math.floor((options[6]+128)/16-7)*17+12]
    } else {
        [x,y] = [(options[6]+128)%16*21.5+6,Math.floor((options[6]+128)/16-8)*23+14]
    };
    setGCtx.lineCap = 'round'; 
    for (let style of [['white',3],['black',2]]) {
        setGCtx.strokeStyle = style[0];
        setGCtx.lineWidth = style[1];
        setGCtx.beginPath();
        setGCtx.moveTo(x,y);
        setGCtx.lineTo(x+5,y+5);
        setGCtx.lineTo(x+10,y-10);
        setGCtx.stroke();
    };
    document.body.style.backgroundColor = `rgb(${bgColors[bgTriggers.indexOf(bgColor)][0]})`;
};

function saveHistory() {
    if (historyIndex < history.length-1) history = history.slice(0, historyIndex + 1);
    history.push(structuredClone([tileGrid,spriteGrid,gridSize,options]));
    historyIndex++;
    localStorage.setItem('famidash_editor_autosave',JSON.stringify([tileGrid,spriteGrid,gridSize,options]));
    if (fileHandle) {
        clearTimeout(autosaveTimeout);
        autosaveTimeout = setTimeout(()=>{save()},1000);
    };
};
function undo() {
    if (historyIndex > 0) {
        historyIndex--;
        [tileGrid, spriteGrid, gridSize, options] = structuredClone(history[historyIndex]);
        [widthInput.value, heightInput.value] = gridSize;
        draw();
        localStorage.setItem('famidash_editor_autosave',JSON.stringify([tileGrid,spriteGrid,gridSize,options]));
    };
};
function redo() {
    if (historyIndex < history.length-1) {
        historyIndex++;
        [tileGrid, spriteGrid, gridSize, options] = structuredClone(history[historyIndex]);
        [widthInput.value, heightInput.value] = gridSize;
        draw();
        localStorage.setItem('famidash_editor_autosave',JSON.stringify([tileGrid,spriteGrid,gridSize,options]));
    };
};

async function save(getText=false) {
    let tileData = '';
    let spriteData = '';
    for (let y = 0; y < gridSize[1]; y++) {
        tileData = `${tileData}\n${tileGrid[y].slice(getText?startPos[0]:0,gridSize[0]).map((x)=>x+1).join(',')},`;
        spriteData = `${spriteData}\n${spriteGrid[y].slice(getText?startPos[0]:0,gridSize[0]).map((x)=>(x==-1)?0:x+257).join(',')},`;
    };
    let output = `<?xml version="1.0" encoding="UTF-8"?>
<map version="1.10" tiledversion="1.11.2" orientation="orthogonal" renderorder="right-down" width="${gridSize[0]-(getText?startPos[0]:0)}" height="${gridSize[1]}" tilewidth="16" tileheight="16" infinite="0" nextlayerid="5" nextobjectid="1">
<editorsettings>
<chunksize width="16" height="27"/>
<export target="stereomadness.csv" format="csv"/>
</editorsettings>
<tileset firstgid="1" name="famidash" tilewidth="16" tileheight="16" tilecount="256" columns="16">
<image source="../../../GRAPHICS/famidash.bmp" width="256" height="256"/>
</tileset>
<tileset firstgid="257" name="sprites" tilewidth="16" tileheight="16" tilecount="256" columns="16">
<image source="../../../GRAPHICS/sprites.png" width="256" height="256"/>
</tileset>
<imagelayer id="3" name="Image Layer 1" parallaxx="0.9" parallaxy="0.9" repeatx="1" repeaty="1">
<image source="../../../GRAPHICS/Old/parallax Blue.bmp" width="192" height="72"/>
</imagelayer>
<imagelayer id="4" name="Image Layer 2" offsetx="0" offsety="${gridSize[1]*16}" repeatx="1">
<image source="../../../GRAPHICS/ground.bmp" width="80" height="32"/>
</imagelayer>
<layer id="1" width="${gridSize[0]-(getText?startPos[0]:0)}" height="${gridSize[1]}">
<data encoding="csv">
${tileData.slice(1,-1)}
</data>
</layer>
<layer id="2" name="SP" width="${gridSize[0]-(getText?startPos[0]:0)}" height="${gridSize[1]}">
<data encoding="csv">
${spriteData.slice(1,-1)}
</data>
</layer>
</map>`;
    if (getText==true) {return output};
    if (window.showSaveFilePicker) {
        if (!fileHandle) {
            fileHandle = await window.showSaveFilePicker({
                suggestedName: 'level.tmx',
                types: [
                    {
                        description: 'TMX File - Famidash Level Map',
                        accept: { 'text/xml': ['.tmx'] }
                    }
                ]
            });
        };
        const writable = await fileHandle.createWritable();
        await writable.write(output);
        await writable.close();
    } else {
        const url = URL.createObjectURL(new Blob([output], { 'text/xml': ['.tmx'] }));
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'level.tmx';
        a.click();
        URL.revokeObjectURL(url);
    };
};

function load(data) {
    const reader = new FileReader();
    reader.onload = (e)=>{
        data = e.target.result;
        gridSize = [parseInt(data.split('width="')[1].split('"')[0]), parseInt(data.split('height="')[1].split('"')[0])];
        startPos = [0,gridSize[1]-1];
        [gid('widthInput').value, gid('heightInput').value] = gridSize;
        gid('widthText').textContent = `Width: ${gid('widthInput').value}`;
        gid('heightText').textContent = `Height: ${gid('heightInput').value}`;
        let tileData = data.split('<data encoding="csv">\n')[1].split('\n</data>')[0].split('\n');
        let spriteData = data.split('<data encoding="csv">\n')[2].split('\n</data>')[0].split('\n');
        let tilesetsFound = [false, false, false]; // 2nd & 3rd block types, slopes
        let spritesetsFound = [0, 0, false]; // deco1, extrasprites, slopes
        tileGrid = tileData.map((row)=>row.split(',').map((cell)=>{
            if (cell>64 && cell<=84) tilesetsFound[0] = true;
            if (cell>96 && cell<=116) tilesetsFound[1] = true;
            if (cell>144 && cell<=164) tilesetsFound[2] = true;
            return Math.max(cell%256-1,0);
        }).slice(0,gridSize[0]));
        spriteGrid = spriteData.map((row)=>row.split(',').map((cell)=>{
            if ((cell>42 && cell<55)||(cell>55 && cell<65)||cell==75) spritesetsFound[0]++;
            if ([77,78,79,80,81,82,90,91,92,93,94,95,103,104,105,106,111,122].includes(cell)) spritesetsFound[1]++;
            if ([24,76,89,101,107,108,109,127].includes(cell)) spritesetsFound[2] = true;
            return cell==0?-1:cell%256-1;
        }).slice(0,gridSize[0]));
        if (prefs[6]) {
            if (tilesetsFound[0]) {
                if (tilesetsFound[1]) {
                    updateJson(0,'B');
                } else {
                    updateJson(0,'C');
                };
            };
            if (tilesetsFound[2] || spritesetsFound[2]) updateJson(2,true);
            if (spritesetsFound[0] > spritesetsFound[1]) {
                updateJson(3,'DECO1');
            } else if (spritesetsFound[0] > spritesetsFound[1]) {
                updateJson(3,'EXTRASPRITES');
            };
        };
        saveHistory();
    }
    reader.readAsText(data);
};

function saveMetadata(getText=false) {
    let objectOffsets = '[\n';
    for (let shift of options[14]) {
        if (!(shift[1][0] == 0 && shift[1][1] == 0)) {
            let shiftList = JSON.parse(shift[0]);
            shiftList[0] -= getText?startPos[0]:0;
            objectOffsets += `\t\t{\n\t\t\tcoordinates: [${shiftList}],\n`;
            if (shift[1][0] != 0) objectOffsets += `\t\t\toffsetX: ${shift[1][0]},\n`;
            if (shift[1][1] != 0) objectOffsets += `\t\t\toffsetY: ${shift[1][1]},\n`;
            objectOffsets += '\t\t},\n';
        };
    };
    objectOffsets += '\t]';
    let output = `{
    level: "${options[12].toLowerCase().replaceAll(' ','')}${options[13].toLowerCase().replaceAll(' ','')}",
    upperText: "${options[12].toUpperCase()}",
    lowerText: "${options[13].toUpperCase()}",
    decoType: "${options[3]}",
    spikeSet: "${options[1]}",
    blockSet: "${options[0]}",
    sawSet: "A",
    difficulty: "${options[11]}",
    stars: ${options[10]},
    songID: "song_${(options[12]+' '+options[13]).toLowerCase().replace(/  +/g, ' ').trim().replaceAll(' ','_')}",
    startingGameMode: ${options[7]},
    startingSpeed: ${options[8]},
    startingBackgroundColor: 0x${options[5].toString(16).padStart(2,'0')},
    startingGroundColor: 0x${options[6].toString(16).padStart(2,'0')},
    maxFallSpeed_is_7: 0x0${options[9]==7?1:0},
    parallaxDisable: ${options[2]?'true':'false'},
    forcePlatformer: ${options[4]},
    spawnYPositionHi: 0x${options[15].toString(16).padStart(2,'0')},
    spawnYPositionLow: 0x${options[16].toString(16).padStart(2,'0')},
    scrollYPositionHi: 0x${options[17].toString(16).padStart(2,'0')},
    scrollYPositionLow: 0x${(255-(255-(options[18]-(gridSize[1]-startPos[1]-1)*16))%256).toString(16).padStart(2,'0')},
    objectOffsets: ${objectOffsets}
}`;
    if (getText==true) {
        return output;
    } else {
        navigator.clipboard.writeText(output);
    }
};

async function loadMetadata(input) {
    try {
        let objectOffsets = input.split('objectOffsets: ')[1];
        input = input.replaceAll('{','').replaceAll('}','').replaceAll('\n','').replaceAll('\r','')
        .replaceAll('\t','').replaceAll('"','').replaceAll("'",'').split('objectOffsets')[0].split(',');
        for (let i = 0; i < input.length; i++) {
            input[i] = input[i].split('/')[0].split(': ');
            input[i][0] = input[i][0].replaceAll(' ','')
        };
        input = Object.fromEntries(input);
        if (input.blockSet) updateJson(0, input.blockSet);
        if (input.spikeSet) updateJson(1, input.spikeSet);
options[2] = false; if (input.parallaxDisable) updateJson(2, input.parallaxDisable=='true');
        if (input.decoType) updateJson(3, input.decoType);
options[4] = false; if (input.forcePlatformer) updateJson(4, input.forcePlatformer=='true');
        if (input.startingBackgroundColor) updateJson(5, parseInt(input.startingBackgroundColor,16));
        if (input.startingGroundColor) updateJson(6, parseInt(input.startingGroundColor,16));
        if (input.startingGameMode) updateJson(7, parseInt(input.startingGameMode));
        if (input.startingSpeed) updateJson(8, parseInt(input.startingSpeed));
        if (input.maxFallSpeed) updateJson(9, parseInt(input.maxFallSpeed));
        if (input.stars) updateJson(10, parseInt(input.stars));
        if (input.difficulty) updateJson(11, input.difficulty);
options[12] = '';   if (input.upperText) updateJson(12, input.upperText);
options[13] = '';   if (input.lowerText) updateJson(13, input.lowerText);
        if ([...songSelect.options].map(x=>x.value).includes(input.songID.split('song_')[1])) {
            gid('songSelect').value = input.songID.split('song_')[1]};
        
        options[14] = [];
        objectOffsets = objectOffsets.replaceAll('},','').replaceAll('}','').replaceAll('\r','').replaceAll('\t','').replaceAll(' ','').replace('[','').split('{')
        .map((i) => {
            i = i.split('offset');
            i[0] = i[0].split('coordinates:')[1];
            if (i[0]) {
                if (i[0].includes('//')) {
                    i[0] = i[0].split('//');
                    for (let j = 1; j < i[0].length; j++) {
                        i[0][j] = i[0][j].split('\n')[1];
                    };
                    i[0] = i[0].join('');
                }
                for (let j = 0; j < i.length; j++) {
                    i[j] = i[j].replaceAll('\n','');
                    if (j>0) {
                        i[j] = i[j].replaceAll(']','');
                    };
                };
                if (i[0].startsWith('[[')) {
                    i[0] = i[0].replaceAll('],[','*').replaceAll('[','').replaceAll('],','').split('*');
                } else {
                    i[0] = [i[0].slice(1,-2)];
                };
                for (let j = 0; j < i[0].length; j++) {
                    let amount = [0,0];
                    for (let x of i.slice(1)) {
                        if (x.startsWith('X')) amount[0] = parseInt(x.replaceAll('X:',''));
                        if (x.startsWith('Y')) amount[1] = parseInt(x.replaceAll('Y:',''));
                    }
                    options[14].push([`[${i[0][j]}]`,amount]);
                };
            };
        });
    } catch (e) {
        alert(`JSON load failed! Make sure the clipboard contains valid data.\n${e.stack}`);
        throw(e);
    };
    gid(`setBlock${options[0]}`).dispatchEvent(new Event('mousedown')); createTileButtons();
};

function updateJson(item, value) {
    const spriteSets = ['DECO1','DECOCLOUD','EXTRASPRITES1'];
    gid(`setBlock${options[0]}`).classList.add('grayButton');
    gid(`setSpike${options[1]}`).classList.add('grayButton');
    gid(`setSprite${'ABC'[spriteSets.indexOf(options[3])]}`).classList.add('grayButton');
    gid(`setGamemode${options[7]}`).style.opacity = '.7';
    gid(`setGamemode${options[7]}`).style.height = '30px';
    gid(`setSpeed${options[8]}`).style.opacity = '.7';
    gid(`setSpeed${options[8]}`).style.height = '50px';
    gid(`setMax${options[9]}`).classList.add('grayButton');
    options[item] = value;
    gid(`setBlock${options[0]}`).classList.remove('grayButton');
    gid(`setSpike${options[1]}`).classList.remove('grayButton');
    gid('setSlopes').checked = options[2];
    gid(`setSprite${'ABC'[spriteSets.indexOf(options[3])]}`).classList.remove('grayButton');
    gid('setPlatformer').checked = options[4];
    gid(`setGamemode${options[7]}`).style.opacity = '1';
    gid(`setGamemode${options[7]}`).style.height = '40px';
    gid(`setSpeed${options[8]}`).style.opacity = '1';
    gid(`setSpeed${options[8]}`).style.height = '60px';
    gid(`setMax${options[9]}`).classList.remove('grayButton');
    gid('setStars').value = options[10];
    gid('starsLabel').textContent = `Stars: ${options[10]}`;
    gid('setDifficulty').value = options[11];
    gid('setUpperText').value = options[12];
    gid('setLowerText').value = options[13];
    gid('setSpawnHi').value = options[15].toString(16).padStart(2,'0');
    gid('setSpawnLo').value = options[16].toString(16).padStart(2,'0');
    gid('setScrollHi').value = options[17].toString(16).padStart(2,'0');
    gid('setScrollLo').value = options[18].toString(16).padStart(2,'0');
    if (gid('songSelect').options.length>0) gid('songSelect').value = options[19];
    try {createTileButtons(); draw();} catch {};
    localStorage.setItem('famidash_editor_autosave',JSON.stringify([tileGrid,spriteGrid,gridSize,options]));
};

function shiftGrid(x,y) {
    if (x > 0) {
        for (let row of tileGrid) { row.unshift(0); row.pop() }
        for (let row of spriteGrid) { row.unshift(-1); row.pop() }
    } else if (x < 0) {
        for (let row of tileGrid) { row.push(0); row.shift() }
        for (let row of spriteGrid) { row.push(-1); row.shift() }
    }
    if (y > 0) {
        tileGrid.unshift(new Array(gridSize[0]).fill(0));
        tileGrid.pop();
        spriteGrid.unshift(new Array(gridSize[0]).fill(-1));
        spriteGrid.pop();
    } else if (y < 0) {
        tileGrid.push(new Array(gridSize[0]).fill(0));
        tileGrid.shift();
        spriteGrid.push(new Array(gridSize[0]).fill(-1));
        spriteGrid.shift();
    }
    for (offset of options[14]) {
        offset[0] = JSON.stringify(JSON.parse(offset[0]).map((pos,idx)=>pos+[x,y][idx]));
    }
    draw();
    saveHistory();
};
function toggleLayer(layer) {
    layerShown[layer] = !layerShown[layer];
    if (layer) {
        gid('toggleSprites').textContent = layerShown[layer]?'Hide Sprites':'Show Sprites'
    } else {
        gid('toggleTiles').textContent = layerShown[layer]?'Hide Tiles':'Show Tiles'
    };
};

function saveFDLVL() {
    /*
    Byte: 000 000 0 0 - speed, gamemode, platformer, slopes
    Byte: -- 000000   - bg
    Byte: -- 000000   - ground
    Byte: 00 00 00 -0 - block, spike, sprite, fallspeed
    4 Bytes:          - spawn/scroll Y
    Byte: 0000 -000   - stars, difficulty
    Str: One byte for length, one byte per char - Upper
    Str: One byte for length, one byte per char - Lower
    Str: One byte for length, one byte per char - Song (excluding "song_")
    Byte: -- 000000   - height
    2 Bytes:          - width
    1 Byte each:      - tiles
    All remaining data is sprites:
        ID (1 byte), x (2 bytes), y (1 byte), xOffset (1 byte signed), yOffset (1 byte signed)
    Length of file: 15+lenUpper+lenLower+lenSong+#tiles+6*sprites
    */
    let binary = new Uint8Array(
        15 + options[12].length + options[13].length + options[19].length + gridSize[0]*gridSize[1]
        + spriteGrid.reduce((acc,sub)=>acc+sub.filter(i=>i!==-1).length, 0)*6
    );
    let pointer = 0;
    function write(x) {
        if (Array.isArray(x)) {
            binary.set(x,pointer); pointer += x.length;
        } else {
            binary[pointer] = x; pointer++;
        }
    };
    write((options[8]<<5) + (options[7]<<2) + (options[4]<<1) + (options[2]<<0));
    write(options[5]);
    write(options[6]);
    write(('ABCD'.indexOf(options[0])<<6) + ('ABC'.indexOf(options[1])<<4) + 
    (['DECO1','DECOCLOUD','EXTRASPRITES1'].indexOf(options[3])<<2) + (options[9]==7?1:0));
    for (let i = 15; i < 19; i++) write(options[i]);
    write((options[10]<<4) + Array.from(gid('setDifficulty').options).map(i=>i.value).indexOf(options[11]));
    write(options[12].length);
    write(options[12].split('').map(x=>x.charCodeAt(0)));
    write(options[13].length);
    write(options[13].split('').map(x=>x.charCodeAt(0)));
    write(options[19].length);
    write(options[19].split('').map(x=>x.charCodeAt(0)));
    write(gridSize[1]);
    write(gridSize[0]>>8);
    write(gridSize[0]%256);
    write(tileGrid.flat());
    for (let y = 0; y < gridSize[1]; y++) {
        for (let x = 0; x < gridSize[0]; x++) {
            if (spriteGrid[y][x] != -1) {
                write(spriteGrid[y][x]);
                write(x>>8); write(x%256);
                write(y);
                let shift;
                try {shift = options[14].find(i=>i[0]==JSON.stringify([x,y]))} catch {};
                if (shift) {shift = structuredClone(shift[1])} else {shift = [0,0]};
                write(shift[0]);
                write(shift[1]);
            };
        };
    };
    const url = URL.createObjectURL(new Blob([binary], { 'application/octet-stream': ['.fdlvl'] }));
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'level.fdlvl';
    a.click();
    URL.revokeObjectURL(url);
};

async function loadFDLVL(data) {
    const arrayBuffer = await data.arrayBuffer();
    const binary = new Uint8Array(arrayBuffer);
    let pointer = 0;
    updateJson(0, 'ABCD'[(binary[3] & 0b11000000)>>6]);
    updateJson(1, 'ABC'[(binary[3] & 0b00110000)>>4]);
    updateJson(2, (binary[0] & 0b00000001)==1);
    updateJson(3, ['DECO1','DECOCLOUD','EXTRASPRITES1'][(binary[3] & 0b00001100)>>2]);
    updateJson(4, ((binary[0] & 0b00000010)>>1)==1);
    updateJson(5, binary[1]);
    updateJson(6, binary[2]);
    updateJson(7, (binary[0] & 0b00011100)>>2);
    updateJson(8, (binary[0] & 0b11100000)>>5);
    updateJson(9, (binary[3] & 0b00000001)?7:6);
    updateJson(10, (binary[8] & 0b11110000)>>4);
    updateJson(11, Array.from(gid('setDifficulty').options).map(i=>i.value)[binary[8] & 0b00001111]);
    for (let i = 0; i < 4; i++) {updateJson(15+i, binary[4+i])};
    pointer = 9;
    updateJson(12, new TextDecoder().decode(binary.subarray(pointer+1, pointer+1+binary[pointer])));
    pointer += binary[pointer]+1;
    updateJson(13, new TextDecoder().decode(binary.subarray(pointer+1, pointer+1+binary[pointer])));
    pointer += binary[pointer]+1;
    updateJson(19, new TextDecoder().decode(binary.subarray(pointer+1, pointer+1+binary[pointer])));
    pointer += binary[pointer]+1;
    gridSize[1] = binary[pointer];
    pointer++;
    gridSize[0] = binary[pointer]*256+binary[pointer+1];
    pointer += 2;
    tileGrid = Array(gridSize[1]);
    for (let y = 0; y < gridSize[1]; y++) {
        tileGrid[y] = binary.slice(pointer, pointer+gridSize[0]);
        pointer += gridSize[0];
    };
    spriteGrid = Array.from({length: gridSize[1]},()=>Array(gridSize[0]).fill(-1));
    options[14] = [];
    while (pointer < binary.length) {
        let [x,y] = [binary[pointer+1]*256+binary[pointer+2], binary[pointer+3]];
        spriteGrid[y][x] = binary[pointer];
        let shift = [binary[pointer+4], binary[pointer+5]];
        if (JSON.stringify(shift) != '[0,0]') {
            shift.push([JSON.stringify([x,y]), [(shift[0]<<24)>>24, (shift[1]<<24)>>24]])
        };
        pointer += 6;
    };
};
async function loadGMD(data) {
    gid('loadingPopup').textContent = 'Loading GMD...'
    gid('loadingPopup').style.display = 'flex';
    if (!gmdRenderer) {
        await gdr.Renderer.initTextureInfo(
            'gdrweb/GJ_GameSheet-hd.plist',
            'gdrweb/GJ_GameSheet02-hd.plist'
        );
        renderer = new gdr.Renderer(
            new gdr.WebGLContext(gid('gmdCanvas')),
            'gdrweb/GJ_GameSheet-hd.png',
            'gdrweb/GJ_GameSheet02-hd.png'
        );
    };
    let text = await data.text();
    text = text.split('<k>k4</k>	<s>')[1].split('</s>')[0];
    
    const base64 = text.replace(/-/g, '+').replace(/_/g, '/')
        .padEnd(text.length + (4 - text.length % 4) % 4, '=');
    const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    const stream = new Blob([bytes])
        .stream().pipeThrough(new DecompressionStream('gzip'));
    const decompressed = await new Response(stream).arrayBuffer();
    text = new TextDecoder('utf-8').decode(decompressed);
    gmd = await gdr.Level.parse(text);
    gid('loadingPopup').style.display = 'none';
};

// COMPILER SCRIPTS

function setProgress(x) {
    fileLoadProgress = x;
    //compileButton.style.backgroundImage = `linear-gradient(to right, #59e ${fileLoadProgress*100}%, #444 ${fileLoadProgress*100 + 10}%)`;
};

let cc65Module = null;
let ca65Module1 = null;
let ca65Module2 = null;
let ld65Module = null;
let pyodide;
let toolchainPromise = initToolchains();
let pyodidePromise = null;
let projectZip = fetch('fdcompiler/project.zip', { cache: 'no-store' });

let fileLoadProgress = 0;
let firstRun = true;

let nes;
let emulationSpeed = 1;
let frameskip = false;
let lastFrame = 0;
let pathline = [];

gid('songSelect').addEventListener('change', ()=>{
    updateJson(19,gid('songSelect').value);
});
for (let song of ['stereo_madness','back_on_track','polargeist','dry_out','base_after_base','cant_let_go','jumper','time_machine','cycles','xstep','clutterfunk','theory_of_everything','electroman_adventures','clubstep','electrodynamix','hexagon_force','blast_processing','toe_2','geometrical_dominator','deadlocked','fingerdash','dash','desert_city','the_challenge','practice','scheming_weasel','atthespeedoflight','atthespeedoflight2','extraordinary_excitement','retray','ground_to_space','haunted_woods','infernoplex','just_right','midnight','rainbow_tylenol','stalemate_greif_cut','menu_theme']) {
    gid('songSelect').innerHTML += `<option>${song}</option>`
};
gid('songSelect').value = options[19];

async function initToolchains() {
    if (cc65Module && ca65Module1 && ca65Module2 && ld65Module) return;
    try {
        cc65Module = await CC65({
            noInitialRun: true,
        });
        ca65Module1 = await CA65({
            noInitialRun: true,
        });
        ca65Module2 = await CA65({
            noInitialRun: true,
        });
        ld65Module = await LD65({
            noInitialRun: true,
        });
    } catch (err) {
        gid('play').hidden = true; //not enough memory to compile
        throw err;
    };

    if (!cc65Module.FS || !ca65Module1.FS || !ca65Module2.FS || !ld65Module.FS) {
        throw new Error('One of the modules does not expose FS()');
    };
};

async function loadProjectInto(module) {
    if (!module || !module.FS) throw new Error('Module or module.FS is missing');

    const response = await projectZip;
    if (!response.ok) throw new Error('Failed to fetch project.zip: ' + response.status);
    
    const zipData = await response.arrayBuffer();
    const zip = await JSZip.loadAsync(zipData);
    const fileKeys = Object.keys(zip.files);
    let idx = 0;
    
    for (const filename of fileKeys) {
        const file = zip.files[filename];
        const fsPath = '/project/' + filename;
        if (file.dir) {
            try { module.FS.mkdirTree(fsPath); } catch (e) {};
        } else {
            const content = await file.async('uint8array');
            const dir = fsPath.substring(0, fsPath.lastIndexOf('/'));
            if (dir) {
                try { module.FS.mkdirTree(dir); } catch (e) {};
            };
            module.FS.writeFile(fsPath, content);
        };
        idx++;
        setProgress(idx / fileKeys.length);
    };
};

function mirrorFS(fromModule, toModule, root = '/project') {
    if (!fromModule || !fromModule.FS) throw new Error('mirrorFS: fromModule.FS missing');
    if (!toModule || !toModule.FS) throw new Error('mirrorFS: toModule.FS missing');

    function copyDir(path) {
        let entries;
        try { entries = fromModule.FS.readdir(path); } catch (e) { return; }
        for (const entry of entries) {
            if (entry === '.' || entry === '..') continue;
            const fullPath = path + '/' + entry;
            let stat;
            try { stat = fromModule.FS.stat(fullPath); } catch (e) { continue };
            if (fromModule.FS.isDir(stat.mode)) {
                try { toModule.FS.mkdirTree(fullPath); } catch (e) {};
                copyDir(fullPath);
            } else {
                const data = fromModule.FS.readFile(fullPath);
                const dir = fullPath.substring(0, fullPath.lastIndexOf('/'));
                try { toModule.FS.mkdirTree(dir) } catch (e) {};
                toModule.FS.writeFile(fullPath, data);
            };
        };
    };

    copyDir(root);
};

async function buildMain() {
    function log(x) {console.log(x); gid('loadingPopup').textContent = x}
    gid('loadingPopup').style.display = 'flex';
    log('Loading files...');
    if (firstRun) pyodidePromise = loadPyodide();
    pyodide = await pyodidePromise;
    try {if (firstRun) await loadProjectInto(pyodide)} catch (e) {
        console.warn('Error unpacking source code, probably means it was already unpacked')
    };
    log('Compiling level...');

    setProgress(0);
    await pyodide.loadPackage('micropip');
    setProgress(1/16);
    const micropip = await pyodide.pyimport('micropip');
    setProgress(2/16);
    await micropip.install('binpacking');
    setProgress(3/16);
    await micropip.install('json5');
    setProgress(1/4);
    let tmx = await save(true);
    pyodide.FS.writeFile('/project/LEVELS/LEVEL DATA/lvlset_HUGE/stereomadness.tmx',tmx);
    let metadata = saveMetadata(true);
    let fullMetadata = await (await fetch('fdcompiler/project/LEVELS/metadata/METADATA_TEMPLATE_A.json5', {cache: 'no-store'})).text();
    fullMetadata = fullMetadata.replace('--COMPILERPLACEHOLDER--',
        `${metadata.split('level:')[0]}level: "stereomadness",\n${metadata.split('level:')[1].split(',').slice(1).join(',')
        .split('songID:')[0]}songID: "song_${options[19]}",${metadata.split('songID')[1].split(',').slice(1).join(',')}`
    );
    pyodide.FS.writeFile('/project/LEVELS/metadata/lvlset_A_metadata.json5',fullMetadata);
    setProgress(2/4);
    await pyodide.runPython(await (await fetch('fdcompiler/project/LEVELS/export_wrapper_js.py', {cache: 'no-store'})).text());
    setProgress(3/4);
    await pyodide.runPython(await (await fetch('fdcompiler/project/UTILS/defines_to_asm.py', {cache: 'no-store'})).text());
    setProgress(4/4);

    log('Buliding ROM...');
    await toolchainPromise;

    await mirrorFS(pyodide, cc65Module);

    try { cc65Module.FS.mkdirTree('/project/TMP/main'); } catch (e) {};
    
    cc65Module.callMain([
        '-Osir',
        '-g',
        '--eagerly-inline-funcs',
        '/project/SAUCE/famidash.c',
        '-I', '/project/LIB/headers',
        '-I', '/project',
        '-I', '/project/MUSIC/EXPORTS/lvlset_A',
        '-I', '/project/LEVELS/include/lvlset_A',
        '-o', '/project/TMP/main/famidash.s',
        '-W', '-unreachable-code',
    ]);

    await mirrorFS(cc65Module, ca65Module1);

    // set working directory so relative includes are resolved from /project
    try { ca65Module1.FS.chdir('/project'); } catch (e) {}

    ca65Module1.callMain([
        '--cpu', '6502X',
        '-g',
        '-I', '/project/LIB/asm',
        '--bin-include-dir', '/project/LIB/asm',
        '/project/TMP/main/famidash.s',
        '-o', '/project/TMP/main/famidash.o'
    ]);
    await mirrorFS(ca65Module1, ca65Module2);
    ca65Module2.callMain([
        '--cpu', '6502X',
        '-g',
        '-I', '/project',
        '-I', '/project/MUSIC/EXPORTS/lvlset_A',
        '-I', '/project/LEVELS/include/lvlset_A',
        '-I', '/project/TMP/main',
        '--bin-include-dir', '/project',
        '--bin-include-dir', '/project/MUSIC/EXPORTS/lvlset_A',
        '--bin-include-dir', '/project/LEVELS/include/lvlset_A',
        '--bin-include-dir', '/project/TMP/main',
        '/project/LIB/asm/crt0.s',
        '-o', '/project/TMP/main/crt0.o'
    ]);

    await mirrorFS(ca65Module2, ld65Module);

    try { ld65Module.FS.mkdirTree('/project/BUILD/main'); } catch (e) {}

    ld65Module.callMain([
        '-C', '/project/CONFIG/mmc3.cfg',
        '-o', '/project/BUILD/main/famidash.nes',
        '-L', '/project/TMP/main',
        '--obj-path', '/project/TMP/main',
        '-L', '/project/LIB',
        '--obj-path', '/project/LIB',
        '/project/TMP/main/crt0.o',
        '/project/TMP/main/famidash.o',
        '/project/LIB/nes.lib',
        '--dbgfile', '/project/BUILD/main/famidash.dbg'
    ]);
    gid('loadingPopup').style.display = 'none';
    const rom = ld65Module.FS.readFile('/project/BUILD/main/famidash.nes');

    const imageData = ctx.createImageData(256, 240);
    const frameBuffer = new Uint32Array(imageData.data.buffer);

    let audioCtx = null;
    let scriptProcessor = null;
    let audioQueue = [];

    function initAudio() {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 });
        scriptProcessor = audioCtx.createScriptProcessor(2048, 0, 2);
        scriptProcessor.onaudioprocess = (e) => {
            const left = e.outputBuffer.getChannelData(0);
            const right = e.outputBuffer.getChannelData(1);
            for (let i = 0; i < 2048; i++) {
                left[i] = right[i] = audioQueue.shift() || 0;
            }
        };
        scriptProcessor.connect(audioCtx.destination);
    }

    const keys = (key, type, e=undefined) => {
        const map = {
            38: jsnes.Controller.BUTTON_UP,
            40: jsnes.Controller.BUTTON_DOWN,
            37: jsnes.Controller.BUTTON_LEFT,
            39: jsnes.Controller.BUTTON_RIGHT,
            88: jsnes.Controller.BUTTON_A,      // X
            90: jsnes.Controller.BUTTON_B,      // Z
            13: jsnes.Controller.BUTTON_START,  // Enter
            16: jsnes.Controller.BUTTON_SELECT  // Shift
        };
        if (map[key] !== undefined) {
            if (e) e.preventDefault();
            type === 'down' ? nes.buttonDown(1, map[key]) : nes.buttonUp(1, map[key]);
        };
        if (e.key == '.') {if (type == 'down') {emulationSpeed = 2} else {emulationSpeed = 1}};
        if (e.key == ',') {if (type == 'down') {emulationSpeed = .5} else {emulationSpeed = 1}};
    };

    if (firstRun) {
        nes = new jsnes.NES({
            onFrame: (buffer) => {
                for (let i = 0; i < 256 * 240; i++) {
                    frameBuffer[i] = 0xFF000000 | buffer[i];
                }
                gameCtx.putImageData(imageData, 0, 0);
            },
            onAudioSample: (l, r) => {
                if (muteGame && levelSong.src) return;
                audioQueue.push((l + r) / 2);
                if (audioQueue.length > 8192) audioQueue.shift();
            }
        });
        document.addEventListener('keydown', (e) => {keys(e.keyCode, 'down', e)});
        document.addEventListener('keyup', (e) => {keys(e.keyCode, 'up', e)});
    };

    if (!audioCtx) initAudio();
    audioCtx.resume();
    
    nes.loadROM(rom);
    levelSong.loop = true;
    songFrames = -1;
    if (levelSong.src) levelSong.play();

    const run = (time) => {
        if (playtesting) {
            if (emulationSpeed == 2) {
                nes.frame();
                nes.frame();
                songFrames += 2;
            } else {
                frameskip = !frameskip;
                if ((frameskip || emulationSpeed == 1) && time-lastFrame > 15) {
                    nes.ppu.palTable.curTable = [
                        0x666666,0x83290D,0xA01214,0x9D0535,
                        0x790C54,0x3F1064,0x091363,0x08214F,
                        0x0A3533,0x0F4720,0x125121,0x164E1F,
                        0x4C3F18,0x000000,0x000000,0x000000,
                        0xADADAD,0xD15E2D,0xCD4042,0xF42C6C,
                        0xC52893,0x782FA8,0x2A3CA7,0x1B528F,
                        0x1F6D6B,0x25854E,0x289142,0x3E8D3E,
                        0x8B7A35,0x000000,0x000000,0x000000,
                        0xFFFFFF,0xF9AE76,0xF89092,0xF77ABB,
                        0xF872E2,0xC877EC,0x7688EE,0x41A1DF,
                        0x3CBEBC,0x42D69A,0x52E183,0x8BDDB8,
                        0xDBC970,0x787878,0x000000,0x000000,
                        0xffffff,0xfff2be,0xf8b8b8,0xf8b8d8,
                        0xffb6ff,0xffc3ff,0xc7d1ff,0x9adaff,
                        0x88edf8,0x83ffdd,0xb8f8b8,0xf5f8ac,
                        0xffffb0,0xf8d8f8,0x000000,0x000000];
                    nes.ppu.palTable.makeTables();
                    nes.frame();
                    playtestState = {
                        x: (nes.cpu.mem[0x04A6]+nes.cpu.mem[0x04A7]*256+nes.cpu.mem[0x04A8]* 2**16 +nes.cpu.mem[0x04A9]* 2**24) % 2**32 + startPos[0]*16,
                        y: nes.cpu.mem[0x04AD]+nes.cpu.mem[0x04AE]*240-224,
                        playerX: nes.cpu.mem[0x0069], //relative
                        playerY: nes.cpu.mem[0x006B], //relative
                        player2Y: nes.cpu.mem[0x0444], //player 1 also exists at 0x0442
                        dual: nes.cpu.mem[0x0096],
                        parallaxScroll: nes.cpu.mem[0x04A4],
                        bgColor: nes.ppu.vramMem[0x3F00]+128,
                        objColor: nes.ppu.vramMem[0x3F03],
                        groundColor: nes.ppu.vramMem[0x3F06]+128,
                    };
                    if (playtestState.x > 2**32 - 1024) playtestState.x -= 2**32;
                    if (playtestState.bgColor == 176) playtestState.bgColor = 160;
                    if (playtestState.groundColor == 176) playtestState.groundColor = 160;
                    playtestState.objColor = [48,17,18,19,20,21,22,39,40,41,42,43,44,33,23,15].indexOf(playtestState.objColor)+176
                    if (!nes.cpu.mem[0x05BB] && playtestState.x > 0) playtestState.x -=2;
                    camera.x = canvas.width/2-(playtestState.x+256)*cellSize*camera.z/16+playtestScroll[0];
                    camera.y = canvas.height/2-(playtestState.y-(35-gridSize[1])*16)*cellSize*camera.z/16+playtestScroll[1];
                    if (nes.cpu.mem[0x036D]!=0x2a && nes.cpu.mem[0x036E]==0x00) { // if ingame
                        if (nes.cpu.mem[0x05BB]==0x01) { // if paused
                            levelSong.pause();
                            muteGame = false;
                        } else { //nes.cpu.mem[0x05BB]==0x00
                            if (!muteGame && songFrames >= 0) {
                                levelSong.currentTime = songFrames/60;
                                if (levelSong.src) levelSong.play();
                                muteGame = true;
                            };
                            if (prefs[8] && Math.abs(levelSong.currentTime - songFrames/60) > .05) levelSong.currentTime = songFrames/60;
                            songFrames++;
                            if (playtestState.x+playtestState.playerX-startPos[0]*16==0) pathline = [];
                            pathline.push([
                                playtestState.x+playtestState.playerX, playtestState.y+playtestState.playerY,
                                playtestState.dual?playtestState.y+playtestState.player2Y:null]);
                        };
                    } else { //nes.cpu.mem[0x036D]==0x29
                        levelSong.pause();
                        muteGame = false;
                        songFrames = -1+parseInt(gid('songOffset').value);
                    };
                    if (nes.cpu.mem[0x01FE]==0x46) {
                        playtesting = false;
                        gid('play').textContent = '▶️';
                        levelSong.pause();
                    };
                    lastFrame = time;
                    draw();
                };
            };
        };
        requestAnimationFrame(run);
    };
    
    if (firstRun) {run()};

    cc65Module = ca65Module1 = ca65Module2 = ld65Module = null;
    toolchainPromise = initToolchains();

    firstRun = false;
};