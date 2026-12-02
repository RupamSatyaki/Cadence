export interface PythonMCQ {
    id: string;
    dayNumber: number; // Used for cumulative previous-day spaced-repetition mixing
    topicTag: string;
    question: string;
    codeSnippet?: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
}

export interface PythonCodingChallenge {
    id: string;
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    problemStatement: string;
    exampleInput: string;
    exampleOutput: string;
    constraints: string[];
    starterCode: string;
    referenceSolution: string;
    expectedComplexity: string;
}

export type PythonCoursePhase =
    | 'Phase 1: Fundamentals'
    | 'Phase 2: Data Structures'
    | 'Phase 3: OOP & Modular'
    | 'Phase 4: Files, APIs & Testing';

export interface PythonDayModule {
    day: number; // 1 to 28 (4 Weeks, 7 Days per Phase)
    phase: PythonCoursePhase;
    topicTitle: string;
    summary: string;
    youtubeVideoId: string; // Embeddable YouTube video ID
    youtubeChannel: string;
    durationLabel: string;
    keyTakeaways: string[];
    mcqs: PythonMCQ[]; // Mixed with previous days (1..day-1) up to 20 MCQs at runtime
    codingChallenge: PythonCodingChallenge;
}