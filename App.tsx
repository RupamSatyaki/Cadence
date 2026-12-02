import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { TrackerRoutine, TrackerTask } from './src/types/tracker';
import { PALETTE } from './src/constants/theme';
import { GlassCard } from './src/components/ui/GlassCard';
import { ProgressBar } from './src/components/ui/ProgressBar';
import { CalendarModal } from './src/components/ui/CalendarModal';
import { SwipeableTrackerCard } from './src/components/ui/SwipeableTrackerCard';
import { BentoDashboard } from './src/components/dashboard/BentoDashboard';
import { AnnualHeatmapCard } from './src/components/dashboard/AnnualHeatmapCard';
import { InsightsCard } from './src/components/dashboard/InsightsCard';
import { SearchScreen } from './src/components/search/SearchScreen';
import { CustomTrackerBuilderModal } from './src/components/builder/CustomTrackerBuilderModal';
import { PythonCourseModal } from './src/components/python/PythonCourseModal';
import { CounterItem } from './src/components/trackers/CounterItem';
import { TimerItem } from './src/components/trackers/TimerItem';
import { ChecklistItem } from './src/components/trackers/ChecklistItem';
import { MeterItem } from './src/components/trackers/MeterItem';
import { ChoiceItem } from './src/components/trackers/ChoiceItem';
import { NoteItem } from './src/components/trackers/NoteItem';
import { ExpenseItem } from './src/components/trackers/ExpenseItem';
import { TimeRangeItem } from './src/components/trackers/TimeRangeItem';
import { ScreenAuditItem } from './src/components/trackers/ScreenAuditItem';
import { generateOfflineAnalytics } from './src/utils/analyticsEngine';
import { getPreviousDateKey, useScoring } from './src/hooks/useScoring';
import { useTrackerState } from './src/hooks/useTrackerState';
import { CadenceLogo } from './src/components/ui/CadenceLogo';
import {
  PYTHON_CURRICULUM,
  usePythonCourse,
} from './src/hooks/usePythonCourse';
import {
  CUTOFF_STAGES,
  useDailyReminder,
} from './src/hooks/useDailyReminder';

type TabName = 'home' | 'explore' | 'search';
type TrackerViewMode = 'dashboard' | 'update';

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
};

