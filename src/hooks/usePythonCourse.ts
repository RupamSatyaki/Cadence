import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import python30DayCourse from '../data/python30DayCourse.json';
import { PythonDayModule } from '../types/pythonCourse';
import { PythonDayProgress } from '../components/python/PythonCourseModal';
import { TrackerRoutine } from '../types/tracker';
import { reconcileRoutineWithTemplate } from './useTrackerState';

const STORAGE_PYTHON_COURSE_KEY = '@cadence_python_course_v1';
// In src/hooks/usePythonCourse.ts:
export const PYTHON_CURRICULUM = (
    python30DayCourse as PythonDayModule[]
).slice(0, 28);

interface SyncDeps {
    allTrackersCombined: TrackerRoutine[];
    selectedTrackerId: string | null;
    activeTrackerDate: string;
    todayKey: string;
    setHistoryByTracker: React.Dispatch<
        React.SetStateAction<Record<string, Record<string, TrackerRoutine>>>
    >;
}

export const usePythonCourse = ({
    allTrackersCombined,
    selectedTrackerId,
    activeTrackerDate,
    todayKey,
    setHistoryByTracker,
}: SyncDeps) => {
    const [pythonCourseOpen, setPythonCourseOpen] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const [pythonProgressByDay, setPythonProgressByDay] = useState<
        Record<number, PythonDayProgress>
    >({});

    useEffect(() => {
        const load = async () => {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_PYTHON_COURSE_KEY);
                if (raw) {
                    setPythonProgressByDay(JSON.parse(raw));
                }
            } catch (e) {
                console.warn('Failed to load Python course progress:', e);
            } finally {
                setIsLoaded(true);
            }
        };
        load();
    }, []);

    useEffect(() => {
        if (!isLoaded) return;
        AsyncStorage.setItem(
            STORAGE_PYTHON_COURSE_KEY,
            JSON.stringify(pythonProgressByDay)
        ).catch(() => { });
    }, [pythonProgressByDay, isLoaded]);

    const handleSavePythonDayProgress = useCallback(
        (dayNum: number, nextProgress: PythonDayProgress) => {
            setPythonProgressByDay((prev) => ({
                ...prev,
                [dayNum]: nextProgress,
            }));

            const targetDate =
                selectedTrackerId === 'python-roadmap' ||
                    selectedTrackerId === 'ultimate-365-life-mastery'
                    ? activeTrackerDate
                    : todayKey;

            const pyTemplate = allTrackersCombined.find(
                (t) => t.id === 'python-roadmap'
            );

            if (pyTemplate) {
                const codingOptionId =
                    nextProgress.codingScore === 25
                        ? 'code-optimal'
                        : nextProgress.codingScore === 18
                            ? 'code-brute'
                            : nextProgress.codingScore === 10
                                ? 'code-partial'
                                : undefined;

                const phaseTaskId =
                    dayNum <= 7
                        ? 'py-p1-topic-select'
                        : dayNum <= 14
                            ? 'py-p2-topic-select'
                            : 'py-p3-topic-select';

                setHistoryByTracker((prev) => {
                    const trackerMap = prev['python-roadmap'] || {};
                    const currentRoutine = reconcileRoutineWithTemplate(
                        trackerMap[targetDate],
                        pyTemplate
                    );

                    const syncedTasks = currentRoutine.tasks.map((task) => {
                        if (task.id === phaseTaskId && nextProgress.videoWatched) {
                            const firstOpt = task.options?.[0];
                            return {
                                ...task,
                                selectedOptionId: task.selectedOptionId || firstOpt?.id,
                                current: 1,
                            };
                        }
                        if (task.id === 'py-daily-mcq-score') {
                            return {
                                ...task,
                                current: Math.min(task.target, nextProgress.mcqScoreCount),
                            };
                        }
                        if (task.id === 'py-daily-coding-status' && codingOptionId) {
                            return {
                                ...task,
                                selectedOptionId: codingOptionId,
                                current: 1,
                            };
                        }
                        return task;
                    });

                    return {
                        ...prev,
                        ['python-roadmap']: {
                            ...trackerMap,
                            [targetDate]: {
                                ...currentRoutine,
                                tasks: syncedTasks,
                            },
                        },
                    };
                });
            }

            // Sync summary into ultimate-365-life-mastery if present
            const u365Template = allTrackersCombined.find(
                (t) => t.id === 'ultimate-365-life-mastery'
            );
            const modInfo = PYTHON_CURRICULUM.find((m) => m.day === dayNum);
            if (u365Template && modInfo && nextProgress.videoWatched) {
                setHistoryByTracker((prev) => {
                    const u365Map = prev['ultimate-365-life-mastery'] || {};
                    const u365Routine = reconcileRoutineWithTemplate(
                        u365Map[targetDate],
                        u365Template
                    );
                    const updatedU365Tasks = u365Routine.tasks.map((t) => {
                        if (t.id === 'u365-topic-code-summary') {
                            return {
                                ...t,
                                userText: `Day ${dayNum}: ${modInfo.topicTitle} (${nextProgress.mcqScoreCount} MCQs + Code ${nextProgress.codingScore}/25 pts)`,
                                current: 1,
                            };
                        }
                        return t;
                    });
                    return {
                        ...prev,
                        ['ultimate-365-life-mastery']: {
                            ...u365Map,
                            [targetDate]: {
                                ...u365Routine,
                                tasks: updatedU365Tasks,
                            },
                        },
                    };
                });
            }
        },
        [
            allTrackersCombined,
            selectedTrackerId,
            activeTrackerDate,
            todayKey,
            setHistoryByTracker,
        ]
    );

    return {
        pythonCourseOpen,
        setPythonCourseOpen,
        pythonProgressByDay,
        handleSavePythonDayProgress,
    };
};