const canvas = document.getElementById("annotationCanvas");
const ctx = canvas.getContext("2d");
const videoContainer = document.querySelector(".video-container");

//drawing state
let isDrawing = false;
let currentTool = "draw";

// Resize canvas to match the video's actual dimensions.
video.addEventListener("loadedmetadata", function() {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
});

//add functionality to create a new canvas(layer)
//add opacity functionality for each layer with an option for onionskinning(if time allows)
    //this really boils down to simply automatically changing the opacity of adjacent layers for the user. 


//FREEHAND DRAWING
document.getElementById("drawButton").addEventListener("click", function() {
    currentTool = "draw";
    videoContainer.classList.add("drawing");
});
// Start drawing when the mouse is pressed.
canvas.addEventListener("mousedown", function(event) {
    if (currentTool !== "draw") return;
    isDrawing = true;
    const position = getCanvasPosition(event);
    ctx.beginPath();
    ctx.moveTo(position.x, position.y);
});
// Draw as the mouse moves.
canvas.addEventListener("mousemove", function(event) {
    if (!isDrawing) return;
    const position = getCanvasPosition(event);
    ctx.strokeStyle = document.getElementById("drawColor").value;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineTo(position.x, position.y);
    ctx.stroke();
});
//Stop drawing
canvas.addEventListener("mouseup", stopDrawing);
canvas.addEventListener("mouseleave", stopDrawing);
function stopDrawing() {
    isDrawing = false;
    ctx.beginPath();
}
// Convert mouse coordinates into canvas coordinates.
function getCanvasPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) *
            (canvas.width / rect.width),
        y: (event.clientY - rect.top) *
            (canvas.height / rect.height)
    };
}

//TEXT ANNOTATIONS  
document.getElementById("textButton").addEventListener("click", function() {
    currentTool = "text";
    videoContainer.classList.remove("drawing");
    const text = document.getElementById("annotationText").value;
    if (text.trim() === "") {
        alert("Please enter some text first.");
        return;

    }
    // Ask the user where to place the text.
    alert("Click on the video to place your text.");
    canvas.style.pointerEvents = "auto";
});


// Place text when the user clicks on the canvas.

canvas.addEventListener("click", function(event) {
    if (currentTool !== "text") return;
    const text = document.getElementById("annotationText").value;
    if (!text.trim()) return;
    const position = getCanvasPosition(event);
    ctx.fillStyle = document.getElementById("drawColor").value;
    ctx.font = "32px Arial";
    ctx.fillText(text, position.x, position.y);
    // Return to drawing mode after placing text.
    currentTool = "draw";
    canvas.style.pointerEvents = "none";
});

// CLEAR ALL NNOTATIONS
document.getElementById("clearButton").addEventListener("click", function() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
});