import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALL_TRACKERS } from '../data';
import { ExpenseEntry, TrackerRoutine, TrackerTask } from '../types/tracker';
import { getPreviousDateKey } from './useScoring';

const STORAGE_JOINED_KEY = '@cadence_joined_tracker_ids_v1';
const STORAGE_HISTORY_KEY = '@cadence_tracker_history_v1';
const STORAGE_CUSTOM_TRACKERS_KEY = '@cadence_custom_trackers_v1';

export const cloneSingleTracker = (template: TrackerRoutine): TrackerRoutine =>
    JSON.parse(JSON.stringify(template));

export const reconcileRoutineWithTemplate = (
    savedRoutine: TrackerRoutine | undefined,
    latestTemplate: TrackerRoutine
): TrackerRoutine => {
    if (!savedRoutine) {
        return cloneSingleTracker(latestTemplate);
    }

    const deprecatedSet = new Set(latestTemplate.deprecatedTaskIds || []);
    const savedTasksById = new Map(
        savedRoutine.tasks
            .filter((t) => !deprecatedSet.has(t.id))
            .map((t) => [t.id, t])
    );

    const mergedTasks = latestTemplate.tasks
        .filter((templateTask) => !deprecatedSet.has(templateTask.id))
        .map((templateTask) => {
            const existingUserTask = savedTasksById.get(templateTask.id);
            if (!existingUserTask) {
                return JSON.parse(JSON.stringify(templateTask));
            }

            const mergedSubMetrics = templateTask.subMetrics
                ? templateTask.subMetrics.map((tm) => {
                    const prevM = existingUserTask.subMetrics?.find(
                        (m) => m.id === tm.id
                    );
                    return prevM ? { ...tm, minutes: prevM.minutes } : { ...tm };
                })
                : undefined;

            return {
                ...JSON.parse(JSON.stringify(templateTask)),
                current: existingUserTask.current ?? 0,
                selectedOptionId: existingUserTask.selectedOptionId,
                userText: existingUserTask.userText,
                entries: existingUserTask.entries || templateTask.entries || [],
                startTime: existingUserTask.startTime ?? templateTask.startTime,
                endTime: existingUserTask.endTime ?? templateTask.endTime,
                subMetrics: mergedSubMetrics,
                primaryFocusApp:
                    existingUserTask.primaryFocusApp ?? templateTask.primaryFocusApp,
            };
        });

    return {
        ...JSON.parse(JSON.stringify(latestTemplate)),
        tasks: mergedTasks,
    };
};

