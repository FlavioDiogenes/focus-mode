import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Category, FocusSession, Task } from "../types/models";
import { formatDurationMinutes } from "../utils/date";
import { formatTime } from "../utils/timer";

interface HistoryScreenProps {
  sessions: FocusSession[];
  categories: Category[];
  tasks: Task[];
  todayTotalSeconds: number;
  todaySessionCount: number;
  totalSessionCount: number;
}

export function HistoryScreen({
  sessions,
  categories,
  tasks,
  todayTotalSeconds,
  todaySessionCount,
  totalSessionCount,
}: HistoryScreenProps) {
  const getCategory = (id: number | null) =>
    categories.find((c) => c.id === id);

  const getTask = (id: number | null) => tasks.find((t) => t.id === id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>Total Focado Hoje</Text>
        <Text style={styles.heroValue}>
          {formatDurationMinutes(todayTotalSeconds)}
        </Text>
        <Text style={styles.heroSub}>
          {todaySessionCount} sessão(ões) hoje • {totalSessionCount} no histórico
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Sessões Recentes</Text>

      {sessions.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhuma sessão registrada ainda. Complete um ciclo na aba Foco.
        </Text>
      ) : (
        <View style={styles.list}>
          {sessions.map((session) => {
            const cat = getCategory(session.category_id);
            const linkedTask = getTask(session.task_id);
            const dateLabel = new Date(session.started_at).toLocaleString([], {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <View key={session.id} style={styles.sessionCard}>
                <View style={styles.sessionLeft}>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: cat?.color ?? "#6B7280" },
                      ]}
                    />
                    <Text style={styles.categoryName}>
                      {cat?.name ?? "Sem categoria"}
                    </Text>
                    {session.completed_full_cycle === 1 && (
                      <Text style={styles.completedBadge}>Ciclo completo</Text>
                    )}
                  </View>
                  {linkedTask && (
                    <Text style={styles.taskLabel} numberOfLines={1}>
                      Tarefa: {linkedTask.title}
                    </Text>
                  )}
                  <Text style={styles.sessionMeta}>
                    {session.method.toUpperCase()} • {dateLabel}
                  </Text>
                </View>

                <Text style={styles.durationText}>
                  {formatTime(session.duration_seconds)}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  heroCard: {
    backgroundColor: "#1A1D24",
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A2F3A",
    marginBottom: 24,
  },
  heroLabel: { color: "#9CA3AF", fontSize: 14, fontWeight: "600" },
  heroValue: {
    color: "#10B981",
    fontSize: 40,
    fontWeight: "700",
    marginVertical: 6,
  },
  heroSub: { color: "#6B7280", fontSize: 13 },
  sectionTitle: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  emptyText: { color: "#6B7280", textAlign: "center", marginTop: 24 },
  list: { gap: 10 },
  sessionCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1A1D24",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  sessionLeft: { flex: 1, paddingRight: 10 },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  categoryName: { color: "#F3F4F6", fontSize: 15, fontWeight: "600" },
  completedBadge: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "#064E3B",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  taskLabel: { color: "#D1D5DB", fontSize: 13, marginTop: 4 },
  sessionMeta: { color: "#9CA3AF", fontSize: 12, marginTop: 4 },
  durationText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});
