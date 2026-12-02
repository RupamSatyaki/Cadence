import { TrackerRoutine, TrackerTask } from '../types/tracker';

export type RiskLevel = 'LOW' | 'ELEVATED' | 'HIGH';

export interface DipRiskAssessment {
    riskScore: number;
    level: RiskLevel;
    headline: string;
    drivers: string[];
    recommendedAdjustment: string;
}

export interface HabitCorrelation {
    sourceTaskId: string;
    sourceTitle: string;
    targetLabel: string;
    liftPercent: number;
    sampleDays: number;
    summary: string;
}

export interface SpendAnomaly {
    isAnomaly: boolean;
    latestSpend: number;
    rollingAvg: number;
    multiplier: number;
    summary: string;
}

export interface PillarWeakness {
    weakestSection: string;
    avgCompletionPct: number;
    pointsLostPerDay: number;
    recommendation: string;
}

export interface OfflineAnalyticsReport {
    analyzedDays: number;
    dipRisk: DipRiskAssessment;
    topCorrelations: HabitCorrelation[];
    pillarWeakness: PillarWeakness | null;
    spendAnomaly: SpendAnomaly | null;
}

const isTaskCompleted = (task: TrackerTask): boolean => {
    if (task.type === 'expense') return (task.entries || []).length > 0;
    if (task.type === 'screen_audit') {
        return (task.subMetrics || []).some((m) => m.minutes > 0);
    }
    if (task.type === 'choice' && task.pointsPerUnit === 0) {
        return Boolean(task.selectedOptionId);
    }
    return task.current >= task.target;
};

// Generic matchers across any built-in or custom tracker schema
const findSleepTask = (tasks: TrackerTask[]): TrackerTask | undefined =>
    tasks.find((t) => {
        const title = t.title.toLowerCase();
        const isDurationType =
            t.type === 'meter' || t.type === 'timer' || t.type === 'time_range';
        return (
            isDurationType &&
            (title.includes('sleep') ||
                title.includes('rest') ||
                title.includes('recovery'))
        );
    });

const findCutoffTask = (tasks: TrackerTask[]): TrackerTask | undefined =>
    tasks.find((t) => {
        const title = t.title.toLowerCase();
        return (
            (t.type === 'checklist' || t.type === 'choice') &&
            (title.includes('cutoff') ||
                title.includes('curfew') ||
                title.includes('bedtime') ||
                title.includes('screen off'))
        );
    });

