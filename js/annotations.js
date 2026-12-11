//const video = document.getElementById("video");
const videoContainer = document.querySelector(".video-container");
const canvasContainer = document.getElementById("canvasContainer");
const layerList = document.querySelector(".layers");
const blurb = document.getElementById("toolblurb");
const onionSkinButton = document.getElementById("onionSkin");

let onionskinEnabled = false;
let isDrawing = false;
let currentTool = "none"; //so we don't accidentally start drawing by touching the video
let initColor = document.getElementById("drawColor").value;

// Layer / keyframe management
let layers = [];
let currentLayer = null;
let layerCounter = 0;

const KEYFRAME_EPSILON = 0.001;

// Create a new keyframe at the current video time
function createKeyframe(name = null, time = video.currentTime) {

    if (!video.videoWidth || !video.videoHeight ||
        !Number.isFinite(video.duration)) {
        console.warn("Video is not ready for annotations.");
        return null;
    }

    // Check for an existing keyframe at this exact time
    const existing = layers.find(layer =>
        Math.abs(layer.keyFrameStart - time) < KEYFRAME_EPSILON
    );

    if (existing) {
        selectLayer(existing.id);
        updateKeyframeVisibility();
        return existing;
    }

    layerCounter++;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.className = "annotation-layer";

    // Native vid res
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const newLayer = {
        id: layerCounter,
        name: name || `Keyframe ${layerCounter}`,
        canvas: canvas,
        ctx: ctx,
        opacity: 1,
        keyFrameStart: time,
        keyFrameEnd: video.duration
    };

    // Find closest previous keyframe
    const previousLayer = layers
        .filter(layer => layer.keyFrameStart < time)
        .sort((a, b) => b.keyFrameStart - a.keyFrameStart)[0];

    // Find closest next keyframe
    const nextLayer = layers
        .filter(layer => layer.keyFrameStart > time)
        .sort((a, b) => a.keyFrameStart - b.keyFrameStart)[0];

    // Set new keyframe's end
    if (nextLayer) {
        newLayer.keyFrameEnd = nextLayer.keyFrameStart;
    }

    // Shorten previous keyframe
    if (previousLayer) {
        previousLayer.keyFrameEnd = time;
    }

    layers.push(newLayer);

    layers.sort((a, b) =>
        a.keyFrameStart - b.keyFrameStart
    );

    canvasContainer.appendChild(canvas);

    selectLayer(newLayer.id);

    updateLayerList();
    updateKeyframeMarkers();
    updateKeyframeVisibility();

    console.log("Created keyframe:", newLayer);

    return newLayer;
}

function selectLayer(id) {
    currentLayer = layers.find(layer => layer.id === id);
    if (!currentLayer) return;

    layers.forEach(layer => {layer.canvas.classList.remove("active");});

    currentLayer.canvas.classList.add("active");

    updateLayerList();
    if (typeof updateKeyframeMarkers === "function") updateKeyframeMarkers();
}


// Determine which keyframe should be visible
function updateKeyframeVisibility() {

    const currentTime = video.currentTime;

    // Find the active keyframe based on the current video time
    let activeIndex = layers.findIndex(layer => currentTime >= layer.keyFrameStart && currentTime < layer.keyFrameEnd );

    // Fallback to selected layer if no interval matches
    if (activeIndex === -1 && currentLayer) {
        activeIndex = layers.findIndex(layer => layer.id === currentLayer.id);
    }

    layers.forEach((layer, index) => {

        const distance = Math.abs(index - activeIndex);
        let isVisible = false;
        let displayOpacity = layer.opacity;
        if (!onionskinEnabled) {
            // Original behavior
            isVisible =
                currentTime >= layer.keyFrameStart &&
                currentTime < layer.keyFrameEnd;

        } else {
            //we're looking at everything around the current frame, 1 frame away is lighter, 2 frames away even lighter.
            if (distance === 0) {
                
                isVisible = true;
                displayOpacity = layer.opacity;
            }
            else if (distance === 1) {   
                
                isVisible = true;
                displayOpacity = 0.60;
            }
            else if (distance === 2) {
                
                isVisible = true;
                displayOpacity = 0.25;
            }
        }
        layer.canvas.style.display =
            isVisible ? "block" : "none";
        layer.canvas.style.opacity = displayOpacity;
    });
    // Keep the selected layer synchronized with the active frame
    if (activeIndex !== -1 && currentLayer !== layers[activeIndex]) {selectLayer(layers[activeIndex].id);}
}

function pauseVideoForAnnotation() { //pause or else risk drawing too many layers at once.
    if (!video.paused) {
        video.pause();
    }
    const playButton = document.getElementById("playButton");
    if (playButton) {
        playButton.textContent = "Play";
    }
}

// Update the keyframe list
function updateLayerList() {
    layerList.innerHTML = "";
    layers.forEach(layer => {
        const layerDiv = document.createElement("div");
        layerDiv.className = "layer-control";
        if (currentLayer && currentLayer.id === layer.id) {
            layerDiv.classList.add("selected");
        }
        // Selection button
        const selectButton = document.createElement("button");
        selectButton.textContent =
            `${layer.name} (${layer.keyFrameStart.toFixed(2)}s)`;
        selectButton.addEventListener("click", () => {
            selectLayer(layer.id);
            seekToTime(layer.keyFrameStart);
        });
        // Opacity slider
        const opacityLabel = document.createElement("label");
        opacityLabel.textContent = "Opacity: ";
        const opacitySlider = document.createElement("input");
        opacitySlider.type = "range";
        opacitySlider.min = 0;
        opacitySlider.max = 100;
        opacitySlider.value = layer.opacity * 100;
        const opacityValue = document.createElement("span");
        opacityValue.textContent =
            `${Math.round(layer.opacity * 100)}%`;
        opacitySlider.addEventListener("input", function() {
            layer.opacity = this.value / 100;
            opacityValue.textContent = `${this.value}%`;
            updateKeyframeVisibility();
        });
        opacityLabel.appendChild(opacitySlider);
        opacityLabel.appendChild(opacityValue);
        layerDiv.appendChild(selectButton);
        layerDiv.appendChild(opacityLabel);
        layerList.appendChild(layerDiv);
    });
}


