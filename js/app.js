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
// Initialize Coloris
/*Coloris({
    theme: 'default',
    themeMode: 'dark',
    alpha: false,
    format: 'hex',
    margin: 5
});
*/
Coloris({
    el: '#drawColor',
    inline: true,
    parent: '.color-picker-container',
    theme: 'large',
    alpha: true,
    format: 'hex',
    themeMode: 'dark',
    defaultColor: '#ff0000'
});
Coloris({
    el: '#drawColor',
    onChange: (color) => {
        // Update the input value
        document.getElementById("drawColor").value = color;
    }
});