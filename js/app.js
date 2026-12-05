
// Check whether the browser supports the required APIs.

window.addEventListener("load", function() {

    console.log("Video Annotator loaded.");

    if (!window.MediaRecorder) {

        alert("Your browser does not support video recording.");

    }

    if (!HTMLCanvasElement.prototype.captureStream) {

        alert("Your browser does not support canvas video capture.");

    }

});
