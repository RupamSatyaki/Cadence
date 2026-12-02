import ultimate365Tracker from './ultimate365Tracker.json';
import { TrackerRoutine } from '../types/tracker';
import dailyWorkout from './dailyWorkout.json';
import pythonRoadmapTracker from './pythonRoadmapTracker.json';
// import hydrationAndCardio from './hydrationAndCardio.json';
// import pythonRoadmap from './pythonRoadmap.json';
// import aptitudePrep from './aptitudePrep.json';
// import readingAndMindset from './readingAndMindset.json';
// import fullstackSprint from './fullstackSprint.json';

export const ALL_TRACKERS: TrackerRoutine[] = [
    ultimate365Tracker as TrackerRoutine,
    dailyWorkout as TrackerRoutine,
    pythonRoadmapTracker as TrackerRoutine,
    // hydrationAndCardio as TrackerRoutine,
    // pythonRoadmap as TrackerRoutine,
    // aptitudePrep as TrackerRoutine,
    // readingAndMindset as TrackerRoutine,
    // fullstackSprint as TrackerRoutine,
];