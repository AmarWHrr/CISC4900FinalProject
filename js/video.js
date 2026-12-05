
// Get the HTML elements we need
const video = document.getElementById("video");
const videoInput = document.getElementById("videoInput");


// IMPORT VIDEO
// When the user selects a file, load it into the video player.
videoInput.addEventListener("change", function(event) {

    const file = event.target.files[0];
    if (!file) return;

    // Create a temporary local URL for the selected video
    const videoURL = URL.createObjectURL(file);

    video.src = videoURL;
    video.load();

});


// PLAY / PAUSE
// Allows the user to control video playback.
document.getElementById("playButton").addEventListener("click", function() {

    if (video.paused) {
        video.play();
    } else {
        video.pause();
    }

});


// DISPLAY VIDEO TIME
// Updates the current playback time.

video.addEventListener("timeupdate", function() {

    const current = video.currentTime;
    const duration = video.duration || 0;

    document.getElementById("timeDisplay").textContent =
        formatTime(current) + " / " + formatTime(duration);

});


// Convert seconds into minutes and seconds #Change this such that you can decide between frames or seconds, 
// display framerate
function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = Math.floor(seconds % 60);

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );

}


// Set default trimming values when video loads.
video.addEventListener("loadedmetadata", function() {

    document.getElementById("startTime").value = 0;

    document.getElementById("endTime").value = video.duration;

});