//BUTTON STUFF
document.getElementById("duplicateLayerButton") //duplicate
    .addEventListener("click", function() {
        if (!currentLayer) return;
        const originalLayer = currentLayer; //backup layer so it doesn't clear itself
        const duplicate = createKeyframe(`${originalLayer.name} Copy`);
        //Copy canvas
        duplicate.ctx.drawImage(originalLayer.canvas,0,0);
        updateLayerList();
    });

document.getElementById("deleteLayerButton")
    .addEventListener("click", function() {
        if (!currentLayer) return;
        if (layers.length <= 1) {
            alert("You must have at least one layer.");
            return;
        }
        const deletedId = currentLayer.id;
        currentLayer.canvas.remove();
        layers = layers.filter(layer => layer.id !== deletedId);
        // Recalculate the visibility interval of the previous keyframe
        const index = layers.findIndex(layer => layer.keyFrameStart > video.currentTime);
        if (index > 0) {
            layers[index - 1].keyFrameEnd =
                index < layers.length
                    ? layers[index].keyFrameStart
                    : video.duration;
        }
        currentLayer = null;
        selectLayer(layers[0].id);
        updateLayerList();
        updateKeyframeMarkers();
        updateKeyframeVisibility();

    });

document.getElementById("clearLayerButton") //clear
    .addEventListener("click", function() {
        if (!currentLayer) return;
        currentLayer.ctx.clearRect(
            0,
            0,
            currentLayer.canvas.width,
            currentLayer.canvas.height
        );
    });

//DRAWING FUNCTIONS  
function setActiveTool(tool) {
    currentTool = tool;
    document.getElementById("drawButton").classList.toggle("active-tool", tool === "draw");
    document.getElementById("textButton").classList.toggle("active-tool", tool === "text");
}

document.getElementById("drawButton")
    .addEventListener("click", function() {
        setActiveTool("draw");
        blurb.textContent = "Hold click to draw on the screen. Use the color panel below to change active color."
    });

function startDrawing(event) {
    if (currentTool !== "draw") return;
    pauseVideoForAnnotation();
    const layer = createKeyframe();
    if (!layer) return;
    isDrawing = true;
    const position = getCanvasPosition(
        event,
        currentLayer.canvas
    );
    currentLayer.ctx.beginPath();
    currentLayer.ctx.moveTo(
        position.x,
        position.y
    );

}

// Draw
function draw(event) {
    if (!isDrawing || !currentLayer) return;
    const position = getCanvasPosition(
        event,
        currentLayer.canvas
    );
    const ctx = currentLayer.ctx;
    ctx.strokeStyle = document.getElementById("drawColor").value;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineTo(position.x, position.y);
    ctx.stroke();
}

// Stop drawing
function stopDrawing() {
    if (!isDrawing || !currentLayer) return;
    isDrawing = false;
    currentLayer.ctx.beginPath();
}


canvasContainer.addEventListener("mousedown", startDrawing);
canvasContainer.addEventListener("mousemove", draw);
canvasContainer.addEventListener("mouseup", stopDrawing);
canvasContainer.addEventListener("mouseleave", stopDrawing);

// Text tool
document.getElementById("textButton")
    .addEventListener("click", function() {
        setActiveTool("text");
        blurb.textContent = "Add text where you clicked. Click again to confirm. Double-click to write again."
    });

// Active text being edited
let newText = null;

// Place and edit text
canvasContainer.addEventListener("click", function(event) {
    if (currentTool !== "text") return;
    pauseVideoForAnnotation();
    if (newText) {
        newText = null;
        return;
    }

    const layer = createKeyframe();
    if (!layer) return;
    const position = getCanvasPosition(
        event,
        currentLayer.canvas
    );
    newText = {
        x: position.x,
        y: position.y,
        text: '',
        color: document.getElementById("drawColor").value,
        font: "32px Arial",
        baseImage: currentLayer.ctx.getImageData(
            0, 0, currentLayer.canvas.width, currentLayer.canvas.height
        )
    };
    //keyboard input listener
    canvasContainer.focus();
});
// Handle typing
document.addEventListener('keydown', function(e) {

    if (!newText || currentTool !== "text") return;

    if (e.key === 'Enter') {
        newText.text += '\n';
    }
    else if (e.key === 'Backspace') {
        newText.text = newText.text.slice(0, -1);
    }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        newText.text += e.key;
    }
    else {
        return;
    }

    // Restore existing annotations before redrawing the text.
    currentLayer.ctx.putImageData(newText.baseImage, 0, 0);

    currentLayer.ctx.fillStyle = newText.color;
    currentLayer.ctx.font = newText.font;

    // Draw multiline text
    const lines = newText.text.split('\n');
    const lineHeight = 36;

    lines.forEach((line, index) => {
        currentLayer.ctx.fillText(
            line,
            newText.x,
            newText.y + (index * lineHeight)
        );
    });

    e.preventDefault();
});
//canvas
function getCanvasPosition(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) *(canvas.height / rect.height)
    };
}

if (onionSkinButton) {
    onionSkinButton.addEventListener("click", function () {
        onionskinEnabled = !onionskinEnabled; //toggletoggle
        onionSkinButton.textContent = onionskinEnabled
            ? "Onionskinning On"
            : "Onionskinning Off";
        updateKeyframeVisibility();
    });
}