export default function App() {
  const todayKey = useMemo(() => getTodayKey(), []);
  const detailScrollRef = useRef<ScrollView>(null);

  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [viewMode, setViewMode] = useState<TrackerViewMode>('dashboard');
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [builderModalOpen, setBuilderModalOpen] = useState(false);
  const [editingCustomTracker, setEditingCustomTracker] =
    useState<TrackerRoutine | null>(null);
  const [customJsonInput, setCustomJsonInput] = useState('');
  const [dismissedPriorityBanner, setDismissedPriorityBanner] = useState(false);

  const { getTaskPoints, getRoutineStats } = useScoring();

  const {
    customTrackers,
    allTrackersCombined,
    joinedTrackerIds,
    selectedTrackerId,
    setSelectedTrackerId,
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
  } = useTrackerState(todayKey, getRoutineStats);

  const {
    pythonCourseOpen,
    setPythonCourseOpen,
    pythonProgressByDay,
    handleSavePythonDayProgress,
  } = usePythonCourse({
    allTrackersCombined,
    selectedTrackerId,
    activeTrackerDate,
    todayKey,
    setHistoryByTracker,
  });

  const {
    reminderEnabled,
    reminderTimeLabel,
    toggleDailyReminder,
    morningAlarmEnabled,
    morningAlarmLabel,
    toggleMorningAlarm,
  } = useDailyReminder();

  const scrollDetailToTop = useCallback((animated = false) => {
    requestAnimationFrame(() => {
      detailScrollRef.current?.scrollTo({ y: 0, animated });
    });
  }, []);

  const switchTrackerViewMode = useCallback(
    (mode: TrackerViewMode) => {
      setViewMode(mode);
      scrollDetailToTop(false);
    },
    [scrollDetailToTop]
  );

  const openTracker = (
    id: string,
    initialSection = 'All',
    initialMode: TrackerViewMode = 'dashboard'
  ) => {
    setSelectedTrackerId(id);
    setViewMode(initialMode);
    setSelectedSection(initialSection);
    setDismissedPriorityBanner(false);
    setSelectedDateByTracker((prev) => ({
      ...prev,
      [id]: prev[id] || todayKey,
    }));
    scrollDetailToTop(false);
  };

  // Home Executive Rollup
  const homeExecutiveStats = useMemo(() => {
    if (homeJoinedTrackers.length === 0) {
      return {
        avgPercent: 0,
        totalPoints: 0,
        maxPoints: 0,
        totalMilestonesDone: 0,
        totalMilestonesAll: 0,
        bestStreak: 0,
        todaySpendINR: 0,
      };
    }
    let totalPoints = 0;
    let maxPoints = 0;
    let totalMilestonesDone = 0;
    let totalMilestonesAll = 0;
    let bestStreak = 0;
    let todaySpendINR = 0;

    homeJoinedTrackers.forEach((routine) => {
      const st = getRoutineStats(routine);
      totalPoints += st.points;
      maxPoints += routine.totalPossiblePoints;
      totalMilestonesDone += st.completedTasks;
      totalMilestonesAll += routine.tasks.length;
      bestStreak = Math.max(bestStreak, getTrackerStreak(routine.id));
      routine.tasks.forEach((t) => {
        if (t.type === 'expense' && t.entries) {
          todaySpendINR += t.entries.reduce((acc, e) => acc + e.amount, 0);
        }
      });
    });

    return {
      avgPercent:
        maxPoints > 0
          ? Math.min(Math.round((totalPoints / maxPoints) * 100), 100)
          : 0,
      totalPoints,
      maxPoints,
      totalMilestonesDone,
      totalMilestonesAll,
      bestStreak,
      todaySpendINR: Number(todaySpendINR.toFixed(0)),
    };
  }, [homeJoinedTrackers, getRoutineStats, getTrackerStreak]);

  const yesterdayPriorityNote = useMemo(() => {
    if (!activeTemplate) return null;
    const prevKey = getPreviousDateKey(activeTrackerDate);
    const prevRoutine = historyByTracker[activeTemplate.id]?.[prevKey];
    if (!prevRoutine) return null;
    const refTask = prevRoutine.tasks.find(
      (t) =>
        t.id === 'u365-reflection-confidence' ||
        (t.type === 'note' && t.userText && t.userText.trim().length > 0)
    );
    return refTask?.userText?.trim() || null;
  }, [activeTemplate, activeTrackerDate, historyByTracker]);

  const sevenDayAnalytics = useMemo(() => {
    if (!activeTemplate) {
      return {
        trend: [0, 0, 0, 0, 0, 0, 0],
        labels: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'Today'],
      };
    }
    const [sy, sm, sd] = activeTrackerDate.split('-').map(Number);
    const baseDate = new Date(sy, sm - 1, sd);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const trend: number[] = [];
    const labels: string[] = [];

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - offset);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(d.getDate()).padStart(2, '0')}`;
      const savedRoutine = activeTrackerReconciledHistory[key];
      trend.push(savedRoutine ? getRoutineStats(savedRoutine).percent : 0);
      labels.push(key === todayKey ? 'Today' : dayNames[d.getDay()]);
    }
    return { trend, labels };
  }, [
    activeTemplate,
    activeTrackerDate,
    activeTrackerReconciledHistory,
    todayKey,
    getRoutineStats,
  ]);

  const offlineAnalyticsReport = useMemo(
    () =>
      generateOfflineAnalytics(
        activeTrackerReconciledHistory,
        getRoutineStats,
        activeTrackerDate
      ),
    [activeTrackerReconciledHistory, getRoutineStats, activeTrackerDate]
  );

  const sectionsList = useMemo(() => {
    if (!activeRoutine) return ['All'];
    const unique = Array.from(
      new Set(activeRoutine.tasks.map((t) => t.section || 'General'))
    );
    return ['All', ...unique];
  }, [activeRoutine]);

  const filteredTasks = useMemo(() => {
    if (!activeRoutine) return [];
    if (selectedSection === 'All') return activeRoutine.tasks;
    return activeRoutine.tasks.filter(
      (t) => (t.section || 'General') === selectedSection
    );
  }, [activeRoutine, selectedSection]);

  const groupedSections = useMemo(() => {
    const groups: Record<string, TrackerTask[]> = {};
    filteredTasks.forEach((task) => {
      const sec = task.section || 'General';
      if (!groups[sec]) groups[sec] = [];
      groups[sec].push(task);
    });
    return Object.entries(groups).map(([title, tasks]) => ({ title, tasks }));
  }, [filteredTasks]);

  const isCustomActiveTracker = useMemo(
    () =>
      Boolean(
        activeTemplate &&
        customTrackers.some((ct) => ct.id === activeTemplate.id)
      ),
    [activeTemplate, customTrackers]
  );

  const handleClearPrompt = () => {
    if (!activeTemplate) return;
    const runClear = () => {
      clearCurrentDateData();
      setSelectedSection('All');
      scrollDetailToTop(true);
    };
    if (Platform.OS === 'web') {
      runClear();
    } else {
      Alert.alert(
        'Clear Date Progress?',
        `Only entries for ${activeTrackerDate} will be reset.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Clear Data', style: 'destructive', onPress: runClear },
        ]
      );
    }
  };

  const handleExportBackup = async () => {
    try {
      await Share.share({
        message: JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            joinedTrackerIds,
            customTrackers,
            historyByTracker,
            pythonProgressByDay,
          },
          null,
          2
        ),
        title: 'Cadence Tracker Backup JSON',
      });
    } catch (e) {
      console.warn('Export failed:', e);
    }
  };

  const handleImportCustomTracker = () => {
    try {
      const parsed: TrackerRoutine = JSON.parse(customJsonInput.trim());
      if (!parsed.id || !parsed.title || !Array.isArray(parsed.tasks)) {
        Alert.alert(
          'Invalid Schema',
          'JSON must contain id, title, totalPossiblePoints, and a tasks array.'
        );
        return;
      }
      handleSaveOrUpdateCustomTracker(parsed);
      setCustomJsonInput('');
      setProfileModalOpen(false);
      setActiveTab('home');
    } catch {
      Alert.alert('JSON Parse Error', 'Please paste valid JSON syntax.');
    }
  };

  const renderAdaptiveTask = (task: TrackerTask) => {
    switch (task.type) {
      case 'counter':
        return (
          <CounterItem
            key={task.id}
            task={task}
            onIncrement={taskActions.increment}
            onDecrement={taskActions.decrement}
            onSetExactValue={taskActions.setExactValue}
          />
        );
      case 'timer':
        return (
          <TimerItem
            key={task.id}
            task={task}
            onAddStep={taskActions.addValue}
            onSetExactValue={taskActions.setExactValue}
          />
        );
      case 'checklist':
        return (
          <ChecklistItem
            key={task.id}
            task={task}
            onToggle={taskActions.toggle}
          />
        );
      case 'meter':
        return (
          <MeterItem
            key={task.id}
            task={task}
            onAddValue={taskActions.addValue}
            onSetExactValue={taskActions.setExactValue}
            onResetTask={taskActions.resetSingleTask}
          />
        );
      case 'choice':
        return (
          <ChoiceItem
            key={task.id}
            task={task}
            onSelectOption={taskActions.selectOption}
          />
        );
      case 'note':
        return (
          <NoteItem
            key={task.id}
            task={task}
            onSaveNote={taskActions.saveNote}
          />
        );
      case 'expense':
        return (
          <ExpenseItem
            key={task.id}
            task={task}
            activeDate={activeTrackerDate}
            trackerHistoryByDate={activeTrackerReconciledHistory}
            onAddExpense={taskActions.addExpense}
            onDeleteExpense={taskActions.deleteExpense}
          />
        );
      case 'time_range':
        return (
          <TimeRangeItem
            key={task.id}
            task={task}
            onUpdateTimeRange={taskActions.updateTimeRange}
          />
        );
      case 'screen_audit':
        return (
          <ScreenAuditItem
            key={task.id}
            task={task}
            onUpdateScreenMetric={taskActions.updateScreenMetric}
            onUpdatePrimaryApp={taskActions.updatePrimaryApp}
          />
        );
      default:
        return null;
    }
  };

  const formatShortDate = (dateStr: string) => {
    if (dateStr === todayKey) return 'Today';
    const [, m, d] = dateStr.split('-');
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return `${months[Number(m) - 1]} ${Number(d)}`;
  };

  const curatedBundles = useMemo(
    () => [
      {
        id: 'pack-full-365',
        tag: 'FLAGSHIP SYSTEM',
        title: '365-Day Full Execution',
        desc: 'All-in-one daily mastery engine across Fitness, Deep Work, Meals, Screen & Finance.',
        trackerIds: ['ultimate-365-life-mastery'],
      },
      {
        id: 'pack-tech-sprint',
        tag: 'ENGINEERING & EXAMS',
        title: 'Tech & Aptitude Sprint',
        desc: 'Combine 4-Week Python Engineering, Fullstack Web Dev, and Quantitative Aptitude drills.',
        trackerIds: ['python-roadmap', 'fullstack-dev', 'tcs-aptitude'],
      },
    ],
    []
  );

  return (
    <LinearGradient
      colors={['#122029', '#0D1114', '#1E1815']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientBg}
    >
      <View style={styles.orbTopRight} />
      <View style={styles.orbBottomLeft} />

      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#122029" />

        {/* Top Header */}
        <View style={styles.topHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <CadenceLogo size={38} />
            <View>
              <Text style={styles.appName}>Cadence</Text>
              <Text style={styles.headerSub}>Personal Momentum</Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setProfileModalOpen(true)}
            style={styles.profileWrapper}
          >
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
              }}
              style={styles.avatar}
            />
            <View style={styles.onlineDot} />
          </TouchableOpacity>
        </View>

        {/* PROFILE & SETTINGS DRAWER */}
        <Modal
          visible={profileModalOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setProfileModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setProfileModalOpen(false)}
            />
            <View style={styles.profileSheet}>
              <View style={styles.grabHandle} />
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Profile & Settings</Text>
                <TouchableOpacity
                  onPress={() => setProfileModalOpen(false)}
                  style={styles.closeCircle}
                >
                  <Ionicons name="close" size={18} color={PALETTE.softSand} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* Workspace Stats */}
                <View style={styles.profileStatsRow}>
                  <View style={styles.profileStatBox}>
                    <Text style={styles.profileStatVal}>
                      {joinedTrackerIds.length}
                    </Text>
                    <Text style={styles.profileStatLbl}>Joined</Text>
                  </View>
                  <View style={styles.profileStatBox}>
                    <Text style={styles.profileStatVal}>
                      {Object.values(historyByTracker).reduce(
                        (s, m) => s + Object.keys(m).length,
                        0
                      )}
                    </Text>
                    <Text style={styles.profileStatLbl}>Logged Days</Text>
                  </View>
                  <View style={styles.profileStatBox}>
                    <Text style={styles.profileStatVal}>
                      {customTrackers.length}
                    </Text>
                    <Text style={styles.profileStatLbl}>Custom</Text>
                  </View>
                </View>



                {/* SETTINGS -> ALARMS & REMINDERS */}
                <Text style={styles.settingsSectionLbl}>SETTINGS</Text>

                <View style={styles.settingsCard}>
                  {/* 4:00 AM Morning Wake-Up Alarm */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={toggleMorningAlarm}
                    style={[
                      styles.reminderToggleRow,
                      styles.alarmRowDivider,
                    ]}
                  >
                    <View style={styles.reminderLeft}>
                      <View
                        style={[
                          styles.reminderIconBox,
                          morningAlarmEnabled && styles.reminderIconBoxActive,
                        ]}
                      >
                        <Ionicons
                          name={
                            morningAlarmEnabled ? 'alarm' : 'alarm-outline'
                          }
                          size={18}
                          color={
                            morningAlarmEnabled
                              ? PALETTE.obsidian
                              : PALETTE.warmTaupe
                          }
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reminderTitle}>
                          4:00 AM Morning Alarm
                        </Text>
                        <Text style={styles.reminderSub}>
                          {morningAlarmLabel}
                        </Text>
                      </View>
                    </View>

                    <Switch
                      value={morningAlarmEnabled}
                      onValueChange={toggleMorningAlarm}
                      trackColor={{
                        false: 'rgba(221, 208, 200, 0.16)',
                        true: PALETTE.copper,
                      }}
                      thumbColor={
                        morningAlarmEnabled
                          ? PALETTE.softSand
                          : PALETTE.warmTaupe
                      }
                    />
                  </TouchableOpacity>

                  {/* 5-Stage Evening Screen Cutoff Reminders */}
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={toggleDailyReminder}
                    style={styles.reminderToggleRow}
                  >
                    <View style={styles.reminderLeft}>
                      <View
                        style={[
                          styles.reminderIconBox,
                          reminderEnabled && styles.reminderIconBoxActive,
                        ]}
                      >
                        <Ionicons
                          name={
                            reminderEnabled
                              ? 'notifications'
                              : 'notifications-outline'
                          }
                          size={18}
                          color={
                            reminderEnabled
                              ? PALETTE.obsidian
                              : PALETTE.warmTaupe
                          }
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reminderTitle}>
                          Daily Cutoff Reminders
                        </Text>
                        <Text style={styles.reminderSub}>
                          {reminderTimeLabel}
                        </Text>
                      </View>
                    </View>

                    <Switch
                      value={reminderEnabled}
                      onValueChange={toggleDailyReminder}
                      trackColor={{
                        false: 'rgba(221, 208, 200, 0.16)',
                        true: PALETTE.copper,
                      }}
                      thumbColor={
                        reminderEnabled ? PALETTE.softSand : PALETTE.warmTaupe
                      }
                    />
                  </TouchableOpacity>

                  {/* Schedule Breakdown Pills */}
                  <View style={styles.scheduleSummaryRow}>
                    {CUTOFF_STAGES.map((stage, idx) => {
                      const isFinal = idx === CUTOFF_STAGES.length - 1;
                      return (
                        <View
                          key={stage.id}
                          style={[
                            styles.scheduleChip,
                            reminderEnabled && styles.scheduleChipActive,
                            reminderEnabled &&
                            isFinal &&
                            styles.scheduleChipFinal,
                          ]}
                        >
                          <Text
                            style={[
                              styles.scheduleChipText,
                              reminderEnabled && { color: PALETTE.softSand },
                              reminderEnabled &&
                              isFinal && { color: '#E08E85' },
                            ]}
                          >
                            {stage.timeLabel.replace(' PM', '')}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* DATA & JSON BACKUP */}
                <Text style={styles.settingsSectionLbl}>DATA & JSON BACKUP</Text>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleExportBackup}
                  style={styles.exportBtn}
                >
                  <Ionicons
                    name="share-outline"
                    size={17}
                    color={PALETTE.obsidian}
                  />
                  <Text style={styles.exportBtnText}>
                    Export Full History JSON
                  </Text>
                </TouchableOpacity>

                <Text style={styles.importLabel}>IMPORT CUSTOM TRACKER JSON</Text>
                <TextInput
                  value={customJsonInput}
                  onChangeText={setCustomJsonInput}
                  placeholder='{"id":"custom-1","title":"My Routine","totalPossiblePoints":100,"tasks":[...]}'
                  placeholderTextColor={PALETTE.warmTaupe}
                  multiline
                  style={styles.jsonPasteBox}
                />

                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={customJsonInput.trim().length === 0}
                  onPress={handleImportCustomTracker}
                  style={[
                    styles.importBtn,
                    customJsonInput.trim().length === 0 && { opacity: 0.45 },
                  ]}
                >
                  <Text style={styles.importBtnText}>
                    Load & Join Custom JSON
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* CREATE / EDIT CUSTOM TRACKER BUILDER MODAL */}
        <CustomTrackerBuilderModal
          visible={builderModalOpen}
          editingTracker={editingCustomTracker}
          onClose={() => {
            setBuilderModalOpen(false);
            setEditingCustomTracker(null);
          }}
          onSaveTracker={(savedRoutine) => {
            handleSaveOrUpdateCustomTracker(savedRoutine);
            setActiveTab('home');
            openTracker(savedRoutine.id, 'All', 'update');
          }}
        />

        {/* 4-WEEK INTERACTIVE PYTHON COURSE MODAL */}
        <PythonCourseModal
          visible={pythonCourseOpen}
          onClose={() => setPythonCourseOpen(false)}
          curriculum={PYTHON_CURRICULUM}
          progressByDay={pythonProgressByDay}
          onSaveDayProgress={handleSavePythonDayProgress}
        />

        {/* CALENDAR MODAL */}
        {activeRoutine && (
          <CalendarModal
            visible={calendarOpen}
            onClose={() => setCalendarOpen(false)}
            trackerTitle={activeRoutine.title}
            todayKey={todayKey}
            selectedDate={activeTrackerDate}
            onSelectDate={(d) => {
              setDismissedPriorityBanner(false);
              handleSelectDateForTracker(d);
            }}
            trackerHistoryByDate={activeTrackerReconciledHistory}
            getRoutineStats={getRoutineStats}
          />
        )}

        {/* TRACKER DETAIL VIEW */}
        {activeRoutine ? (
          <View style={{ flex: 1 }}>
            <View style={styles.trackerNavHeader}>
              <TouchableOpacity
                onPress={() => setSelectedTrackerId(null)}
                style={styles.backPill}
              >
                <Ionicons name="chevron-back" size={18} color={PALETTE.softSand} />
                <Text style={styles.backPillText}>Back</Text>
              </TouchableOpacity>

              <View style={styles.rightTrackerControls}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setCalendarOpen(true)}
                  style={[
                    styles.trackerCalBtn,
                    activeTrackerDate === todayKey && styles.trackerCalBtnToday,
                  ]}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={15}
                    color={PALETTE.copper}
                  />
                  <Text style={styles.trackerCalText}>
                    {formatShortDate(activeTrackerDate)}
                  </Text>
                  {activeTrackerDate === todayKey && (
                    <View style={styles.todayMiniDot} />
                  )}
                </TouchableOpacity>

                <View style={styles.segmentedControl}>
                  <TouchableOpacity
                    onPress={() => switchTrackerViewMode('dashboard')}
                    style={[
                      styles.segmentBtn,
                      viewMode === 'dashboard' && styles.segmentBtnActive,
                    ]}
                  >
                    <Ionicons
                      name="pie-chart-outline"
                      size={14}
                      color={
                        viewMode === 'dashboard' ? PALETTE.obsidian : PALETTE.warmTaupe
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        viewMode === 'dashboard' && styles.segmentTextActive,
                      ]}
                    >
                      Stats
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => switchTrackerViewMode('update')}
                    style={[
                      styles.segmentBtn,
                      viewMode === 'update' && styles.segmentBtnActive,
                    ]}
                  >
                    <Ionicons
                      name="sliders-outline"
                      size={14}
                      color={
                        viewMode === 'update' ? PALETTE.obsidian : PALETTE.warmTaupe
                      }
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        viewMode === 'update' && styles.segmentTextActive,
                      ]}
                    >
                      Update
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Section Filter Pills */}
            {sectionsList.length >= 2 && (
              <View style={styles.sectionPillsWrapper}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.sectionPillsScroll}
                >
                  {sectionsList.map((sec) => {
                    const isSecActive = selectedSection === sec;
                    return (
                      <TouchableOpacity
                        key={sec}
                        onPress={() => {
                          setSelectedSection(sec);
                          scrollDetailToTop(true);
                        }}
                        style={[
                          styles.sectionPill,
                          isSecActive && styles.sectionPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.sectionPillText,
                            isSecActive && styles.sectionPillTextActive,
                          ]}
                        >
                          {sec}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <ScrollView
              ref={detailScrollRef}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {viewMode === 'dashboard' ? (
                <View>
                  <View style={styles.dashboardTitleBlock}>
                    <View style={styles.heroTopRow}>
                      <Text style={styles.categoryTag}>
                        {activeRoutine.category.toUpperCase()} • {activeTrackerDate}
                      </Text>
                      <View style={styles.bandPill}>
                        <Text style={styles.bandPillText}>
                          {getRoutineStats(activeRoutine).band}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.detailTitle}>{activeRoutine.title}</Text>
                    <Text style={styles.detailDesc}>{activeRoutine.description}</Text>
                  </View>

                  <BentoDashboard
                    routine={activeRoutine}
                    tasks={filteredTasks}
                    earnedPoints={getRoutineStats(activeRoutine).points}
                    completionPercent={getRoutineStats(activeRoutine).percent}
                    completedCount={getRoutineStats(activeRoutine).completedTasks}
                    realSevenDayTrend={sevenDayAnalytics.trend}
                    realSevenDayLabels={sevenDayAnalytics.labels}
                    getTaskPoints={getTaskPoints}
                    onPressUpdate={() => switchTrackerViewMode('update')}
                  />

                  <AnnualHeatmapCard
                    trackerHistoryByDate={activeTrackerReconciledHistory}
                    getRoutineStats={getRoutineStats}
                    todayKey={todayKey}
                    selectedDate={activeTrackerDate}
                    onSelectDate={(dateKey) => {
                      handleSelectDateForTracker(dateKey);
                      scrollDetailToTop(true);
                    }}
                  />

                  <InsightsCard report={offlineAnalyticsReport} />
                </View>
              ) : (
                <View>
                  {/* Python Course Launcher */}
                  {activeRoutine.id === 'python-roadmap' && (
                    <GlassCard variant="elevated" style={styles.courseLaunchCard}>
                      <View style={styles.courseLaunchRow}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.courseLaunchEyebrow}>
                            4-WEEK INTERACTIVE CURRICULUM
                          </Text>
                          <Text style={styles.courseLaunchTitle}>
                            Watch Lecture, 20 MCQs & Coding Drill
                          </Text>
                          <Text style={styles.courseLaunchSub}>
                            {
                              Object.values(pythonProgressByDay).filter(
                                (d) => d.videoWatched && d.codingScore > 0
                              ).length
                            }
                            /{PYTHON_CURRICULUM.length} days completed • Auto-syncs
                            score
                          </Text>
                        </View>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => setPythonCourseOpen(true)}
                          style={styles.courseLaunchBtn}
                        >
                          <Ionicons
                            name="play"
                            size={15}
                            color={PALETTE.obsidian}
                          />
                          <Text style={styles.courseLaunchBtnText}>Launch</Text>
                        </TouchableOpacity>
                      </View>
                    </GlassCard>
                  )}

                  {/* 365-Day Execution Accelerators */}
                  {activeRoutine.id === 'ultimate-365-life-mastery' && (
                    <GlassCard variant="elevated" style={styles.courseLaunchCard}>
                      <Text style={styles.courseLaunchEyebrow}>
                        365-DAY EXECUTION ACCELERATORS
                      </Text>
                      <View style={styles.u365QuickRow}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={taskActions.quickFillBaselines}
                          style={styles.u365QuickFillBtn}
                        >
                          <Ionicons
                            name="checkmark-done-circle-outline"
                            size={16}
                            color={PALETTE.obsidian}
                          />
                          <Text style={styles.u365QuickFillText}>
                            Quick-Fill Baselines
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => setPythonCourseOpen(true)}
                          style={styles.u365PythonBtn}
                        >
                          <Ionicons
                            name="code-slash-outline"
                            size={15}
                            color={PALETTE.copper}
                          />
                          <Text style={styles.u365PythonText}>
                            Python Drill
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </GlassCard>
                  )}

                  {/* Yesterday's Reflection Pin */}
                  {yesterdayPriorityNote && !dismissedPriorityBanner && (
                    <GlassCard style={styles.priorityPinCard}>
                      <View style={styles.priorityPinHeader}>
                        <Text style={styles.priorityPinTag}>
                          YESTERDAY'S REFLECTION & PRIORITY
                        </Text>
                        <TouchableOpacity
                          onPress={() => setDismissedPriorityBanner(true)}
                        >
                          <Ionicons
                            name="close"
                            size={15}
                            color={PALETTE.warmTaupe}
                          />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.priorityPinText}>
                        {yesterdayPriorityNote}
                      </Text>
                    </GlassCard>
                  )}

                  <GlassCard variant="accent" style={styles.instructionCard}>
                    <View style={styles.instructionHeader}>
                      <Ionicons
                        name="information-circle-outline"
                        size={19}
                        color={PALETTE.copper}
                      />
                      <Text style={styles.instructionHeading}>
                        Updating {activeRoutine.title} ({activeTrackerDate})
                      </Text>
                    </View>
                    <Text style={styles.instructionText}>
                      • Use quick step buttons or enter exact values in the{' '}
                      <Text style={styles.boldSand}>Set</Text> box.
                      {'\n'}• Schema edits merge automatically without losing saved history.
                    </Text>

                    <View style={styles.utilityActionsRow}>
                      {isCustomActiveTracker && activeTemplate && (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            setEditingCustomTracker(activeTemplate);
                            setBuilderModalOpen(true);
                          }}
                          style={styles.editSchemaBtn}
                        >
                          <Ionicons
                            name="create-outline"
                            size={14}
                            color={PALETTE.copper}
                          />
                          <Text style={styles.editSchemaText}>Edit Schema</Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleClearPrompt}
                        style={styles.clearAllDataBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color="#E08E85"
                        />
                        <Text style={styles.clearAllDataText}>
                          Clear Date ({formatShortDate(activeTrackerDate)})
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleLeaveTracker(activeRoutine.id)}
                        style={styles.leaveTrackerBtn}
                      >
                        <Text style={styles.leaveTrackerText}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </GlassCard>

                  {groupedSections.map((group) => (
                    <View key={group.title} style={styles.sectionBlock}>
                      <Text style={styles.updateSectionHeader}>{group.title}</Text>
                      {group.tasks.map((task) => renderAdaptiveTask(task))}
                    </View>
                  ))}

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => switchTrackerViewMode('dashboard')}
                    style={styles.secondaryGlassBtn}
                  >
                    <Ionicons
                      name="checkmark-done"
                      size={19}
                      color={PALETTE.softSand}
                    />
                    <Text style={styles.secondaryGlassBtnText}>
                      Save & View Dashboard
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </View>
        ) : (
          /* MAIN TABS: HOME / EXPLORE / SEARCH */
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {activeTab === 'home' && (
              <>
                {homeJoinedTrackers.length === 0 ? (
                  <GlassCard variant="elevated" style={styles.cleanEmptyHomeCard}>
                    <View style={styles.emptyIconRing}>
                      <Ionicons
                        name="sparkles-outline"
                        size={28}
                        color={PALETTE.copper}
                      />
                    </View>
                    <Text style={styles.cleanHomeTitle}>Your Workspace is Ready</Text>
                    <Text style={styles.cleanHomeSub}>
                      Your home screen is clean. Open Search to join a tracker or Explore to build your own.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setActiveTab('search')}
                      style={styles.browseBtn}
                    >
                      <Ionicons
                        name="search"
                        size={17}
                        color={PALETTE.obsidian}
                      />
                      <Text style={styles.browseBtnText}>
                        Search & Join Trackers
                      </Text>
                    </TouchableOpacity>
                  </GlassCard>
                ) : (
                  <>
                    <GlassCard variant="elevated" style={styles.homeHeroCard}>
                      <View style={styles.homeHeroTop}>
                        <View>
                          <Text style={styles.homeHeroEyebrow}>
                            TODAY'S EXECUTION • {todayKey}
                          </Text>
                          <Text style={styles.homeHeroScore}>
                            {homeExecutiveStats.avgPercent}%
                            <Text style={styles.homeHeroPts}>
                              {' '}
                              ({homeExecutiveStats.totalPoints}/
                              {homeExecutiveStats.maxPoints} pts)
                            </Text>
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.homeBandBadge,
                            homeExecutiveStats.avgPercent >= 80 &&
                            styles.homeBandBadgeGood,
                          ]}
                        >
                          <Text
                            style={[
                              styles.homeBandText,
                              homeExecutiveStats.avgPercent >= 80 && {
                                color: '#789E8A',
                              },
                            ]}
                          >
                            {homeExecutiveStats.avgPercent >= 80
                              ? 'TARGET MET'
                              : homeExecutiveStats.avgPercent >= 50
                                ? 'IN PROGRESS'
                                : 'LOW MOMENTUM'}
                          </Text>
                        </View>
                      </View>

                      <ProgressBar
                        progress={homeExecutiveStats.avgPercent}
                        height={7}
                        color={
                          homeExecutiveStats.avgPercent >= 80
                            ? '#789E8A'
                            : PALETTE.copper
                        }
                      />

                      <View style={styles.homeKpiStrip}>
                        <View style={styles.homeKpiCell}>
                          <Text style={styles.homeKpiLbl}>MILESTONES</Text>
                          <Text style={styles.homeKpiVal}>
                            {homeExecutiveStats.totalMilestonesDone}/
                            {homeExecutiveStats.totalMilestonesAll}
                          </Text>
                        </View>

                        <View style={styles.homeKpiDivider} />

                        <View style={styles.homeKpiCell}>
                          <Text style={styles.homeKpiLbl}>BEST STREAK</Text>
                          <Text style={styles.homeKpiVal}>
                            {homeExecutiveStats.bestStreak}d
                          </Text>
                        </View>

                        <View style={styles.homeKpiDivider} />

                        <View style={styles.homeKpiCell}>
                          <Text style={styles.homeKpiLbl}>SPENT TODAY</Text>
                          <Text style={styles.homeKpiVal}>
                            ₹{homeExecutiveStats.todaySpendINR.toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.homeQuickActions}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => {
                            const primary = homeJoinedTrackers[0];
                            if (primary) {
                              openTracker(primary.id, 'All', 'update');
                            }
                          }}
                          style={styles.homePrimaryQuickBtn}
                        >
                          <Ionicons
                            name="flash-outline"
                            size={15}
                            color={PALETTE.obsidian}
                          />
                          <Text style={styles.homePrimaryQuickText}>
                            Log Today's Progress
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => setActiveTab('search')}
                          style={styles.homeSecondaryQuickBtn}
                        >
                          <Ionicons
                            name="add"
                            size={16}
                            color={PALETTE.softSand}
                          />
                          <Text style={styles.homeSecondaryQuickText}>
                            Add Tracker
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </GlassCard>

                    <View style={styles.sectionHeaderRow}>
                      <Text style={styles.sectionTitle}>Active Trackers</Text>
                      <Text style={styles.sectionCount}>
                        {homeJoinedTrackers.length} Joined • Swipe left to leave
                      </Text>
                    </View>

                    {homeJoinedTrackers.map((item) => {
                      const stats = getRoutineStats(item);
                      const streak = getTrackerStreak(item.id);
                      const isCustom = customTrackers.some(
                        (ct) => ct.id === item.id
                      );
                      const sectionsPreview = Array.from(
                        new Set(
                          item.tasks
                            .map((t) => t.section)
                            .filter((s): s is string => Boolean(s))
                        )
                      ).slice(0, 3);

                      return (
                        <SwipeableTrackerCard
                          key={item.id}
                          onRemove={() => handleLeaveTracker(item.id)}
                        >
                          <TouchableOpacity
                            activeOpacity={0.88}
                            onPress={() => openTracker(item.id)}
                          >
                            <GlassCard variant="elevated">
                              <View style={styles.trackerCardTop}>
                                <View style={styles.trackerMeta}>
                                  <View style={styles.cardTagRow}>
                                    <Text style={styles.categoryTag}>
                                      {item.category.toUpperCase()}
                                    </Text>
                                    {streak > 0 && (
                                      <View style={styles.streakPill}>
                                        <Ionicons
                                          name="flame"
                                          size={11}
                                          color={PALETTE.copper}
                                        />
                                        <Text style={styles.streakText}>
                                          {streak}d streak
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                  <Text style={styles.trackerTitle}>
                                    {item.title}
                                  </Text>
                                  <Text
                                    style={styles.trackerDesc}
                                    numberOfLines={1}
                                  >
                                    {item.description}
                                  </Text>
                                </View>

                                <View style={styles.cardActionsCol}>
                                  <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() =>
                                      openTracker(item.id, 'All', 'update')
                                    }
                                    style={styles.cardQuickLogBtn}
                                  >
                                    <Text style={styles.cardQuickLogText}>
                                      Log
                                    </Text>
                                    <Ionicons
                                      name="arrow-forward"
                                      size={13}
                                      color={PALETTE.copper}
                                    />
                                  </TouchableOpacity>

                                  {isCustom && (
                                    <TouchableOpacity
                                      activeOpacity={0.8}
                                      onPress={() => {
                                        const raw =
                                          customTrackers.find(
                                            (ct) => ct.id === item.id
                                          ) || null;
                                        setEditingCustomTracker(raw);
                                        setBuilderModalOpen(true);
                                      }}
                                      style={styles.cardEditMiniBtn}
                                    >
                                      <Text style={styles.cardEditMiniText}>
                                        Edit
                                      </Text>
                                    </TouchableOpacity>
                                  )}
                                </View>
                              </View>

                              {sectionsPreview.length > 0 && (
                                <View style={styles.pillarChipsRow}>
                                  {sectionsPreview.map((sec) => (
                                    <View
                                      key={sec}
                                      style={styles.pillarMiniChip}
                                    >
                                      <Text style={styles.pillarMiniText}>
                                        {sec}
                                      </Text>
                                    </View>
                                  ))}
                                </View>
                              )}

                              <View style={styles.trackerFooter}>
                                <ProgressBar
                                  progress={stats.percent}
                                  height={6}
                                  color={
                                    stats.percent >= 80
                                      ? '#789E8A'
                                      : PALETTE.copper
                                  }
                                />
                                <View style={styles.trackerStatsRow}>
                                  <Text style={styles.trackerStatText}>
                                    {stats.completedTasks}/{item.tasks.length}{' '}
                                    milestones
                                  </Text>
                                  <Text style={styles.trackerPercentText}>
                                    {stats.percent}% • {stats.points}/
                                    {item.totalPossiblePoints} pts
                                  </Text>
                                </View>
                              </View>
                            </GlassCard>
                          </TouchableOpacity>
                        </SwipeableTrackerCard>
                      );
                    })}
                  </>
                )}
              </>
            )}

            {activeTab === 'explore' && (
              <View>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Curated Tracks</Text>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      setEditingCustomTracker(null);
                      setBuilderModalOpen(true);
                    }}
                    style={styles.cardQuickLogBtn}
                  >
                    <Ionicons name="add" size={14} color={PALETTE.copper} />
                    <Text style={styles.cardQuickLogText}>Build Custom</Text>
                  </TouchableOpacity>
                </View>

                {curatedBundles.map((bundle) => {
                  const availableIds = bundle.trackerIds.filter((id) =>
                    allTrackersCombined.some((t) => t.id === id)
                  );
                  const allJoined =
                    availableIds.length > 0 &&
                    availableIds.every((id) => joinedTrackerIds.includes(id));

                  return (
                    <GlassCard
                      key={bundle.id}
                      variant="elevated"
                      style={styles.bundleCard}
                    >
                      <Text style={styles.categoryTag}>{bundle.tag}</Text>
                      <Text style={styles.bundleTitle}>{bundle.title}</Text>
                      <Text style={styles.bundleDesc}>{bundle.desc}</Text>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          availableIds.forEach((id) => handleJoinTracker(id));
                          setActiveTab('home');
                        }}
                        style={[
                          styles.bundleBtn,
                          allJoined && { backgroundColor: '#789E8A' },
                        ]}
                      >
                        <Ionicons
                          name={allJoined ? 'checkmark-circle' : 'layers-outline'}
                          size={16}
                          color={PALETTE.obsidian}
                        />
                        <Text style={styles.bundleBtnText}>
                          {allJoined
                            ? 'Track Active on Home'
                            : `Join Track (${availableIds.length} Tracker${availableIds.length > 1 ? 's' : ''
                            })`}
                        </Text>
                      </TouchableOpacity>
                    </GlassCard>
                  );
                })}
              </View>
            )}

            {activeTab === 'search' && (
              <SearchScreen
                allAvailableTrackers={allTrackersCombined}
                joinedTrackerIds={joinedTrackerIds}
                onJoinTracker={handleJoinTracker}
                onOpenJoinedTracker={(trackerId, sec) => {
                  setActiveTab('home');
                  openTracker(trackerId, sec || 'All');
                }}
              />
            )}
          </ScrollView>
        )}

        {/* FLOATING BOTTOM NAVIGATION BAR */}
        {!activeRoutine && (
          <View style={styles.floatingNavContainer}>
            <BlurView intensity={40} tint="dark" style={styles.floatingNavBlur}>
              <View style={styles.floatingNavInner}>
                {(['home', 'explore', 'search'] as TabName[]).map((tab) => {
                  const isActive = activeTab === tab;
                  const iconName =
                    tab === 'home'
                      ? isActive
                        ? 'home'
                        : 'home-outline'
                      : tab === 'explore'
                        ? isActive
                          ? 'compass'
                          : 'compass-outline'
                        : isActive
                          ? 'search'
                          : 'search-outline';

                  return (
                    <TouchableOpacity
                      key={tab}
                      onPress={() => {
                        setActiveTab(tab);
                        setSelectedTrackerId(null);
                      }}
                      style={[styles.navItem, isActive && styles.navItemActive]}
                    >
                      <Ionicons
                        name={iconName}
                        size={22}
                        color={isActive ? PALETTE.obsidian : PALETTE.warmTaupe}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </BlurView>
          </View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradientBg: { flex: 1 },
  alarmRowDivider: {
    paddingBottom: 11,
    marginBottom: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(221, 208, 200, 0.08)',
  },
  orbTopRight: {
    position: 'absolute',
    top: -60,
    right: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(183, 131, 91, 0.16)',
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: 80,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(56, 75, 87, 0.24)',
  },
  container: { flex: 1 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 42 : 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(221, 208, 200, 0.08)',
  },
  appName: {
    fontSize: 24,
    fontWeight: '800',
    color: PALETTE.softSand,
    letterSpacing: -0.5,
  },
  headerSub: { fontSize: 12, color: PALETTE.warmTaupe, marginTop: 1 },
  profileWrapper: { position: 'relative' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: PALETTE.copper,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: PALETTE.copper,
    borderWidth: 2,
    borderColor: PALETTE.obsidian,
  },
  trackerNavHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(221, 208, 200, 0.06)',
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 32, 41, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.14)',
  },
  backPillText: { fontSize: 12.5, fontWeight: '600', color: PALETTE.softSand },
  rightTrackerControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trackerCalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 32, 41, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.18)',
  },
  trackerCalBtnToday: { borderColor: 'rgba(183, 131, 91, 0.55)' },
  trackerCalText: { fontSize: 12, fontWeight: '700', color: PALETTE.softSand },
  todayMiniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PALETTE.copper,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: 'rgba(13, 17, 20, 0.75)',
    borderRadius: 20,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.14)',
  },
  segmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 17,
  },
  segmentBtnActive: { backgroundColor: PALETTE.copper },
  segmentText: { fontSize: 11.5, fontWeight: '600', color: PALETTE.warmTaupe },
  segmentTextActive: { color: PALETTE.obsidian, fontWeight: '800' },
  sectionPillsWrapper: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(221, 208, 200, 0.06)',
  },
  sectionPillsScroll: { paddingHorizontal: 20, paddingVertical: 10, gap: 8 },
  sectionPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(18, 32, 41, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.12)',
  },
  sectionPillActive: {
    backgroundColor: PALETTE.softSand,
    borderColor: PALETTE.softSand,
  },
  sectionPillText: { fontSize: 12, fontWeight: '600', color: PALETTE.warmTaupe },
  sectionPillTextActive: { color: PALETTE.obsidian, fontWeight: '800' },
  scrollContent: { padding: 20, paddingBottom: 110 },
  cleanEmptyHomeCard: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 20,
    marginTop: 24,
  },
  emptyIconRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(183, 131, 91, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  cleanHomeTitle: { fontSize: 20, fontWeight: '800', color: PALETTE.softSand },
  cleanHomeSub: {
    fontSize: 13,
    color: PALETTE.warmTaupe,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    marginBottom: 20,
  },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PALETTE.copper,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 15,
  },
  browseBtnText: { fontSize: 14, fontWeight: '800', color: PALETTE.obsidian },
  homeHeroCard: { marginBottom: 20 },
  homeHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  homeHeroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.warmTaupe,
    letterSpacing: 0.9,
  },
  homeHeroScore: {
    fontSize: 28,
    fontWeight: '800',
    color: PALETTE.softSand,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  homeHeroPts: { fontSize: 13, fontWeight: '600', color: PALETTE.warmTaupe },
  homeBandBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(183, 131, 91, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.38)',
  },
  homeBandBadgeGood: {
    backgroundColor: 'rgba(120, 158, 138, 0.16)',
    borderColor: 'rgba(120, 158, 138, 0.42)',
  },
  homeBandText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: PALETTE.copper,
    letterSpacing: 0.7,
  },
  homeKpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1519',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.1)',
    marginTop: 14,
    marginBottom: 14,
  },
  homeKpiCell: { flex: 1, alignItems: 'center' },
  homeKpiLbl: {
    fontSize: 9,
    fontWeight: '800',
    color: PALETTE.warmTaupe,
    letterSpacing: 0.7,
  },
  homeKpiVal: {
    fontSize: 15,
    fontWeight: '800',
    color: PALETTE.softSand,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  homeKpiDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(221, 208, 200, 0.1)',
  },
  homeQuickActions: { flexDirection: 'row', gap: 10 },
  homePrimaryQuickBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PALETTE.copper,
    paddingVertical: 11,
    borderRadius: 12,
  },
  homePrimaryQuickText: {
    fontSize: 13,
    fontWeight: '800',
    color: PALETTE.obsidian,
  },
  homeSecondaryQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(13, 17, 20, 0.6)',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.16)',
  },
  homeSecondaryQuickText: {
    fontSize: 13,
    fontWeight: '700',
    color: PALETTE.softSand,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE.softSand,
    marginBottom: 12,
  },
  sectionCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PALETTE.warmTaupe,
    marginBottom: 12,
  },
  trackerCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  trackerMeta: { flex: 1, paddingRight: 12 },
  cardTagRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryTag: {
    fontSize: 10,
    fontWeight: '700',
    color: PALETTE.copper,
    letterSpacing: 1.2,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(183, 131, 91, 0.16)',
  },
  streakText: { fontSize: 10, fontWeight: '800', color: PALETTE.copper },
  trackerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: PALETTE.softSand,
    marginTop: 4,
  },
  trackerDesc: { fontSize: 13, color: PALETTE.warmTaupe, marginTop: 3 },
  cardActionsCol: { alignItems: 'flex-end', gap: 6 },
  cardQuickLogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(183, 131, 91, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.35)',
  },
  cardQuickLogText: {
    fontSize: 12,
    fontWeight: '800',
    color: PALETTE.copper,
  },
  cardEditMiniBtn: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 7,
    backgroundColor: 'rgba(13, 17, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.14)',
  },
  cardEditMiniText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: PALETTE.warmTaupe,
  },
  pillarChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  pillarMiniChip: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 7,
    backgroundColor: 'rgba(13, 17, 20, 0.45)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.08)',
  },
  pillarMiniText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: PALETTE.warmTaupe,
  },
  trackerFooter: { gap: 8 },
  trackerStatsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  trackerStatText: { fontSize: 12, color: PALETTE.warmTaupe },
  trackerPercentText: { fontSize: 12, fontWeight: '700', color: PALETTE.softSand },
  dashboardTitleBlock: { marginBottom: 16 },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  bandPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(183, 131, 91, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.4)',
  },
  bandPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.copper,
    letterSpacing: 0.8,
  },
  detailTitle: { fontSize: 22, fontWeight: '800', color: PALETTE.softSand },
  detailDesc: { fontSize: 13, color: PALETTE.warmTaupe, marginTop: 3 },
  courseLaunchCard: { marginBottom: 14 },
  courseLaunchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  courseLaunchEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    color: PALETTE.copper,
    letterSpacing: 0.9,
  },
  courseLaunchTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: PALETTE.softSand,
    marginTop: 2,
  },
  courseLaunchSub: { fontSize: 12, color: PALETTE.warmTaupe, marginTop: 2 },
  courseLaunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PALETTE.copper,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  courseLaunchBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: PALETTE.obsidian,
  },
  u365QuickRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  u365QuickFillBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: PALETTE.copper,
    paddingVertical: 10,
    borderRadius: 11,
  },
  u365QuickFillText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PALETTE.obsidian,
  },
  u365PythonBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0B0F12',
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.4)',
  },
  u365PythonText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: PALETTE.copper,
  },
  priorityPinCard: { marginBottom: 12 },
  priorityPinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  priorityPinTag: {
    fontSize: 9.5,
    fontWeight: '800',
    color: PALETTE.copper,
    letterSpacing: 0.8,
  },
  priorityPinText: { fontSize: 12.5, color: PALETTE.softSand, lineHeight: 18 },
  sectionBlock: { marginBottom: 18 },
  updateSectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: PALETTE.copper,
    marginBottom: 10,
    letterSpacing: 0.4,
  },
  instructionCard: { marginBottom: 18 },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  instructionHeading: { fontSize: 14, fontWeight: '700', color: PALETTE.softSand },
  instructionText: { fontSize: 12.5, color: PALETTE.warmTaupe, lineHeight: 19 },
  boldSand: { color: PALETTE.softSand, fontWeight: '700' },
  utilityActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  editSchemaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: 'rgba(183, 131, 91, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(183, 131, 91, 0.4)',
  },
  editSchemaText: { fontSize: 11.5, color: PALETTE.copper, fontWeight: '700' },
  clearAllDataBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: 'rgba(200, 109, 99, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(200, 109, 99, 0.4)',
  },
  clearAllDataText: { fontSize: 11.5, color: '#E08E85', fontWeight: '700' },
  leaveTrackerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: 'rgba(13, 17, 20, 0.5)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.16)',
  },
  leaveTrackerText: { fontSize: 11.5, color: PALETTE.warmTaupe, fontWeight: '600' },
  secondaryGlassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    marginTop: 6,
    backgroundColor: 'rgba(56, 75, 87, 0.38)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.2)',
  },
  secondaryGlassBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: PALETTE.softSand,
  },
  bundleCard: { marginBottom: 14 },
  bundleTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: PALETTE.softSand,
    marginTop: 4,
  },
  bundleDesc: {
    fontSize: 13,
    color: PALETTE.warmTaupe,
    marginTop: 4,
    lineHeight: 19,
    marginBottom: 14,
  },
  bundleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: PALETTE.copper,
    paddingVertical: 12,
    borderRadius: 13,
  },
  bundleBtnText: { fontSize: 13.5, fontWeight: '800', color: PALETTE.obsidian },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 10, 0.72)',
  },
  profileSheet: {
    backgroundColor: '#131A1F',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.16)',
  },
  grabHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(221, 208, 200, 0.25)',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: PALETTE.softSand },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(221, 208, 200, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileStatsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  profileStatBox: {
    flex: 1,
    backgroundColor: '#0B0F12',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.1)',
  },
  profileStatVal: { fontSize: 17, fontWeight: '800', color: PALETTE.softSand },
  profileStatLbl: { fontSize: 11, color: PALETTE.warmTaupe, marginTop: 2 },
  settingsSectionLbl: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.warmTaupe,
    letterSpacing: 1,
    marginBottom: 8,
  },
  settingsCard: {
    backgroundColor: '#0B0F12',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.12)',
    marginBottom: 16,
  },
  reminderToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingRight: 10,
  },
  reminderIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(221, 208, 200, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderIconBoxActive: {
    backgroundColor: PALETTE.copper,
  },
  reminderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: PALETTE.softSand,
  },
  reminderSub: {
    fontSize: 11.5,
    color: PALETTE.warmTaupe,
    marginTop: 1,
  },
  scheduleSummaryRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(221, 208, 200, 0.08)',
  },
  scheduleChip: {
    flex: 1,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(221, 208, 200, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.08)',
    alignItems: 'center',
  },
  scheduleChipActive: {
    backgroundColor: 'rgba(183, 131, 91, 0.12)',
    borderColor: 'rgba(183, 131, 91, 0.3)',
  },
  scheduleChipFinal: {
    backgroundColor: 'rgba(200, 109, 99, 0.14)',
    borderColor: 'rgba(200, 109, 99, 0.35)',
  },
  scheduleChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: PALETTE.warmTaupe,
    fontVariant: ['tabular-nums'],
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PALETTE.copper,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  exportBtnText: { fontSize: 13.5, fontWeight: '800', color: PALETTE.obsidian },
  importLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: PALETTE.warmTaupe,
    letterSpacing: 0.9,
    marginBottom: 7,
  },
  jsonPasteBox: {
    backgroundColor: '#0B0F12',
    borderRadius: 12,
    padding: 12,
    minHeight: 78,
    fontSize: 12,
    color: PALETTE.softSand,
    borderWidth: 1,
    borderColor: 'rgba(221, 208, 200, 0.14)',
    marginBottom: 12,
    textAlignVertical: 'top',
  },
  importBtn: {
    backgroundColor: PALETTE.softSand,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  importBtnText: { fontSize: 13.5, fontWeight: '800', color: PALETTE.obsidian },
  floatingNavContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 28 : 20,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  floatingNavBlur: {
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 1,
    borderTopColor: 'rgba(221, 208, 200, 0.25)',
    borderColor: 'rgba(221, 208, 200, 0.12)',
  },
  floatingNavInner: {
    flexDirection: 'row',
    backgroundColor: 'rgba(18, 32, 41, 0.65)',
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 12,
  },
  navItem: {
    width: 48,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navItemActive: { backgroundColor: PALETTE.softSand },
});