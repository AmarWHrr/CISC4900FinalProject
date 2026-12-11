const timeline = document.getElementById("timeline");
const playhead = document.getElementById("playhead");
const trimStart =  document.getElementById("trimStart");
const trimEnd = document.getElementById("trimEnd");

const endTime = document.getElementById("timeDisplay");
const currentView = document.getElementById("switchTimelineDisplayMode");
const currentFrameDisplay = document.getElementById("currentFrame");

let isDragging = false;
let isSeconds = true;

video.addEventListener("loadedmetadata", () => {
    //if (isSeconds){
    endTime.textContent = formatSeconds(video.currentTime) + " / " + formatSeconds(video.duration);
    //}
    //return;
});

function formatSeconds(time) {
    const hours = Math.floor(time / 3600);
    const minutes = Math.floor((time % 3600) / 60);
    const seconds = Math.floor(time % 60);

    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');

    if (hours > 0) {
        return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
    }

    return `${mm}:${ss}`;
}
function view(){
    if (isSeconds){
        endTime.textContent = formatSeconds(video.currentTime) + " / " + formatSeconds(video.duration);
    }
    else {
       endTime.textContent = currentFrameDisplay.textContent + " / " + totalFramesDisplay.textContent;
    }
}

// Convert video time into a horizontal position
function updatePlayhead() {

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
        return;
    }

    const progress = video.currentTime / video.duration;

    const timelineWidth = timeline.clientWidth;

    view();

    playhead.style.left =
        `${progress * timelineWidth}px`;

    // Update annotation visibility
    updateKeyframeVisibility();

    // Update frame display
    if (Number.isFinite(Number(fps))) {
        currentFrameDisplay.textContent =
            Math.floor(video.currentTime * Number(fps));
    }

}
/*
function updateFrameDisplay(now, metadata) {
    currentFrameDisplay.textContent = Math.round(metadata.mediaTime * fps);
    //console.log(metadata.mediaTime, fps);
    video.requestVideoFrameCallback(updateFrameDisplay);
}
*/

function addKeyframe(){
    current
}


function seekVideo(e) {
    const rect = timeline.getBoundingClientRect();
    let x = e.clientX - rect.left;
    x = Math.max(0, Math.min(x, rect.width));
    const progress = x / rect.width;
    seekToTime(progress * video.duration);

    updatePlayhead();
}

function seekToTime(time) {
    if (!Number.isFinite(time) || !Number.isFinite(video.duration)) {
        return;
    }
    video.currentTime = Math.max(0, Math.min(time, video.duration));
    updatePlayhead();
}

// Update playhead while video plays
//video.addEventListener("timeupdate", updatePlayhead);

if ("requestVideoFrameCallback" in video) {
    function onVideoFrame() {
        updatePlayhead();
        video.requestVideoFrameCallback(onVideoFrame);
    }

    video.requestVideoFrameCallback(onVideoFrame);
} else {
    video.addEventListener("timeupdate", updatePlayhead);
}


// Begin dragging
timeline.addEventListener("mousedown", (e) => {
    isDragging = true;
    seekVideo(e);
});

// Drag playhead
document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    seekVideo(e);
});


// Stop dragging
document.addEventListener("mouseup", () => {
    isDragging = false;
});

document.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;

    // Shift + arrows jump between keyframes; plain arrows step one frame.
    if (e.shiftKey) {
        e.preventDefault();
        jumpToKeyframe(e.key === "ArrowRight" ? "next" : "previous");
        return;
    }

    // Preserve the original frame-by-frame stepping behavior.
    if (!Number.isFinite(Number(fps)) || Number(fps) <= 0) return;
    e.preventDefault();
    const direction = e.key === "ArrowRight" ? 1 : -1;
    seekToTime(video.currentTime + direction / Number(fps));
});

document.getElementById("switchTimelineDisplayMode").addEventListener("click", async function() {
    currentView.textContent = !isSeconds ? "Display Frames" : "Display Seconds";
    isSeconds = !isSeconds;
    view();
    console.log("was clicked" + isSeconds);
});



// Jump to the closest keyframe strictly before or after the playhead.
function jumpToKeyframe(direction) {
    if (!layers.length || !Number.isFinite(video.currentTime)) {
        return;
    }

    const currentTime = video.currentTime;
    const epsilon = 0.001;
    const candidates = layers
        .map(layer => layer.keyFrameStart)
        .filter(time => Number.isFinite(time) &&
            (direction === "previous"
                ? time < currentTime - epsilon
                : time > currentTime + epsilon))
        .sort((a, b) => direction === "previous" ? b - a : a - b);

    if (candidates.length) {
        seekToTime(candidates[0]);
    }
}

document.getElementById("jumpNext").addEventListener("click", function() {
    jumpToKeyframe("previous");
});

document.getElementById("jumpPrev").addEventListener("click", function() {
    jumpToKeyframe("next");
});

function updateKeyframeMarkers() {

    document.querySelectorAll(".keyframe-marker")
        .forEach(marker => marker.remove());

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
        return;
    }

    layers.forEach(layer => {

        const marker = document.createElement("div");

        marker.className = "keyframe-marker" + (currentLayer && currentLayer.id === layer.id ? " active" : "");

        const progress =
            layer.keyFrameStart / video.duration;

        marker.style.left = `${progress * 100}%`;

        marker.title =
            `Keyframe at ${formatSeconds(layer.keyFrameStart)}`;

        marker.addEventListener("click", function(event) {

            event.stopPropagation();

            seekToTime(layer.keyFrameStart);

            selectLayer(layer.id);
            updateKeyframeMarkers();

        });

        timeline.appendChild(marker);

    });

}