export const generateOfflineAnalytics = (
    trackerHistoryByDate: Record<string, TrackerRoutine>,
    getRoutineStats: (r: TrackerRoutine) => { points: number; percent: number },
    referenceDateKey: string
): OfflineAnalyticsReport => {
    const activeDates = Object.keys(trackerHistoryByDate)
        .filter((d) => d <= referenceDateKey)
        .sort()
        .filter((d) => {
            const r = trackerHistoryByDate[d];
            return r && getRoutineStats(r).percent > 0;
        });

    const analyzedDays = activeDates.length;

    if (analyzedDays === 0) {
        return {
            analyzedDays: 0,
            dipRisk: {
                riskScore: 0,
                level: 'LOW',
                headline: 'Awaiting baseline logs',
                drivers: ['Log 2+ days to unlock trajectory & fatigue risk detection.'],
                recommendedAdjustment:
                    'Complete today’s core milestones to establish baseline.',
            },
            topCorrelations: [],
            pillarWeakness: null,
            spendAnomaly: null,
        };
    }

    // 1. STREAK DIP RISK ENGINE (Trailing 5 Active Days, Schema-Agnostic)
    const recentDates = activeDates.slice(-5);
    let riskPoints = 12;
    const drivers: string[] = [];

    const recentScores = recentDates.map((d) =>
        getRoutineStats(trackerHistoryByDate[d]).percent
    );
    if (recentScores.length >= 3) {
        const lastScore = recentScores[recentScores.length - 1];
        const prevAvg =
            recentScores.slice(0, -1).reduce((a, b) => a + b, 0) /
            (recentScores.length - 1);
        const drop = Math.round(prevAvg - lastScore);
        if (drop >= 15) {
            riskPoints += 28;
            drivers.push(
                `Score dropped ${drop}% below your trailing ${recentScores.length}-day average (${Math.round(prevAvg)}%).`
            );
        } else if (lastScore >= 85) {
            riskPoints -= 8;
        }
    }

    // Generic Sleep/Recovery Deficit Detection (< 85% of target or < 6 hrs)
    let lowSleepDays = 0;
    recentDates.forEach((d) => {
        const sleepTask = findSleepTask(trackerHistoryByDate[d].tasks);
        if (sleepTask && sleepTask.current > 0) {
            const unitLower = (sleepTask.unit || '').toLowerCase();
            const hoursVal = unitLower.includes('min')
                ? sleepTask.current / 60
                : sleepTask.current;
            const targetHours = unitLower.includes('min')
                ? sleepTask.target / 60
                : sleepTask.target;

            if (hoursVal < Math.min(6.0, targetHours * 0.85)) {
                lowSleepDays++;
            }
        }
    });
    if (lowSleepDays >= 2) {
        riskPoints += 26;
        drivers.push(
            `Sleep/recovery target missed on ${lowSleepDays} of the last ${recentDates.length} days.`
        );
    }

    // Generic Cutoff / Curfew Discipline Detection
    let cutoffMisses = 0;
    recentDates.forEach((d) => {
        const cutoffTask = findCutoffTask(trackerHistoryByDate[d].tasks);
        if (cutoffTask && !isTaskCompleted(cutoffTask)) {
            cutoffMisses++;
        }
    });
    if (cutoffMisses >= 2) {
        riskPoints += 20;
        drivers.push(
            `Evening screen/bedtime cutoff missed ${cutoffMisses} times recently.`
        );
    }

    // Leisure Screen Load Detection across any screen_audit task
    const latestRoutine = trackerHistoryByDate[recentDates[recentDates.length - 1]];
    const screenAuditTask = latestRoutine.tasks.find(
        (t) => t.type === 'screen_audit'
    );
    if (screenAuditTask?.subMetrics) {
        const leisureMins = screenAuditTask.subMetrics
            .filter((m) => !m.productive)
            .reduce((s, m) => s + m.minutes, 0);
        if (leisureMins > 180) {
            riskPoints += 16;
            drivers.push(
                `High leisure screen load (${(leisureMins / 60).toFixed(1)} hrs) increases next-day drag.`
            );
        }
    }

    const clampedRisk = Math.max(5, Math.min(95, riskPoints));
    const riskLevel: RiskLevel =
        clampedRisk >= 60 ? 'HIGH' : clampedRisk >= 35 ? 'ELEVATED' : 'LOW';

    if (drivers.length === 0) {
        drivers.push('Execution cadence, completion slope, and recovery signals are steady.');
    }

    const recommendedAdjustment =
        riskLevel === 'HIGH'
            ? 'Protect sleep recovery tonight and lock your highest-weight task into a single morning block tomorrow.'
            : riskLevel === 'ELEVATED'
                ? 'Complete your evening wind-down and top-weight morning task to stabilize momentum.'
                : 'Momentum is steady—maintain current targets or push +10% on your primary focus pillar.';

    const headline =
        riskLevel === 'HIGH'
            ? `${clampedRisk}% Streak Dip Risk — Recovery Needed`
            : riskLevel === 'ELEVATED'
                ? `${clampedRisk}% Moderate Dip Risk — Watch Triggers`
                : `${clampedRisk}% Low Dip Risk — Strong Cadence`;

    // 2. CROSS-HABIT CORRELATION & LIFT ENGINE (Up to 30 Days)
    const windowDates = activeDates.slice(-30);
    const correlations: HabitCorrelation[] = [];

    if (windowDates.length >= 3) {
        const templateTasks = trackerHistoryByDate[
            windowDates[windowDates.length - 1]
        ].tasks.filter((t) => t.pointsPerUnit > 0 && t.type !== 'expense');

        templateTasks.forEach((candidate) => {
            const hitDays: number[] = [];
            const missDays: number[] = [];

            windowDates.forEach((d) => {
                const r = trackerHistoryByDate[d];
                const t = r.tasks.find((item) => item.id === candidate.id);
                if (!t) return;

                const totalPct = getRoutineStats(r).percent;
                const selfPts =
                    t.type === 'choice'
                        ? t.options?.find((o) => o.id === t.selectedOptionId)?.points || 0
                        : Math.min(t.current, t.target) * t.pointsPerUnit;
                const selfPct = Math.round((selfPts / r.totalPossiblePoints) * 100);
                const externalScore = Math.max(0, totalPct - selfPct);

                if (isTaskCompleted(t)) {
                    hitDays.push(externalScore);
                } else {
                    missDays.push(externalScore);
                }
            });

            if (hitDays.length >= 1 && missDays.length >= 1) {
                const avgHit = hitDays.reduce((a, b) => a + b, 0) / hitDays.length;
                const avgMiss = missDays.reduce((a, b) => a + b, 0) / missDays.length;
                const lift = Math.round(avgHit - avgMiss);

                if (Math.abs(lift) >= 8) {
                    correlations.push({
                        sourceTaskId: candidate.id,
                        sourceTitle: candidate.title,
                        targetLabel: 'Overall Execution',
                        liftPercent: lift,
                        sampleDays: windowDates.length,
                        summary:
                            lift > 0
                                ? `Completing "${candidate.title}" lifts your remaining daily score by +${lift}% (${Math.round(avgHit)}% vs ${Math.round(avgMiss)}%).`
                                : `Missing "${candidate.title}" correlates with a ${Math.abs(lift)}% drop across other habits.`,
                    });
                }
            }
        });
    }

    correlations.sort((a, b) => Math.abs(b.liftPercent) - Math.abs(a.liftPercent));

    // 3. 7-DAY PILLAR WEAKNESS DIAGNOSTIC
    let pillarWeakness: PillarWeakness | null = null;
    const sevenDaySlice = activeDates.slice(-7);

    if (sevenDaySlice.length >= 2) {
        const sectionStats: Record<string, { earned: number; possible: number }> = {};

        sevenDaySlice.forEach((d) => {
            const r = trackerHistoryByDate[d];
            r.tasks.forEach((t) => {
                if (t.pointsPerUnit <= 0) return;
                const sec = t.section || 'General';
                if (!sectionStats[sec]) {
                    sectionStats[sec] = { earned: 0, possible: 0 };
                }
                const maxTaskPts =
                    t.type === 'choice' || t.type === 'expense' || t.type === 'screen_audit'
                        ? t.pointsPerUnit
                        : t.target * t.pointsPerUnit;

                const earnedTaskPts =
                    t.type === 'choice'
                        ? t.options?.find((o) => o.id === t.selectedOptionId)?.points || 0
                        : t.type === 'expense'
                            ? (t.entries || []).length > 0
                                ? (t.entries || []).reduce((s, e) => s + e.amount, 0) <= t.target
                                    ? t.pointsPerUnit
                                    : 3
                                : 0
                            : t.type === 'screen_audit'
                                ? (t.subMetrics || []).some((m) => m.minutes > 0)
                                    ? t.pointsPerUnit
                                    : 0
                                : Math.min(t.current, t.target) * t.pointsPerUnit;

                sectionStats[sec].earned += earnedTaskPts;
                sectionStats[sec].possible += maxTaskPts;
            });
        });

        let lowestPct = 101;
        let weakestName = '';
        let avgLost = 0;

        Object.entries(sectionStats).forEach(([sec, vals]) => {
            if (vals.possible <= 0) return;
            const pct = Math.round((vals.earned / vals.possible) * 100);
            if (pct < lowestPct) {
                lowestPct = pct;
                weakestName = sec;
                avgLost = Math.round(
                    (vals.possible - vals.earned) / sevenDaySlice.length
                );
            }
        });

        if (weakestName && lowestPct < 85) {
            pillarWeakness = {
                weakestSection: weakestName,
                avgCompletionPct: lowestPct,
                pointsLostPerDay: avgLost,
                recommendation: `Prioritize "${weakestName}" first tomorrow — it averaged ${lowestPct}% over the last ${sevenDaySlice.length} days (-${avgLost} pts/day).`,
            };
        }
    }

    // 4. DAILY SPEND ANOMALY DETECTOR
    let spendAnomaly: SpendAnomaly | null = null;
    const spendSeries: number[] = [];

    windowDates.forEach((d) => {
        const expTask = trackerHistoryByDate[d].tasks.find(
            (t) => t.type === 'expense'
        );
        if (expTask && expTask.entries && expTask.entries.length > 0) {
            const daySum = expTask.entries.reduce((s, e) => s + e.amount, 0);
            spendSeries.push(daySum);
        }
    });

    if (spendSeries.length >= 3) {
        const latestSpend = spendSeries[spendSeries.length - 1];
        const priorSpends = spendSeries.slice(0, -1);
        const rollingAvg =
            priorSpends.reduce((a, b) => a + b, 0) / priorSpends.length;

        if (rollingAvg > 0) {
            const multiplier = Number((latestSpend / rollingAvg).toFixed(1));
            const isAnomaly = multiplier >= 1.6 && latestSpend - rollingAvg >= 150;
            spendAnomaly = {
                isAnomaly,
                latestSpend,
                rollingAvg: Math.round(rollingAvg),
                multiplier,
                summary: isAnomaly
                    ? `Latest spend (₹${latestSpend}) is ${multiplier}x your ₹${Math.round(rollingAvg)} daily average.`
                    : `Daily spend (₹${latestSpend}) is within normal range of your ₹${Math.round(rollingAvg)} average.`,
            };
        }
    }

    return {
        analyzedDays,
        dipRisk: {
            riskScore: clampedRisk,
            level: riskLevel,
            headline,
            drivers,
            recommendedAdjustment,
        },
        topCorrelations: correlations.slice(0, 3),
        pillarWeakness,
        spendAnomaly,
    };
};