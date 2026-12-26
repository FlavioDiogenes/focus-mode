import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import type { SQLiteDatabase } from "expo-sqlite";
import { initDatabase } from "./src/database/db";
import { getAllCategories } from "./src/database/repositories/categoryRepo";
import { getTasks } from "./src/database/repositories/taskRepo";
import {
  getFocusSessions,
  getSessionCountByRange,
  getTotalFocusSecondsByRange,
  getTotalSessionCount,
} from "./src/database/repositories/sessionRepo";
import type { Category, FocusSession, Task } from "./src/types/models";
import { getLocalDayUtcRange } from "./src/utils/date";
import { formatTime } from "./src/utils/timer";
import { TimerProvider, useTimer } from "./src/context/TimerContext";
import { TimerScreen } from "./src/screens/TimerScreen";
import { TasksScreen } from "./src/screens/TasksScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";

type ActiveTab = "timer" | "tasks" | "history";

interface AppShellProps {
  db: SQLiteDatabase;
  categories: Category[];
  tasks: Task[];
  sessions: FocusSession[];
  todayTotalSeconds: number;
  todaySessionCount: number;
  totalSessionCount: number;
  onDataChanged: () => Promise<void>;
}

function AppShell({
  db,
  categories,
  tasks,
  sessions,
  todayTotalSeconds,
  todaySessionCount,
  totalSessionCount,
  onDataChanged,
}: AppShellProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>("timer");
  const { isRunning, remainingSeconds } = useTimer();

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>FocusMode</Text>
        {isRunning && activeTab !== "timer" && (
          <Pressable
            onPress={() => setActiveTab("timer")}
            style={styles.runningBadge}
          >
            <View style={styles.runningDot} />
            <Text style={styles.runningText}>
              {formatTime(remainingSeconds)}
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.body}>
        {activeTab === "timer" && (
          <TimerScreen categories={categories} tasks={tasks} />
        )}
        {activeTab === "tasks" && (
          <TasksScreen
            db={db}
            categories={categories}
            tasks={tasks}
            onTasksChanged={onDataChanged}
          />
        )}
        {activeTab === "history" && (
          <HistoryScreen
            sessions={sessions}
            categories={categories}
            tasks={tasks}
            todayTotalSeconds={todayTotalSeconds}
            todaySessionCount={todaySessionCount}
            totalSessionCount={totalSessionCount}
          />
        )}
      </View>

      <View style={styles.tabBar}>
        {(
          [
            { key: "timer", label: "Foco" },
            { key: "tasks", label: "Tarefas" },
            { key: "history", label: "Histórico" },
          ] as { key: ActiveTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={styles.tabItem}
            >
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
              {active && <View style={styles.tabIndicator} />}
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [todayTotalSeconds, setTodayTotalSeconds] = useState(0);
  const [todaySessionCount, setTodaySessionCount] = useState(0);
  const [totalSessionCount, setTotalSessionCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async (database: SQLiteDatabase) => {
    const { startIso, endIso } = getLocalDayUtcRange();
    const [
      loadedCategories,
      loadedTasks,
      loadedSessions,
      todaySeconds,
      todayCount,
      totalCount,
    ] = await Promise.all([
      getAllCategories(database),
      getTasks(database),
      getFocusSessions(database),
      getTotalFocusSecondsByRange(database, startIso, endIso),
      getSessionCountByRange(database, startIso, endIso),
      getTotalSessionCount(database),
    ]);

    setCategories(loadedCategories);
    setTasks(loadedTasks);
    setSessions(loadedSessions);
    setTodayTotalSeconds(todaySeconds);
    setTodaySessionCount(todayCount);
    setTotalSessionCount(totalCount);
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const database = await initDatabase();
        setDb(database);
        await refreshData(database);
      } catch (err) {
        console.error("Erro ao inicializar banco:", err);
        setError(err instanceof Error ? err.message : "Erro desconhecido");
      }
    }

    void bootstrap();
  }, [refreshData]);

  const handleDataChanged = useCallback(async () => {
    if (!db) {
      return;
    }
    try {
      await refreshData(db);
    } catch (err) {
      console.error("Erro ao atualizar dados:", err);
    }
  }, [db, refreshData]);

  if (error) {
    return (
      <SafeAreaView style={styles.center}>
        <StatusBar style="light" />
        <Text style={styles.errorText}>Erro ao iniciar: {error}</Text>
      </SafeAreaView>
    );
  }

  if (!db) {
    return (
      <SafeAreaView style={styles.center}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#3B82F6" />
      </SafeAreaView>
    );
  }

  return (
    <TimerProvider
      db={db}
      categories={categories}
      tasks={tasks}
      onSessionSaved={handleDataChanged}
    >
      <AppShell
        db={db}
        categories={categories}
        tasks={tasks}
        sessions={sessions}
        todayTotalSeconds={todayTotalSeconds}
        todaySessionCount={todaySessionCount}
        totalSessionCount={totalSessionCount}
        onDataChanged={handleDataChanged}
      />
    </TimerProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0F1115",
    paddingTop:
      Platform.OS === "android" ? (RNStatusBar.currentHeight ?? 24) : 0,
  },
  center: {
    flex: 1,
    backgroundColor: "#0F1115",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorText: { color: "#EF4444", fontSize: 15, textAlign: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1F2430",
  },
  headerTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
  runningBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1E3A5F",
    borderWidth: 1,
    borderColor: "#3B82F6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  runningDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  runningText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  body: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#151821",
    borderTopWidth: 1,
    borderTopColor: "#1F2430",
    paddingBottom: Platform.OS === "ios" ? 10 : 6,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
  },
  tabLabel: { color: "#6B7280", fontSize: 14, fontWeight: "600" },
  tabLabelActive: { color: "#3B82F6" },
  tabIndicator: {
    marginTop: 4,
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#3B82F6",
  },
});
