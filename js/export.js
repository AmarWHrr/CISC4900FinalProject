
/*
 * Export source video with annotation/keyframe layers composited over it.
 * Browser-side MediaRecorder re-encode; not lossless or container-preserving.
 */
(() => {
    const exportButton = document.getElementById("exportButton");
    const exportStatus = document.getElementById("exportStatus");
    if (!exportButton) return;

    function getOriginalFile() {
        // Preferred explicit reference, with compatibility fallback.
        if (window.originalVideoFile instanceof File) {
            return window.originalVideoFile;
        }

        if (typeof targetVideo !== "undefined" && targetVideo instanceof File) {
            return targetVideo;
        }

        return null;
    }

    const waitFor = (eventName, media) => new Promise((resolve, reject) => {
        const onEvent = () => {
            cleanup();
            resolve();
        };

        const onError = () => {
            cleanup();
            reject(media.error || new Error(`Media ${eventName} failed`));
        };

        const cleanup = () => {
            media.removeEventListener(eventName, onEvent);
            media.removeEventListener("error", onError);
        };

        media.addEventListener(eventName, onEvent, { once: true });
        media.addEventListener("error", onError, { once: true });
    });

    function chooseRecorderType(inputType) {
        const candidates = [];

        if (inputType && MediaRecorder.isTypeSupported(inputType)) {
            candidates.push(inputType);
        }

        candidates.push(
            "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
            "video/mp4",
            "video/webm;codecs=vp9,opus",
            "video/webm;codecs=vp8,opus",
            "video/webm"
        );

        return candidates.find(type => MediaRecorder.isTypeSupported(type)) || "";
    }

    function extensionForMime(mime) {
        if (/mp4/i.test(mime)) return "mp4";
        if (/quicktime/i.test(mime)) return "mov";
        if (/ogg/i.test(mime)) return "ogv";
        return "webm";
    }

    function outputBaseName(file) {
        const name =
            file?.name ||
            document.getElementById("inputFilename")?.textContent ||
            "video";

        return name.replace(/\.[^.]+$/, "") + "_output";
    }

    function paintComposite(ctx, canvas, mediaTime) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        if (Array.isArray(layers)) {
            for (const layer of layers) {
                if (
                    !layer?.canvas ||
                    mediaTime < layer.keyFrameStart ||
                    mediaTime >= layer.keyFrameEnd
                ) {
                    continue;
                }

                const opacity = Number.isFinite(Number(layer.opacity))
                    ? Math.max(0, Math.min(1, Number(layer.opacity)))
                    : 1;

                if (opacity <= 0) continue;

                ctx.globalAlpha = opacity;
                ctx.drawImage(
                    layer.canvas,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );
            }
        }

        ctx.globalAlpha = 1;
    }

    async function exportVideo() {
        if (
            !window.MediaRecorder ||
            !HTMLCanvasElement.prototype.captureStream
        ) {
            throw new Error(
                "This browser does not support canvas video recording (MediaRecorder/captureStream)."
            );
        }

        if (
            !video.videoWidth ||
            !video.videoHeight ||
            !Number.isFinite(video.duration)
        ) {
            throw new Error(
                "Load a video and wait for its metadata before exporting."
            );
        }

        // Resolve the original locally uploaded File.
        const originalFile = getOriginalFile();

        if (!originalFile) {
            throw new Error(
                "Original uploaded video file is unavailable. Please upload it again."
            );
        }

        const sourceWasPlaying = !video.paused;
        video.pause();

        const width = video.videoWidth;
        const height = video.videoHeight;

        const sourceFps = Number(fps);
        const captureFps =
            Number.isFinite(sourceFps) && sourceFps > 0
                ? sourceFps
                : 30;

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d", { alpha: false });

        if (!ctx) {
            throw new Error("Could not create export canvas context.");
        }

        let canvasStream;
        let canvasTrack;

        try {
            canvasStream = canvas.captureStream(0);
            canvasTrack = canvasStream.getVideoTracks()[0];

            if (
                !canvasTrack ||
                typeof canvasTrack.requestFrame !== "function"
            ) {
                canvasStream.getTracks().forEach(track => track.stop());

                canvasStream = canvas.captureStream(captureFps);
                canvasTrack = canvasStream.getVideoTracks()[0];
            }
        } catch (_) {
            canvasStream = canvas.captureStream(captureFps);
            canvasTrack = canvasStream.getVideoTracks()[0];
        }

        const outputTracks = [...canvasStream.getVideoTracks()];
        let sourceStream = null;

        const captureSource =
            video.captureStream || video.mozCaptureStream;

        if (captureSource) {
            try {
                sourceStream = captureSource.call(video);
                outputTracks.push(...sourceStream.getAudioTracks());
            } catch (err) {
                console.warn(
                    "Could not capture source audio; exporting without audio.",
                    err
                );
            }
        }

        const combinedStream = new MediaStream(outputTracks);

        const requestedMime = chooseRecorderType(originalFile.type || "");
        const recorderOptions = {};

        if (requestedMime) {
            recorderOptions.mimeType = requestedMime;
        }

        recorderOptions.videoBitsPerSecond = Math.max(
            5_000_000,
            Math.min(
                40_000_000,
                width * height * captureFps * 0.12
            )
        );

        let recorder;

        try {
            recorder = new MediaRecorder(
                combinedStream,
                recorderOptions
            );
        } catch (err) {
            combinedStream.getTracks().forEach(track => track.stop());

            throw new Error(
                `Could not initialize recording: ${err.message}`
            );
        }

        const chunks = [];

        recorder.addEventListener("dataavailable", event => {
            if (event.data && event.data.size) {
                chunks.push(event.data);
            }
        });

        const recordingFinished = new Promise((resolve, reject) => {
            recorder.addEventListener("stop", resolve, { once: true });

            recorder.addEventListener(
                "error",
                event => reject(
                    event.error || new Error("Recording failed.")
                ),
                { once: true }
            );
        });

        let frameCallbackId = null;
        let rafId = null;
        let stopped = false;

        const paintAndRequest = mediaTime => {
            paintComposite(
                ctx,
                canvas,
                Number.isFinite(mediaTime)
                    ? mediaTime
                    : video.currentTime
            );

            if (
                canvasTrack &&
                typeof canvasTrack.requestFrame === "function"
            ) {
                canvasTrack.requestFrame();
            }
        };

        const onVideoFrame = (_now, metadata) => {
            if (stopped) return;

            paintAndRequest(metadata.mediaTime);
            frameCallbackId =
                video.requestVideoFrameCallback(onVideoFrame);
        };

        const onAnimationFrame = () => {
            if (stopped) return;

            paintAndRequest(video.currentTime);
            rafId = requestAnimationFrame(onAnimationFrame);
        };

        try {
            video.currentTime = 0;

            if (video.readyState < 2) {
                await waitFor("loadeddata", video);
            }

            paintAndRequest(0);
            recorder.start(250);

            if (
                typeof video.requestVideoFrameCallback === "function"
            ) {
                frameCallbackId =
                    video.requestVideoFrameCallback(onVideoFrame);
            } else {
                rafId = requestAnimationFrame(onAnimationFrame);
            }

            await video.play();

            if (exportStatus) {
                exportStatus.textContent =
                    "Exporting… keep this tab open until download begins.";
            }

            await waitFor("ended", video);

            paintAndRequest(video.duration);
            stopped = true;

            if (
                frameCallbackId !== null &&
                video.cancelVideoFrameCallback
            ) {
                video.cancelVideoFrameCallback(frameCallbackId);
            }

            if (rafId !== null) {
                cancelAnimationFrame(rafId);
            }

            recorder.stop();
            await recordingFinished;
        } catch (err) {
            stopped = true;

            if (
                frameCallbackId !== null &&
                video.cancelVideoFrameCallback
            ) {
                video.cancelVideoFrameCallback(frameCallbackId);
            }

            if (rafId !== null) {
                cancelAnimationFrame(rafId);
            }

            if (recorder.state !== "inactive") {
                recorder.stop();
            }

            combinedStream.getTracks().forEach(track => track.stop());

            if (sourceStream) {
                sourceStream.getTracks().forEach(track => track.stop());
            }

            throw err;
        }

        combinedStream.getTracks().forEach(track => track.stop());

        if (sourceStream) {
            sourceStream.getTracks().forEach(track => track.stop());
        }

        video.pause();
        video.currentTime = 0;

        const actualMime =
            recorder.mimeType || requestedMime || "video/webm";

        const blob = new Blob(chunks, { type: actualMime });

        if (!blob.size) {
            throw new Error("The recorder produced an empty file.");
        }

        const extension = extensionForMime(actualMime);
        const downloadUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download =
            `${outputBaseName(originalFile)}.${extension}`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(downloadUrl), 60_000);

        const inputExt =
            (originalFile.name.match(/\.([^.]+)$/)?.[1] || "")
                .toLowerCase();

        const outputExt = extension.toLowerCase();

        const typeNote =
            inputExt && inputExt !== outputExt
                ? ` Browser cannot record as .${inputExt}; exported as .${outputExt} instead.`
                : "";

        if (exportStatus) {
            exportStatus.textContent =
                `Export complete (${width}×${height}, nominal ${captureFps} fps).${typeNote}`;
        }

        if (sourceWasPlaying) {
            video.currentTime = 0;
        }
    }

    exportButton.addEventListener("click", async () => {
        exportButton.disabled = true;

        if (exportStatus) {
            exportStatus.textContent = "Preparing export…";
        }

        try {
            await exportVideo();
        } catch (error) {
            console.error("Export failed:", error);

            if (exportStatus) {
                exportStatus.textContent =
                    `Export failed: ${error.message}`;
            }
        } finally {
            exportButton.disabled = false;
        }
    });
})();
