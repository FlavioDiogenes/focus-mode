import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert, AppState } from "react-native";
import type { SQLiteDatabase } from "expo-sqlite";
import type { Category, FocusMethod, Task } from "../types/models";
import { createFocusSession } from "../database/repositories/sessionRepo";
import { getRemainingSeconds } from "../utils/timer";

export interface PresetOption {
  label: string;
  minutes: number;
  method: FocusMethod;
}

export const PRESETS: PresetOption[] = [
  { label: "Pomodoro 25m", minutes: 25, method: "pomodoro" },
  { label: "Deep 50m", minutes: 50, method: "custom" },
  { label: "Rápido 5m", minutes: 5, method: "custom" },
];

interface TimerContextValue {
  selectedPreset: PresetOption;
  remainingSeconds: number;
  plannedSeconds: number;
  elapsedSeconds: number;
  isRunning: boolean;
  isSaving: boolean;
  selectedCategoryId: number | null;
  selectedTaskId: number | null;
  setSelectedCategoryId: (id: number | null) => void;
  setSelectedTaskId: (id: number | null) => void;
  selectPreset: (preset: PresetOption) => void;
  startOrPause: () => void;
  reset: () => void;
  finishEarly: () => Promise<void>;
}

const TimerContext = createContext<TimerContextValue | null>(null);

interface TimerProviderProps {
  db: SQLiteDatabase;
  categories: Category[];
  tasks: Task[];
  onSessionSaved: () => Promise<void>;
  children: ReactNode;
}

