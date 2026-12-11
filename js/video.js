const video = document.getElementById("video");

//input handling
const dropzone = document.getElementById("dropzone");
const dropzoneMsg = document.querySelector("#dropzone p");
const dropzoneInput = document.getElementById("dropzoneInput");
const inputFilename = document.getElementById("inputFilename");
const playLabel = document.getElementById("playButton");
let targetVideo; //we now have our video at the end.
let fps;
//video specifics

const totalFramesDisplay = document.getElementById("totalFrames");
const videoFrameRate = document.getElementById("frameRate");

// IMPORT VIDEO
let mediainfo;

async function initMediaInfo() {
    mediainfo = await window.MediaInfo.default();
    console.log("MediaInfo initialized!");
    return mediainfo;
}

//essentially an on ready function
document.addEventListener("DOMContentLoaded", () => {
    video.removeAttribute('controls');  //removes built in player and audio controls so we can implement our own.
});

//for if they click on it instead of drag
dropzone.addEventListener('click', (e) => {
    dropzoneInput.click();
    dropzoneInput.onchange = (e) => {
        upload(e.target.files[0]);
    }
});

dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
});

dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    if (e.dataTransfer.items[0].kind !== "file") {
        dropzoneMsg.textContent = "Error: Not a file.";
        throw new Error("Not a file");
    }

    if (e.dataTransfer.items.length > 1){
        dropzoneMsg.textContent = "Error: Multiple Files. Please only upload one at a time.";
        throw new Error("Multiple files selected.");
    }
    
    const filesArray = [...e.dataTransfer.files];

    const isFile = await new Promise((resolve) => {
        const fr = new FileReader();
        fr.onprogress = (e) => {
            if (e.loaded > 50) {
                fr.abort();
                resolve(true);
            }
        } 
        fr.onload =() => { resolve(true); }
        fr.onerror = () => { resolve(false); }
        fr.readAsArrayBuffer(e.dataTransfer.files[0]);
});

    if (!isFile) {
        dropzoneMsg.textContent = "Error: Not a file.";
        throw new Error("Couldn't read file folder.");
    }

    if(!filesArray[0].type.startsWith('video/')) {  //kick out anyone who's not a video 
        dropzoneMsg.textContent = "Not a video file.";
        throw new Error("Not a video file.");
    }
    upload(filesArray[0]);
});

video.addEventListener("loadedmetadata", function() {
    console.log("Video metadata loaded!");
    if (!videoContainer.classList.contains("has-video")) {
    videoContainer.classList.add("has-video");
}
    console.log("Duration:", video.duration);
    console.log("Width:", video.videoWidth);
    console.log("Height:", video.videoHeight);
});

/*
(video.addEventListener("canplay", function() {
console.log("Video is ready to play!");
});
*/

video.addEventListener("error", function() {
    console.error("Video loading error:", video.error);
});

async function upload(file) {

    if(!mediainfo){
       await initMediaInfo();
    }

    console.log("Imported:", file);
    //vid gets turned to URL
    const videoURL = URL.createObjectURL(file);
    video.src = videoURL;
    video.load();
    targetVideo = file;
    window.originalVideoFile = file;
    try {
        // Initialize MediaInfo.js
        const result = await mediainfo.analyzeData(
            file.size,
            async (chunkSize, offset) => {
                const buffer = await file
                    .slice(offset, offset + chunkSize)
                    .arrayBuffer();

                return new Uint8Array(buffer);
            }
        );

        // Find the video track
        const videoTrack = result.media.track.find(
            track => track["@type"] === "Video"
        );

        if (!videoTrack) {
            throw new Error("No video track found.");
        }

        // Extract video information
        fps = videoTrack.FrameRate;
        const totalFrames = videoTrack.FrameCount;

        console.log("Framerate:", fps);
        console.log("Total frames:", totalFrames);

        // Update HTML displays
        videoFrameRate.textContent = fps ?? "Unknown";
        totalFramesDisplay.textContent = totalFrames ?? "Unknown";
        frameRate = fps;
        mediainfo.close();

      

    } catch (error) {
        console.error("MediaInfo analysis failed:", error);
        videoFrameRate.textContent = "Unknown";
        totalFramesDisplay.textContent = "Unknown";
    }
    inputFilename.textContent = file.name;
    dropzoneMsg.textContent = file.name + "\nready for editing!";
    console.log(file.name + " now ready for editing!");
}

document.getElementById("playButton").addEventListener("click", async function() {
    if (video.paused) {
        try {
            await video.play();
            playLabel.textContent = "Pause";
            console.log("Video playing!");
        } catch (error) {
            console.error("Playback failed:", error);
        }
    } else {
        video.pause();
        playLabel.textContent = "Play";
    }
});

video.addEventListener("pause", function() {

    playLabel.textContent = "Play";

});

video.addEventListener("playing", function() {

    playLabel.textContent = "Pause";

});
