import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { initDatabase } from "./src/database/db";
import { getAllCategories } from "./src/database/repositories/categoryRepo";
import { Category } from "./src/types/models";

export default function App() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { 
    async function loadData() {
      try {
        const db = await initDatabase();
        const result = await getAllCategories(db);
        setCategories(result);
      } catch (err) {
        console.error("Erro ao carregar o SQLite:", err);
        setError(err instanceof Error ? err.message : "Erro desconhecido");
      }
    }

    loadData();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.title}>FocusMode — Teste SQLite</Text>

      {error ? (
        <Text style={styles.errorText}>Erro: {error}</Text>
      ) : (
        categories.map((category) => (
          <View key={category.id} style={styles.item}>
            <View
              style={[styles.colorDot, { backgroundColor: category.color }]}
            />
            <Text style={styles.itemText}>
              {category.id} - {category.name}
            </Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  itemText: {
    color: "#E5E7EB",
    fontSize: 16,
  },
  errorText: {
    color: "#EF4444",
    fontSize: 14,
    textAlign: "center",
  },
});