export function TimerProvider({
  db,
  categories,
  tasks,
  onSessionSaved,
  children,
}: TimerProviderProps) {
  const [selectedPreset, setSelectedPreset] = useState<PresetOption>(PRESETS[0]);
  const [remainingSeconds, setRemainingSeconds] = useState(
    PRESETS[0].minutes * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    categories[0]?.id ?? null
  );
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const targetEndMsRef = useRef<number | null>(null);
  const sessionStartIsoRef = useRef<string | null>(null);
  const isSavingRef = useRef(false);

  // Refs sincronizadas para evitar stale closures dentro do setInterval / AppState
  const selectedPresetRef = useRef(selectedPreset);
  const selectedCategoryIdRef = useRef(selectedCategoryId);
  const selectedTaskIdRef = useRef(selectedTaskId);
  const onSessionSavedRef = useRef(onSessionSaved);

  selectedPresetRef.current = selectedPreset;
  selectedCategoryIdRef.current = selectedCategoryId;
  selectedTaskIdRef.current = selectedTaskId;
  onSessionSavedRef.current = onSessionSaved;

  const plannedSeconds = selectedPreset.minutes * 60;
  const elapsedSeconds = Math.max(0, plannedSeconds - remainingSeconds);

  // Mantém a categoria selecionada válida caso a lista de categorias mude
  useEffect(() => {
    if (categories.length === 0) {
      if (selectedCategoryId !== null) {
        setSelectedCategoryId(null);
      }
      return;
    }

    const exists = categories.some((cat) => cat.id === selectedCategoryId);
    if (!exists) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // Limpa selectedTaskId se a tarefa vinculada for concluída ou excluída
  useEffect(() => {
    if (selectedTaskId === null) {
      return;
    }
    const stillPending = tasks.some(
      (task) => task.id === selectedTaskId && task.is_completed === 0
    );
    if (!stillPending) {
      setSelectedTaskId(null);
    }
  }, [tasks, selectedTaskId]);

  const persistSession = useCallback(
    async (
      durationSeconds: number,
      completedFullCycle: boolean,
      endedAtIso?: string
    ): Promise<boolean> => {
      if (isSavingRef.current || durationSeconds <= 0) {
        return false;
      }

      isSavingRef.current = true;
      setIsSaving(true);

      try {
        const preset = selectedPresetRef.current;
        const endedAt = endedAtIso ?? new Date().toISOString();
        const startedAt =
          sessionStartIsoRef.current ??
          new Date(Date.now() - durationSeconds * 1000).toISOString();

        await createFocusSession(db, {
          method: preset.method,
          category_id: selectedCategoryIdRef.current,
          task_id: selectedTaskIdRef.current,
          duration_seconds: durationSeconds,
          planned_seconds: preset.minutes * 60,
          completed_full_cycle: completedFullCycle,
          started_at: startedAt,
          ended_at: endedAt,
        });

        await onSessionSavedRef.current();
        sessionStartIsoRef.current = null;
        targetEndMsRef.current = null;
        return true;
      } catch (error) {
        console.error("Erro ao salvar sessão:", error);
        Alert.alert("Erro", "Não foi possível salvar a sessão no banco.");
        return false;
      } finally {
        isSavingRef.current = false;
        setIsSaving(false);
      }
    },
    [db]
  );

  const tickTimer = useCallback(() => {
    if (targetEndMsRef.current === null) {
      return;
    }

    const now = Date.now();
    const targetEndMs = targetEndMsRef.current;
    const nextRemaining = getRemainingSeconds(now, targetEndMs);
    setRemainingSeconds(nextRemaining);

    if (nextRemaining <= 0) {
      targetEndMsRef.current = null;
      setIsRunning(false);

      const preset = selectedPresetRef.current;
      const presetPlannedSeconds = preset.minutes * 60;
      const accurateEndedAt = new Date(Math.min(now, targetEndMs)).toISOString();

      void persistSession(presetPlannedSeconds, true, accurateEndedAt).then(
        (saved) => {
          if (saved) {
            setRemainingSeconds(presetPlannedSeconds);
            Alert.alert(
              "Ciclo concluído!",
              `Sessão de ${preset.minutes} minutos salva no histórico.`
            );
          }
        }
      );
    }
  }, [persistSession]);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const intervalId = setInterval(tickTimer, 500);
    const appStateSubscription = AppState.addEventListener(
      "change",
      (nextState) => {
        if (nextState === "active") {
          tickTimer();
        }
      }
    );

    return () => {
      clearInterval(intervalId);
      appStateSubscription.remove();
    };
  }, [isRunning, tickTimer]);

  const selectPreset = useCallback(
    (preset: PresetOption) => {
      if (isRunning) {
        return;
      }
      setSelectedPreset(preset);
      setRemainingSeconds(preset.minutes * 60);
      sessionStartIsoRef.current = null;
      targetEndMsRef.current = null;
    },
    [isRunning]
  );

  const startOrPause = useCallback(() => {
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

    if (remainingSeconds <= 0) {
      return;
    }

    if (sessionStartIsoRef.current === null) {
      sessionStartIsoRef.current = new Date().toISOString();
    }
    targetEndMsRef.current = Date.now() + remainingSeconds * 1000;
    setIsRunning(true);
  }, [isRunning, remainingSeconds]);

  const reset = useCallback(() => {
    setIsRunning(false);
    targetEndMsRef.current = null;
    sessionStartIsoRef.current = null;
    setRemainingSeconds(selectedPresetRef.current.minutes * 60);
  }, []);

  const finishEarly = useCallback(async () => {
    const presetPlannedSeconds = selectedPresetRef.current.minutes * 60;
    const currentRemaining =
      targetEndMsRef.current !== null
        ? getRemainingSeconds(Date.now(), targetEndMsRef.current)
        : remainingSeconds;
    const realElapsed = Math.max(0, presetPlannedSeconds - currentRemaining);

    if (realElapsed < 5) {
      Alert.alert(
        "Sessão muito curta",
        "Foque pelo menos 5 segundos antes de salvar."
      );
      return;
    }

    setIsRunning(false);
    targetEndMsRef.current = null;
    setRemainingSeconds(currentRemaining);

    const saved = await persistSession(realElapsed, false);
    if (saved) {
      setRemainingSeconds(presetPlannedSeconds);
      Alert.alert(
        "Sessão salva",
        "Seu tempo parcial foi registrado no histórico."
      );
    }
  }, [persistSession, remainingSeconds]);

  return (
    <TimerContext.Provider
      value={{
        selectedPreset,
        remainingSeconds,
        plannedSeconds,
        elapsedSeconds,
        isRunning,
        isSaving,
        selectedCategoryId,
        selectedTaskId,
        setSelectedCategoryId,
        setSelectedTaskId,
        selectPreset,
        startOrPause,
        reset,
        finishEarly,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer(): TimerContextValue {
  const ctx = useContext(TimerContext);
  if (!ctx) {
    throw new Error("useTimer deve ser usado dentro de um TimerProvider");
  }
  return ctx;
}
