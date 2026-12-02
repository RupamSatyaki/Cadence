export type TaskType =
    | 'counter'
    | 'timer'
    | 'checklist'
    | 'meter'
    | 'choice'
    | 'note'
    | 'expense'
    | 'time_range'
    | 'screen_audit';

export type PaymentMode = 'UPI' | 'Cash' | 'Card';

export interface ExpenseEntry {
    id: string;
    amount: number;
    where: string;
    category: string;
    mode: PaymentMode;
    timestamp: string;
}

export interface ScreenSubMetric {
    id: string;
    label: string;
    minutes: number;
    productive?: boolean;
}

export interface TrackerRule {
    id: string;
    ifTaskId?: string;
    ifSection?: string;
    condition: 'incomplete' | 'all_complete';
    deltaPoints: number;
    reason: string;
}

export interface ChoiceOption {
    id: string;
    label: string;
    points: number;
}

export interface DashboardConfig {
    layoutOrder: Array<
        'kpi_grid' | 'area_overview' | 'donut_ring' | 'weekly_bars' | 'milestone_list'
    >;
    primaryMetricLabel: string;
    secondaryMetricLabel: string;
    weeklyTrend: number[];
    weeklyLabels: string[];
    ringCenterLabel: string;
}

export interface TrackerTask {
    id: string;
    section?: string;
    title: string;
    type: TaskType;
    unit?: string;
    stepOptions?: number[];
    repsPerUnit?: number;
    target: number;
    current: number;
    pointsPerUnit: number;
    note?: string;
    options?: ChoiceOption[];
    selectedOptionId?: string;
    userText?: string;
    placeholder?: string;
    // Expense Ledger
    expenseCategories?: string[];
    paymentModes?: PaymentMode[];
    entries?: ExpenseEntry[];
    // Time Range Auto-Calc (e.g., 06:00 -> 09:35 = 3.58 hrs)
    startTime?: string;
    endTime?: string;
    // Screen Time Sub-Metrics Breakdown
    subMetrics?: ScreenSubMetric[];
    primaryFocusApp?: string;
}

export interface TrackerRoutine {
    id: string;
    schemaVersion?: number;
    deprecatedTaskIds?: string[];
    title: string;
    category: string;
    description: string;
    totalPossiblePoints: number;
    rules?: TrackerRule[];
    dashboardConfig?: DashboardConfig;
    tasks: TrackerTask[];
}