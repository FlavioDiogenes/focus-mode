import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { SQLiteDatabase } from "expo-sqlite";
import type {
  Category,
  Task,
  TaskPriority,
  TaskScope,
} from "../types/models";
import {
  createTask,
  deleteTask,
  toggleTaskCompletion,
} from "../database/repositories/taskRepo";
import { formatDurationMinutes, getTodayIsoDate } from "../utils/date";

interface TasksScreenProps {
  db: SQLiteDatabase;
  categories: Category[];
  tasks: Task[];
  onTasksChanged: () => Promise<void>;
}

const PRIORITIES: { value: TaskPriority; label: string; color: string }[] = [
  { value: "low", label: "Baixa", color: "#10B981" },
  { value: "medium", label: "Média", color: "#F59E0B" },
  { value: "high", label: "Alta", color: "#EF4444" },
];

const ESTIMATE_OPTIONS = [15, 25, 50];

export function TasksScreen({
  db,
  categories,
  tasks,
  onTasksChanged,
}: TasksScreenProps) {
  const [scope, setScope] = useState<TaskScope>("daily");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [categoryId, setCategoryId] = useState<number | null>(
    categories[0]?.id ?? null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (categories.length === 0) {
      if (categoryId !== null) {
        setCategoryId(null);
      }
      return;
    }

    const exists = categories.some((c) => c.id === categoryId);
    if (!exists) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const filteredTasks = tasks.filter((task) => task.scope === scope);
  const pendingMinutes = filteredTasks
    .filter((task) => task.is_completed === 0)
    .reduce((sum, task) => sum + task.estimated_minutes, 0);

  const handleAddTask = async () => {
    if (isSubmitting) {
      return;
    }

    const trimmed = title.trim();
    if (!trimmed) {
      Alert.alert("Campo obrigatório", "Digite o nome da tarefa.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createTask(db, {
        title: trimmed,
        scope,
        target_date: getTodayIsoDate(),
        priority,
        estimated_minutes: estimatedMinutes,
        category_id: categoryId,
      });

      setTitle("");
      await onTasksChanged();
    } catch (err) {
      console.error("Erro ao criar tarefa:", err);
      Alert.alert("Erro", "Não foi possível salvar a tarefa.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (task: Task) => {
    try {
      await toggleTaskCompletion(db, task.id, task.is_completed === 0);
      await onTasksChanged();
    } catch (err) {
      console.error("Erro ao atualizar tarefa:", err);
      Alert.alert("Erro", "Não foi possível atualizar o status da tarefa.");
    }
  };

  const confirmDelete = (task: Task) => {
    Alert.alert(
      "Excluir tarefa",
      `Deseja realmente excluir "${task.title}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await deleteTask(db, task.id);
                await onTasksChanged();
              } catch (err) {
                console.error("Erro ao excluir tarefa:", err);
                Alert.alert("Erro", "Não foi possível excluir a tarefa.");
              }
            })();
          },
        },
      ]
    );
  };

  const getCategory = (id: number | null) =>
    categories.find((c) => c.id === id);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.scopeBar}>
        {(["daily", "weekly"] as TaskScope[]).map((item) => {
          const active = scope === item;
          return (
            <Pressable
              key={item}
              onPress={() => setScope(item)}
              style={[styles.scopeTab, active && styles.scopeTabActive]}
            >
              <Text
                style={[styles.scopeTabText, active && styles.scopeTabTextActive]}
              >
                {item === "daily" ? "Diárias" : "Semanais"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Tempo Estimado Pendente</Text>
        <Text style={styles.summaryValue}>
          {formatDurationMinutes(pendingMinutes * 60)}
        </Text>
      </View>

      <View style={styles.formCard}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Nova tarefa..."
          placeholderTextColor="#6B7280"
          style={styles.input}
        />

        <View style={styles.optionsRow}>
          {PRIORITIES.map((p) => {
            const active = priority === p.value;
            return (
              <Pressable
                key={p.value}
                onPress={() => setPriority(p.value)}
                style={[
                  styles.smallChip,
                  active && { borderColor: p.color, backgroundColor: "#1F2937" },
                ]}
              >
                <Text style={[styles.smallChipText, active && { color: p.color }]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}

          {ESTIMATE_OPTIONS.map((min) => {
            const active = estimatedMinutes === min;
            return (
              <Pressable
                key={min}
                onPress={() => setEstimatedMinutes(min)}
                style={[styles.smallChip, active && styles.smallChipActive]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    active && styles.smallChipTextActive,
                  ]}
                >
                  {min}m
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.optionsRow}>
          {categories.map((cat) => {
            const active = categoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategoryId(cat.id)}
                style={[
                  styles.smallChip,
                  active && { borderColor: cat.color, backgroundColor: "#1F2937" },
                ]}
              >
                <Text
                  style={[
                    styles.smallChipText,
                    active && styles.smallChipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          disabled={isSubmitting}
          onPress={() => void handleAddTask()}
          style={[styles.addButton, isSubmitting && { opacity: 0.6 }]}
        >
          <Text style={styles.addButtonText}>
            {isSubmitting ? "Adicionando..." : "Adicionar Tarefa"}
          </Text>
        </Pressable>
      </View>

      {filteredTasks.length === 0 ? (
        <Text style={styles.emptyText}>
          Nenhuma tarefa {scope === "daily" ? "diária" : "semanal"} cadastrada.
        </Text>
      ) : (
        <View style={styles.list}>
          {filteredTasks.map((task) => {
            const done = task.is_completed === 1;
            const cat = getCategory(task.category_id);
            const prio = PRIORITIES.find((p) => p.value === task.priority);

            return (
              <View key={task.id} style={styles.taskCard}>
                <Pressable
                  onPress={() => handleToggle(task)}
                  style={[styles.checkbox, done && styles.checkboxDone]}
                >
                  {done && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>

                <View style={styles.taskBody}>
                  <Text style={[styles.taskTitle, done && styles.taskTitleDone]}>
                    {task.title}
                  </Text>
                  <View style={styles.metaRow}>
                    {cat && (
                      <Text style={[styles.metaTag, { color: cat.color }]}>
                        {cat.name}
                      </Text>
                    )}
                    <Text style={[styles.metaTag, { color: prio?.color ?? "#9CA3AF" }]}>
                      • {prio?.label}
                    </Text>
                    <Text style={styles.metaTag}>
                      • {task.estimated_minutes}m
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => confirmDelete(task)}
                  style={styles.deleteButton}
                >
                  <Text style={styles.deleteButtonText}>✕</Text>
                </Pressable>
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
  scopeBar: {
    flexDirection: "row",
    backgroundColor: "#1A1D24",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  scopeTab: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 8 },
  scopeTabActive: { backgroundColor: "#3B82F6" },
  scopeTabText: { color: "#9CA3AF", fontWeight: "600", fontSize: 14 },
  scopeTabTextActive: { color: "#FFFFFF" },
  summaryCard: {
    backgroundColor: "#1A1D24",
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  summaryLabel: { color: "#9CA3AF", fontSize: 14 },
  summaryValue: { color: "#3B82F6", fontSize: 20, fontWeight: "700" },
  formCard: {
    backgroundColor: "#1A1D24",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  input: {
    backgroundColor: "#0F1115",
    color: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  optionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  smallChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#0F1115",
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  smallChipActive: { borderColor: "#3B82F6", backgroundColor: "#1E3A5F" },
  smallChipText: { color: "#9CA3AF", fontSize: 12, fontWeight: "600" },
  smallChipTextActive: { color: "#FFFFFF" },
  addButton: {
    backgroundColor: "#3B82F6",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 4,
  },
  addButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  emptyText: { color: "#6B7280", textAlign: "center", marginTop: 24 },
  list: { gap: 10 },
  taskCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1A1D24",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2F3A",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#4B5563",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  checkboxDone: { backgroundColor: "#10B981", borderColor: "#10B981" },
  checkmark: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  taskBody: { flex: 1 },
  taskTitle: { color: "#F3F4F6", fontSize: 15, fontWeight: "600" },
  taskTitleDone: { textDecorationLine: "line-through", color: "#6B7280" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  metaTag: { color: "#9CA3AF", fontSize: 12 },
  deleteButton: { padding: 6, marginLeft: 8 },
  deleteButtonText: { color: "#EF4444", fontSize: 16, fontWeight: "700" },
});
