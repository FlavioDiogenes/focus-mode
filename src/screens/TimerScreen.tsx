import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { SQLiteDatabase } from "expo-sqlite";
import type { Category, FocusMethod, Task } from "../types/models";
import { createFocusSession } from "../database/repositories/sessionRepo";
import { formatTime, getRemainingSeconds } from "../utils/timer";

interface TimerScreenProps {
  db: SQLiteDatabase;
  categories: Category[];
  tasks: Task[];
  onSessionSaved: () => Promise<void>;
}

interface PresetOption {
  label: string;
  minutes: number;
  method: FocusMethod;
}

const PRESETS: PresetOption[] = [
  { label: "Pomodoro 25m", minutes: 25, method: "pomodoro" },
  { label: "Deep 50m", minutes: 50, method: "custom" },
  { label: "Rápido 5m", minutes: 5, method: "custom" },
];

export function TimerScreen({
  db,
  categories,
  tasks,
  onSessionSaved,
}: TimerScreenProps) {
  const [selectedPreset, setSelectedPreset] = useState<PresetOption>(PRESETS[0]);
  const [remainingSeconds, setRemainingSeconds] = useState(
    PRESETS[0].minutes * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    categories[0]?.id ?? null
  );
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const targetEndMsRef = useRef<number | null>(null);
  const sessionStartIsoRef = useRef<string | null>(null);
  const isSavingRef = useRef(false);

  const plannedSeconds = selectedPreset.minutes * 60;
  const elapsedSeconds = Math.max(0, plannedSeconds - remainingSeconds);
  const pendingTasks = tasks.filter((t) => t.is_completed === 0);

  useEffect(() => {
    if (selectedCategoryId === null && categories.length > 0) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  const persistSession = async (
    durationSeconds: number,
    completedFullCycle: boolean
  ) => {
    if (isSavingRef.current || durationSeconds <= 0) {
      return;
    }

    isSavingRef.current = true;
    try {
      const endedAt = new Date().toISOString();
      const startedAt =
        sessionStartIsoRef.current ??
        new Date(Date.now() - durationSeconds * 1000).toISOString();

      await createFocusSession(db, {
        method: selectedPreset.method,
        category_id: selectedCategoryId,
        task_id: selectedTaskId,
        duration_seconds: durationSeconds,
        planned_seconds: plannedSeconds,
        completed_full_cycle: completedFullCycle,
        started_at: startedAt,
        ended_at: endedAt,
      });

      await onSessionSaved();
    } catch (error) {
      console.error("Erro ao salvar sessão:", error);
      Alert.alert("Erro", "Não foi possível salvar a sessão no banco.");
    } finally {
      sessionStartIsoRef.current = null;
      targetEndMsRef.current = null;
      isSavingRef.current = false;
    }
  };

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const intervalId = setInterval(() => {
      if (targetEndMsRef.current === null) {
        return;
      }

      const nextRemaining = getRemainingSeconds(
        Date.now(),
        targetEndMsRef.current
      );
      setRemainingSeconds(nextRemaining);

      if (nextRemaining <= 0) {
        clearInterval(intervalId);
        setIsRunning(false);
        void persistSession(plannedSeconds, true).then(() => {
          setRemainingSeconds(plannedSeconds);
          Alert.alert(
            "Ciclo concluído!",
            `Sessão de ${selectedPreset.minutes} minutos salva no histórico.`
          );
        });
      }
    }, 500);

    return () => clearInterval(intervalId);
  }, [isRunning, plannedSeconds, selectedPreset.minutes]);

  const handleSelectPreset = (preset: PresetOption) => {
    if (isRunning) {
      return;
    }
    setSelectedPreset(preset);
    setRemainingSeconds(preset.minutes * 60);
    sessionStartIsoRef.current = null;
    targetEndMsRef.current = null;
  };

  const handleStartOrPause = () => {
    if (isRunning) {
      if (targetEndMsRef.current !== null) {
        setRemainingSeconds(
          getRemainingSeconds(Date.now(), targetEndMsRef.current)
        );
      }
      targetEndMsRef.current = null;
      setIsRunning(false);
      return;
    }

    if (sessionStartIsoRef.current === null) {
      sessionStartIsoRef.current = new Date().toISOString();
    }
    targetEndMsRef.current = Date.now() + remainingSeconds * 1000;
    setIsRunning(true);
  };

  const handleReset = () => {
    setIsRunning(false);
    targetEndMsRef.current = null;
    sessionStartIsoRef.current = null;
    setRemainingSeconds(plannedSeconds);
  };

  const handleFinishEarly = async () => {
    setIsRunning(false);
    const currentRemaining =
      targetEndMsRef.current !== null
        ? getRemainingSeconds(Date.now(), targetEndMsRef.current)
        : remainingSeconds;
    const realElapsed = Math.max(0, plannedSeconds - currentRemaining);

    if (realElapsed < 5) {
      Alert.alert(
        "Sessão muito curta",
        "Foque pelo menos 5 segundos antes de salvar."
      );
      return;
    }

    await persistSession(realElapsed, false);
    setRemainingSeconds(plannedSeconds);
    Alert.alert("Sessão salva", "Seu tempo parcial foi registrado no histórico.");
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.sectionLabel}>Modo de Foco</Text>
      <View style={styles.rowWrap}>
        {PRESETS.map((preset) => {
          const active = preset.label === selectedPreset.label;
          return (
            <Pressable
              key={preset.label}
              disabled={isRunning}
              onPress={() => handleSelectPreset(preset)}
              style={[
                styles.chip,
                active && styles.chipActive,
                isRunning && styles.chipDisabled,
              ]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.timerCard}>
        <Text style={styles.timerDisplay}>{formatTime(remainingSeconds)}</Text>
        <Text style={styles.timerSubtitle}>
          {isRunning
            ? "Em foco — mantenha o ritmo"
            : elapsedSeconds > 0
              ? "Pausado"
              : "Pronto para começar"}
        </Text>

        <View style={styles.controlsRow}>
          <Pressable
            onPress={handleStartOrPause}
            style={[
              styles.primaryButton,
              isRunning && styles.pauseButton,
            ]}
          >
            <Text style={styles.primaryButtonText}>
              {isRunning
                ? "Pausar"
                : elapsedSeconds > 0
                  ? "Retomar"
                  : "Iniciar"}
            </Text>
          </Pressable>

          {elapsedSeconds > 0 && (
            <>
              <Pressable onPress={handleFinishEarly} style={styles.saveButton}>
                <Text style={styles.secondaryButtonText}>Salvar</Text>
              </Pressable>
              <Pressable onPress={handleReset} style={styles.resetButton}>
                <Text style={styles.secondaryButtonText}>Resetar</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      <Text style={styles.sectionLabel}>Categoria</Text>
      <View style={styles.rowWrap}>
        {categories.map((category) => {
          const active = selectedCategoryId === category.id;
          return (
            <Pressable
              key={category.id}
              onPress={() => setSelectedCategoryId(category.id)}
              style={[
                styles.chip,
                active && { borderColor: category.color, backgroundColor: "#1F2937" },
              ]}
            >
              <View
                style={[styles.dot, { backgroundColor: category.color }]}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionLabel}>Vincular a uma tarefa (opcional)</Text>
      {pendingTasks.length === 0 ? (
        <Text style={styles.emptyHint}>
          Nenhuma tarefa pendente. Crie uma na aba Tarefas.
        </Text>
      ) : (
        <View style={styles.taskList}>
          {pendingTasks.map((task) => {
            const active = selectedTaskId === task.id;
            return (
              <Pressable
                key={task.id}
                onPress={() =>
                  setSelectedTaskId(active ? null : task.id)
                }
                style={[styles.taskOption, active && styles.taskOptionActive]}
              >
                <Text style={styles.taskOptionTitle}>{task.title}</Text>
                <Text style={styles.taskOptionMeta}>
                  {task.estimated_minutes}m
                </Text>
              </Pressable>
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
  sectionLabel: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 10,
    marginTop: 14,
  },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#1A1D24",
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  chipActive: { borderColor: "#3B82F6", backgroundColor: "#1E3A5F" },
  chipDisabled: { opacity: 0.5 },
  chipText: { color: "#9CA3AF", fontSize: 14, fontWeight: "500" },
  chipTextActive: { color: "#FFFFFF" },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  timerCard: {
    marginTop: 20,
    backgroundColor: "#1A1D24",
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  timerDisplay: {
    color: "#FFFFFF",
    fontSize: 64,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  timerSubtitle: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 6,
    marginBottom: 24,
  },
  controlsRow: { flexDirection: "row", gap: 10 },
  primaryButton: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  pauseButton: { backgroundColor: "#F59E0B" },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  saveButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
  },
  resetButton: {
    backgroundColor: "#374151",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
  },
  secondaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  emptyHint: { color: "#6B7280", fontSize: 14 },
  taskList: { gap: 8 },
  taskOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1A1D24",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  taskOptionActive: { borderColor: "#3B82F6", backgroundColor: "#1E293B" },
  taskOptionTitle: { color: "#F3F4F6", fontSize: 15, flex: 1 },
  taskOptionMeta: { color: "#9CA3AF", fontSize: 13, marginLeft: 10 },
});
