import { useCallback } from 'react';
import { TrackerRoutine, TrackerTask } from '../types/tracker';

export const getPreviousDateKey = (dateStr: string): string => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() - 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(
        2,
        '0'
    )}-${String(dt.getDate()).padStart(2, '0')}`;
};

export const useScoring = () => {
    const getTaskPoints = useCallback((task: TrackerTask): number => {
        if (task.type === 'choice') {
            const chosen = task.options?.find((o) => o.id === task.selectedOptionId);
            return chosen ? chosen.points : 0;
        }
        if (task.type === 'expense') {
            const list = task.entries || [];
            if (list.length === 0) return 0;
            const spent = list.reduce((sum, e) => sum + e.amount, 0);
            return spent <= task.target ? task.pointsPerUnit : 3;
        }
        if (task.type === 'screen_audit') {
            const list = task.subMetrics || [];
            const totalMins = list.reduce((s, m) => s + m.minutes, 0);
            if (totalMins === 0) return 0;
            const leisureMins = list
                .filter((m) => !m.productive)
                .reduce((s, m) => s + m.minutes, 0);
            return leisureMins <= 150 ? task.pointsPerUnit : 2;
        }
        return Math.min(task.current, task.target) * task.pointsPerUnit;
    }, []);

    const getRoutineStats = useCallback(
        (routine: TrackerRoutine) => {
            let rawPoints = routine.tasks.reduce(
                (sum, task) => sum + getTaskPoints(task),
                0
            );

            if (routine.rules && routine.rules.length > 0) {
                routine.rules.forEach((rule) => {
                    if (rule.condition === 'all_complete' && rule.ifSection) {
                        const secTasks = routine.tasks.filter(
                            (t) => t.section === rule.ifSection
                        );
                        const allHit =
                            secTasks.length > 0 &&
                            secTasks.every((t) =>
                                t.type === 'choice' && t.pointsPerUnit === 0
                                    ? !!t.selectedOptionId
                                    : t.current >= t.target
                            );
                        if (allHit) rawPoints += rule.deltaPoints;
                    } else if (rule.condition === 'incomplete' && rule.ifTaskId) {
                        const targetTask = routine.tasks.find((t) => t.id === rule.ifTaskId);
                        const anyLogged = routine.tasks.some((t) => t.current > 0);
                        if (anyLogged && targetTask && targetTask.current < targetTask.target) {
                            rawPoints += rule.deltaPoints;
                        }
                    }
                });
            }

            const points = Math.max(
                0,
                Math.min(Math.round(rawPoints), routine.totalPossiblePoints)
            );
            const percent = Math.min(
                Math.round((points / routine.totalPossiblePoints) * 100),
                100
            );
            const completedTasks = routine.tasks.filter((t) => {
                if (t.type === 'expense') return (t.entries || []).length > 0;
                if (t.type === 'screen_audit') {
                    return (t.subMetrics || []).some((m) => m.minutes > 0);
                }
                if (t.pointsPerUnit === 0 && t.type === 'choice') {
                    return !!t.selectedOptionId;
                }
                return t.current >= t.target;
            }).length;

            const band =
                percent >= 80 ? 'TARGET MET' : percent >= 50 ? 'MODERATE' : 'NEEDS WORK';

            return { points, percent, completedTasks, band };
        },
        [getTaskPoints]
    );

    return { getTaskPoints, getRoutineStats };
};