export const useTrackerState = (
    todayKey: string,
    getRoutineStats: (r: TrackerRoutine) => {
        points: number;
        percent: number;
        completedTasks: number;
        band: string;
    }
) => {
    const [isHydrated, setIsHydrated] = useState(false);
    const [customTrackers, setCustomTrackers] = useState<TrackerRoutine[]>([]);
    const [joinedTrackerIds, setJoinedTrackerIds] = useState<string[]>([]);
    const [selectedTrackerId, setSelectedTrackerId] = useState<string | null>(null);
    const [selectedDateByTracker, setSelectedDateByTracker] = useState<
        Record<string, string>
    >({});
    const [historyByTracker, setHistoryByTracker] = useState<
        Record<string, Record<string, TrackerRoutine>>
    >({});

    const allTrackersCombined = useMemo(
        () => [...customTrackers, ...ALL_TRACKERS],
        [customTrackers]
    );

    // Hydrate from AsyncStorage
    useEffect(() => {
        const hydrate = async () => {
            try {
                const [savedIdsJson, savedHistoryJson, savedCustomJson] =
                    await Promise.all([
                        AsyncStorage.getItem(STORAGE_JOINED_KEY),
                        AsyncStorage.getItem(STORAGE_HISTORY_KEY),
                        AsyncStorage.getItem(STORAGE_CUSTOM_TRACKERS_KEY),
                    ]);

                const loadedCustom: TrackerRoutine[] = savedCustomJson
                    ? JSON.parse(savedCustomJson)
                    : [];
                setCustomTrackers(loadedCustom);

                const combined = [...loadedCustom, ...ALL_TRACKERS];

                if (savedIdsJson) {
                    setJoinedTrackerIds(JSON.parse(savedIdsJson));
                }

                if (savedHistoryJson) {
                    const parsed: Record<
                        string,
                        Record<string, TrackerRoutine>
                    > = JSON.parse(savedHistoryJson);
                    const reconciled: Record<string, Record<string, TrackerRoutine>> = {};

                    Object.entries(parsed).forEach(([trackerId, datesMap]) => {
                        const latestTemplate = combined.find((t) => t.id === trackerId);
                        if (!latestTemplate) {
                            reconciled[trackerId] = datesMap;
                            return;
                        }
                        reconciled[trackerId] = {};
                        Object.entries(datesMap).forEach(([dateKey, savedRoutine]) => {
                            reconciled[trackerId][dateKey] = reconcileRoutineWithTemplate(
                                savedRoutine,
                                latestTemplate
                            );
                        });
                    });

                    setHistoryByTracker(reconciled);
                }
            } catch (e) {
                console.warn('Failed to hydrate tracker state:', e);
            } finally {
                setIsHydrated(true);
            }
        };
        hydrate();
    }, []);

    // Persist changes
    useEffect(() => {
        if (!isHydrated) return;
        AsyncStorage.setItem(
            STORAGE_JOINED_KEY,
            JSON.stringify(joinedTrackerIds)
        ).catch(() => { });
    }, [joinedTrackerIds, isHydrated]);

    useEffect(() => {
        if (!isHydrated) return;
        AsyncStorage.setItem(
            STORAGE_HISTORY_KEY,
            JSON.stringify(historyByTracker)
        ).catch(() => { });
    }, [historyByTracker, isHydrated]);

    useEffect(() => {
        if (!isHydrated) return;
        AsyncStorage.setItem(
            STORAGE_CUSTOM_TRACKERS_KEY,
            JSON.stringify(customTrackers)
        ).catch(() => { });
    }, [customTrackers, isHydrated]);

    const handleJoinTracker = useCallback(
        (trackerId: string) => {
            const template = allTrackersCombined.find((t) => t.id === trackerId);
            if (!template) return;

            setJoinedTrackerIds((prev) =>
                prev.includes(trackerId) ? prev : [trackerId, ...prev]
            );

            setHistoryByTracker((prev) => {
                const existingMap = prev[trackerId] || {};
                return {
                    ...prev,
                    [trackerId]: {
                        ...existingMap,
                        [todayKey]: reconcileRoutineWithTemplate(
                            existingMap[todayKey],
                            template
                        ),
                    },
                };
            });
        },
        [allTrackersCombined, todayKey]
    );

    // Create OR Update a Custom Tracker & reconcile existing history safely
    const handleSaveOrUpdateCustomTracker = useCallback(
        (routine: TrackerRoutine) => {
            setCustomTrackers((prev) => {
                const exists = prev.some((t) => t.id === routine.id);
                return exists
                    ? prev.map((t) => (t.id === routine.id ? routine : t))
                    : [routine, ...prev];
            });

            setJoinedTrackerIds((prev) =>
                prev.includes(routine.id) ? prev : [routine.id, ...prev]
            );

            setHistoryByTracker((prev) => {
                const trackerMap = prev[routine.id] || {};
                const updatedMap: Record<string, TrackerRoutine> = {};
                Object.entries(trackerMap).forEach(([dKey, saved]) => {
                    updatedMap[dKey] = reconcileRoutineWithTemplate(saved, routine);
                });
                if (!updatedMap[todayKey]) {
                    updatedMap[todayKey] = cloneSingleTracker(routine);
                }
                return {
                    ...prev,
                    [routine.id]: updatedMap,
                };
            });
        },
        [todayKey]
    );

    const handleLeaveTracker = useCallback(
        (trackerId: string) => {
            setJoinedTrackerIds((prev) => prev.filter((id) => id !== trackerId));
            if (selectedTrackerId === trackerId) {
                setSelectedTrackerId(null);
            }
        },
        [selectedTrackerId]
    );

    const getTrackerStreak = useCallback(
        (trackerId: string) => {
            const template = allTrackersCombined.find((t) => t.id === trackerId);
            if (!template) return 0;
            const trackerMap = historyByTracker[trackerId] || {};

            let streak = 0;
            let cursor = todayKey;

            for (let i = 0; i < 365; i++) {
                const saved = trackerMap[cursor];
                if (!saved) {
                    if (cursor === todayKey) {
                        cursor = getPreviousDateKey(cursor);
                        continue;
                    }
                    break;
                }
                const merged = reconcileRoutineWithTemplate(saved, template);
                if (getRoutineStats(merged).percent >= 80) {
                    streak++;
                    cursor = getPreviousDateKey(cursor);
                } else {
                    if (cursor === todayKey) {
                        cursor = getPreviousDateKey(cursor);
                        continue;
                    }
                    break;
                }
            }
            return streak;
        },
        [allTrackersCombined, historyByTracker, todayKey, getRoutineStats]
    );

    const homeJoinedTrackers = useMemo(() => {
        return joinedTrackerIds
            .map((id) => {
                const template = allTrackersCombined.find((t) => t.id === id);
                if (!template) return null;
                return reconcileRoutineWithTemplate(
                    historyByTracker[id]?.[todayKey],
                    template
                );
            })
            .filter((item): item is TrackerRoutine => item !== null);
    }, [joinedTrackerIds, allTrackersCombined, historyByTracker, todayKey]);

    const activeTemplate = useMemo(
        () => allTrackersCombined.find((t) => t.id === selectedTrackerId) || null,
        [allTrackersCombined, selectedTrackerId]
    );

    const activeTrackerDate = selectedTrackerId
        ? selectedDateByTracker[selectedTrackerId] || todayKey
        : todayKey;

    const activeRoutine = useMemo(() => {
        if (!activeTemplate) return null;
        return reconcileRoutineWithTemplate(
            historyByTracker[activeTemplate.id]?.[activeTrackerDate],
            activeTemplate
        );
    }, [activeTemplate, historyByTracker, activeTrackerDate]);

    const activeTrackerReconciledHistory = useMemo(() => {
        if (!activeTemplate) return {};
        const rawMap = historyByTracker[activeTemplate.id] || {};
        const mergedMap: Record<string, TrackerRoutine> = {};
        Object.entries(rawMap).forEach(([dateKey, savedRoutine]) => {
            mergedMap[dateKey] = reconcileRoutineWithTemplate(
                savedRoutine,
                activeTemplate
            );
        });
        return mergedMap;
    }, [activeTemplate, historyByTracker]);

    const handleSelectDateForTracker = useCallback(
        (dateStr: string) => {
            if (!activeTemplate || dateStr > todayKey) return;
            const tid = activeTemplate.id;
            setHistoryByTracker((prev) => {
                const trackerMap = prev[tid] || {};
                if (trackerMap[dateStr]) return prev;
                return {
                    ...prev,
                    [tid]: {
                        ...trackerMap,
                        [dateStr]: cloneSingleTracker(activeTemplate),
                    },
                };
            });
            setSelectedDateByTracker((prev) => ({ ...prev, [tid]: dateStr }));
        },
        [activeTemplate, todayKey]
    );

    const updateActiveTrackerTasks = useCallback(
        (updater: (tasks: TrackerTask[]) => TrackerTask[]) => {
            if (!activeTemplate) return;
            const tid = activeTemplate.id;
            const dateKey = activeTrackerDate;

            setHistoryByTracker((prev) => {
                const trackerMap = prev[tid] || {};
                const reconciledCurrent = reconcileRoutineWithTemplate(
                    trackerMap[dateKey],
                    activeTemplate
                );
                return {
                    ...prev,
                    [tid]: {
                        ...trackerMap,
                        [dateKey]: {
                            ...reconciledCurrent,
                            tasks: updater(reconciledCurrent.tasks),
                        },
                    },
                };
            });
        },
        [activeTemplate, activeTrackerDate]
    );

    const taskActions = useMemo(
        () => ({
            increment: (taskId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId ? { ...t, current: t.current + 1 } : t
                    )
                ),
            decrement: (taskId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId && t.current > 0
                            ? { ...t, current: t.current - 1 }
                            : t
                    )
                ),
            addValue: (taskId: string, amount: number) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId
                            ? { ...t, current: Number((t.current + amount).toFixed(2)) }
                            : t
                    )
                ),
            setExactValue: (taskId: string, exactVal: number) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId ? { ...t, current: Math.max(0, exactVal) } : t
                    )
                ),
            resetSingleTask: (taskId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) => (t.id === taskId ? { ...t, current: 0 } : t))
                ),
            toggle: (taskId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId
                            ? { ...t, current: t.current >= t.target ? 0 : t.target }
                            : t
                    )
                ),
            selectOption: (taskId: string, optionId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId
                            ? { ...t, selectedOptionId: optionId, current: 1 }
                            : t
                    )
                ),
            saveNote: (taskId: string, text: string) => {
                const isValid = text.trim().length >= 2;
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId
                            ? { ...t, userText: text, current: isValid ? 1 : 0 }
                            : t
                    )
                );
            },
            addExpense: (
                taskId: string,
                newEntry: Omit<ExpenseEntry, 'id' | 'timestamp'>
            ) => {
                const timeStr = new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                });
                const entryObj: ExpenseEntry = {
                    ...newEntry,
                    id: `exp-${Date.now()}`,
                    timestamp: timeStr,
                };
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) => {
                        if (t.id !== taskId) return t;
                        const updatedEntries = [entryObj, ...(t.entries || [])];
                        const totalSpent = updatedEntries.reduce((s, e) => s + e.amount, 0);
                        return {
                            ...t,
                            entries: updatedEntries,
                            current: Number(totalSpent.toFixed(2)),
                        };
                    })
                );
            },
            deleteExpense: (taskId: string, entryId: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) => {
                        if (t.id !== taskId) return t;
                        const updatedEntries = (t.entries || []).filter(
                            (e) => e.id !== entryId
                        );
                        const totalSpent = updatedEntries.reduce((s, e) => s + e.amount, 0);
                        return {
                            ...t,
                            entries: updatedEntries,
                            current: Number(totalSpent.toFixed(2)),
                        };
                    })
                ),
            updateTimeRange: (
                taskId: string,
                startTime: string,
                endTime: string,
                computedHours: number
            ) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId
                            ? { ...t, startTime, endTime, current: computedHours }
                            : t
                    )
                ),
            updateScreenMetric: (
                taskId: string,
                metricId: string,
                deltaMinutes: number
            ) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) => {
                        if (t.id !== taskId) return t;
                        const updatedMetrics = (t.subMetrics || []).map((m) =>
                            m.id === metricId
                                ? { ...m, minutes: Math.max(0, m.minutes + deltaMinutes) }
                                : m
                        );
                        const totalMinutes = updatedMetrics.reduce(
                            (s, m) => s + m.minutes,
                            0
                        );
                        return {
                            ...t,
                            subMetrics: updatedMetrics,
                            current: totalMinutes > 0 ? 1 : 0,
                        };
                    })
                ),
            updatePrimaryApp: (taskId: string, appName: string) =>
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        t.id === taskId ? { ...t, primaryFocusApp: appName } : t
                    )
                ),
            quickFillBaselines: () => {
                const baselineIds = new Set([
                    'u365-water',
                    'u365-pushups',
                    'u365-squats',
                    'u365-screen-cutoff',
                ]);
                updateActiveTrackerTasks((tasks) =>
                    tasks.map((t) =>
                        baselineIds.has(t.id) ? { ...t, current: t.target } : t
                    )
                );
            },
        }),
        [updateActiveTrackerTasks]
    );

    const clearCurrentDateData = useCallback(() => {
        if (!activeTemplate) return;
        const tid = activeTemplate.id;
        const dateKey = activeTrackerDate;
        setHistoryByTracker((prev) => ({
            ...prev,
            [tid]: {
                ...(prev[tid] || {}),
                [dateKey]: cloneSingleTracker(activeTemplate),
            },
        }));
    }, [activeTemplate, activeTrackerDate]);

    return {
        isHydrated,
        customTrackers,
        allTrackersCombined,
        joinedTrackerIds,
        selectedTrackerId,
        setSelectedTrackerId,
        selectedDateByTracker,
        setSelectedDateByTracker,
        historyByTracker,
        setHistoryByTracker,
        homeJoinedTrackers,
        activeTemplate,
        activeTrackerDate,
        activeRoutine,
        activeTrackerReconciledHistory,
        handleJoinTracker,
        handleSaveOrUpdateCustomTracker,
        handleLeaveTracker,
        getTrackerStreak,
        handleSelectDateForTracker,
        clearCurrentDateData,
        taskActions,
    };
};