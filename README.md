# CISC 4900 Final Project — Annotation Software Suite

An in-browser html suite designed to streamline the process of **annotating video and animation content**, with an emphasis on **pre-production, review, and quick edits**
The goal of this project was to create a lightweight, easy-to-use tool for making notes and visual annotations directly on video content without requiring a full-featured video editing suite.

## Features
- **Video Import & Playback**
  - Import video files
  - Play, pause, and navigate through video
  - Frame/time-based seeking
  - Onionskinning

- **Video Export**
  - Export annotated videos
  - Preserve annotations and edits

- **Refined Seeking**
  - Frame-by-frame seeking

- **Text Annotations**
  - Add text directly to video frames

- **Pen Tool**
  - Draw directly over video frames

**Languages**
- JS, CSS, & HTML

**Libraries**
- MediaRecorder used for Export. 
- Coloris.js used for color picker.
	https://coloris.js.org/
- MediaInfo.js used for handling import in order to fetch relevant metadata like framerate.
	https://mediainfo.js.org/

## Development Roadmap

- [X] Import and file playback
- [X] Video export
- [X] Refine seeking
- [X] Add text annotations
- [X] Add pen tool annotations
- [X] Add Onionskinning

## Project Status

**Complete**

This project was developed as part of the **CISC 4900 Final Project**.

## Goals

The primary goal was to create a simple and efficient annotation workflow for animation and video pre-production. The application should make it easy to:

1. Import existing video content
2. Navigate through footage quickly
3. Add visual and written notes
4. Make quick edits and annotations
5. Export the resulting work

## Considerations
Since this program has been switched over to a web-application, it would now be possible to host the functionality onto a website, allowing users to visit and use it as intented. 

This of course, brings about the possibility for advertisement, data collection, cookies and more. 
In this use case I'm obviously not doing such things, however these would quickly become issues that need to be addressed if such a thing were to occur. 

