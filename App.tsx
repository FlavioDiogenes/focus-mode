import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  SafeAreaView,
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
  getTotalFocusSecondsByDate,
} from "./src/database/repositories/sessionRepo";
import type { Category, FocusSession, Task } from "./src/types/models";
import { getTodayIsoDate } from "./src/utils/date";
import { TimerScreen } from "./src/screens/TimerScreen";
import { TasksScreen } from "./src/screens/TasksScreen";
import { HistoryScreen } from "./src/screens/HistoryScreen";

type ActiveTab = "timer" | "tasks" | "history";

export default function App() {
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("timer");
  const [categories, setCategories] = useState<Category[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [todayTotalSeconds, setTodayTotalSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async (database: SQLiteDatabase) => {
    const [loadedCategories, loadedTasks, loadedSessions, todaySeconds] =
      await Promise.all([
        getAllCategories(database),
        getTasks(database),
        getFocusSessions(database),
        getTotalFocusSecondsByDate(database, getTodayIsoDate()),
      ]);

    setCategories(loadedCategories);
    setTasks(loadedTasks);
    setSessions(loadedSessions);
    setTodayTotalSeconds(todaySeconds);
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
    if (db) {
      await refreshData(db);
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
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>FocusMode</Text>
      </View>

      <View style={styles.body}>
        {activeTab === "timer" && (
          <TimerScreen
            db={db}
            categories={categories}
            tasks={tasks}
            onSessionSaved={handleDataChanged}
          />
        )}
        {activeTab === "tasks" && (
          <TasksScreen
            db={db}
            categories={categories}
            tasks={tasks}
            onTasksChanged={handleDataChanged}
          />
        )}
        {activeTab === "history" && (
          <HistoryScreen
            sessions={sessions}
            categories={categories}
            todayTotalSeconds={todayTotalSeconds}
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0F1115",
    paddingTop: Platform.OS === "android" ? 36 : 0,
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
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#1F2430",
  },
  headerTitle: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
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
