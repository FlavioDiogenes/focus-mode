# FocusMode

[![CI](https://github.com/FlavioDiogenes/focus-mode/actions/workflows/ci.yml/badge.svg)](https://github.com/FlavioDiogenes/focus-mode/actions/workflows/ci.yml)
![Expo](https://img.shields.io/badge/Expo-React%20Native-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Offline--First-003B57?logo=sqlite&logoColor=white)
![Jest](https://img.shields.io/badge/Jest-Coverage%20%E2%89%A5%2080%25-C21325?logo=jest&logoColor=white)

Aplicativo mobile **offline-first** de produtividade pessoal desenvolvido com **React Native (Expo)**, **TypeScript** e **SQLite**, unindo gestão de foco, tarefas, hábitos diários com streaks e lembretes locais a uma esteira completa de **Qualidade de Software e CI/CD** no GitHub Actions com EAS Build.

---

## Funcionalidades

O aplicativo é organizado em **5 abas** com persistência 100% local no dispositivo:

### 1. Foco (`TimerScreen`)
* **4 modos de temporização:**
  * **Pomodoro (25m)** e **Deep Work (50m)** prontos para uso.
  * **Personalizado:** definição livre de horas e minutos (ex.: `1h 45m`).
  * **Cronômetro:** contagem progressiva sem limite pré-definido para sessões abertas.
* **Precisão contra drift:** o tempo restante e decorrido é calculado a partir de timestamps reais (`Date.now()`), mantendo a contagem confiável mesmo com pausas ou troca de tela.
* **Registro completo ou parcial:** salva automaticamente ciclos finalizados ou permite salvar sessões parciais no histórico vinculadas a uma **categoria** e, opcionalmente, a uma **tarefa pendente**.

### 2. Tarefas (`TasksScreen`)
* Separação entre tarefas **Diárias** e **Semanais**, com contador de pendências em tempo real.
* Classificação por **prioridade** (*Baixa*, *Média*, *Alta*), **ritmo/duração estimada** (*Rápida*, *Um pouco lenta*, *Demorada*) e **categoria colorida**.
* Marcação de conclusão com registro de timestamp (`completed_at`) e exclusão direta.

### 3. Hábitos (`HabitsScreen`)
* Cadastro de **hábitos recorrentes diários** com barra de progresso da rotina do dia (`concluídos / total` e percentual).
* **Reset automático às 00:00:** os check-ins são gravados por data local (`YYYY-MM-DD`) e a tela recarrega automaticamente na virada da meia-noite e ao retornar o app para primeiro plano (`AppState`), sem precisar recriar os hábitos.
* **Streaks (Sequências):** cálculo automático da sequência atual (`🔥 X dias`) — mantendo a sequência viva caso o hábito tenha sido feito ontem e ainda esteja pendente hoje — e do **recorde pessoal** de cada hábito.

### 4. Histórico (`HistoryScreen`)
* Cards consolidados em **horário local** exibindo o tempo focado **Hoje**, nos **Últimos 7 dias** e em **Este mês**.
* **Resumo por Mês (Horas):** agregação SQL (`strftime` com `localtime`) exibindo o total de horas focadas em cada mês (`Xh YYm`).
* Lista cronológica das sessões recentes com método utilizado, categoria, selo de ciclo concluído e duração formatada (`MM:SS` ou `HH:MM:SS`).

### 5. Ajustes (`CategoriesScreen`)
* **Lembrete Diário Local (`expo-notifications`):** agendamento 100% offline com horário configurável (formato 24h), mensagem personalizável (padrão: *"Dê uma olhada nas suas tarefas do dia!"*), botão para ativar/desativar e disparo de **teste em 5 segundos**, com fallback seguro para o canal padrão do Android.
* **Gestão de Categorias:** criação com seletor de cores e remoção segura mantendo o histórico intacto.

---

## Stack & Ferramentas

| Camada | Tecnologia |
| :--- | :--- |
| **Framework Mobile** | React Native + Expo |
| **Linguagem** | TypeScript |
| **Banco de Dados Local** | SQLite (`expo-sqlite`) |
| **Notificações** | `expo-notifications` (agendamento local offline) |
| **Testes Automatizados** | Jest + `ts-jest` (testes unitários e mocks de repositório) |
| **CI/CD & Build** | GitHub Actions + EAS Build (Expo Application Services) |

---

## Estrutura do Projeto

```text
FocusMode/
├── .github/
│   └── workflows/
│       ├── ci.yml                  # Typecheck + Jest + Coverage Gate (≥ 80%)
│       ├── cd.yml                  # Quality Gate + disparo de build Android no EAS
│       └── release.yml             # Publicação automática de GitHub Releases por tag
├── __tests__/
│   ├── date.test.ts                # Intervalos locais, meia-noite e formatações
│   ├── habitRepo.test.ts           # Queries parametrizadas de hábitos e check-ins
│   ├── repositories.test.ts        # Repositórios de categorias, tarefas e sessões
│   ├── streak.test.ts              # Cálculo de sequência atual, recorde e virada de mês/ano
│   └── timer.test.ts               # Cálculo preciso de tempo restante
├── src/
│   ├── database/
│   │   ├── db.ts                   # Inicialização do SQLite, PRAGMA foreign_keys e seed inicial
│   │   └── repositories/
│   │       ├── categoryRepo.ts
│   │       ├── habitRepo.ts
│   │       ├── sessionRepo.ts
│   │       └── taskRepo.ts
│   ├── screens/
│   │   ├── CategoriesScreen.tsx    # Lembretes diários + CRUD de categorias
│   │   ├── HabitsScreen.tsx        # Rotina diária + Streaks
│   │   ├── HistoryScreen.tsx       # Métricas (hoje, 7 dias, mensal) + sessões recentes
│   │   ├── TasksScreen.tsx         # Tarefas diárias e semanais
│   │   └── TimerScreen.tsx         # Pomodoro, Deep Work, Personalizado e Cronômetro
│   ├── services/
│   │   └── notifications.ts        # Agendamento, cancelamento e teste de notificações locais
│   ├── types/
│   │   └── models.ts               # Tipagens de domínio e DTOs de entrada
│   └── utils/
│       ├── date.ts                 # Helpers de data local e formatação de horas/relógio
│       ├── streak.ts               # Regras puras de cálculo de streaks
│       └── timer.ts                # Regras puras do temporizador
├── App.tsx                         # Navegação por abas, estado global e timer de meia-noite
├── app.json                        # Configurações do app Expo/Android
└── eas.json                        # Perfis de build Android (preview APK / production AAB)
```

---

## Modelagem de Dados (SQLite)

O banco `focusmode.db` roda com integridade referencial ativa (`PRAGMA foreign_keys = ON`) e 5 tabelas relacionais:

* **`categories`**: armazena categorias únicas com cor em hexadecimal (inicia com *Faculdade*, *Inglês* e *Projetos*).
* **`tasks`**: vinculada a `categories` com `ON DELETE SET NULL`, preservando tarefas mesmo se a categoria for removida.
* **`focus_sessions`**: registra método (`pomodoro`, `custom`, `stopwatch`), duração real, tempo planejado, vínculo opcional com categoria/tarefa (`ON DELETE SET NULL`) e timestamps ISO.
* **`habits`**: armazena os hábitos recorrentes cadastrados pelo usuário.
* **`habit_logs`**: histórico de check-ins com restrição `UNIQUE(habit_id, completed_date)` (evitando duplicidade no mesmo dia) e `ON DELETE CASCADE` ao remover um hábito.

---

## Engenharia de Qualidade & Esteira CI/CD

O repositório foi estruturado seguindo boas práticas de integração e entrega contínua:

1. **Integração Contínua (`ci.yml`):**
   * Executada automaticamente em `push` na `main` e em todos os `pull_request`.
   * Roda em paralelo os jobs **`TypeScript Check`** (`npm run typecheck`) e **`Unit Tests & Coverage Gate`** (`npm run test:ci`).
   * Possui cache de dependências npm, controle de concorrência (`concurrency` com cancelamento de execuções obsoletas), resumo no GitHub Step Summary e upload do relatório de cobertura como artefato.
   * **Quality Gate:** exige cobertura mínima de **80%** em utilitários de regra de negócio e repositórios de dados.
2. **Governança de Branch (Ruleset na `main`):**
   * Bloqueia force pushes e exclusão da branch principal.
   * Exige abertura de Pull Request e aprovação obrigatória dos checks de CI antes do merge.
3. **Entrega Contínua (`cd.yml`):**
   * Disparada manualmente (`workflow_dispatch`, permitindo escolher o perfil `preview` ou `production`) ou automaticamente via tags semânticas (`v*`).
   * Executa um **`Pre-Build Quality Gate`** antes de autorizar o job **`Trigger EAS Android Build`**, que autentica no Expo via `EXPO_TOKEN` armazenado em GitHub Secrets.
4. **Release Automático (`release.yml`):**
   * Disparado em tags `v*` (Semantic Versioning).
   * Valida tipagem e testes antes de publicar a release com changelog automático (`softprops/action-gh-release`), aplicando o princípio do menor privilégio (`permissions: contents: write` restrito apenas ao job de publicação).

---

## Como Executar Localmente

### Pré-requisitos
* Node.js 20+ (recomendado Node 22)
* npm
* Aplicativo **Expo Go** instalado no celular (Android ou iOS)

### Passos
```bash
# 1. Clone o repositório
git clone [https://github.com/FlavioDiogenes/focus-mode.git](https://github.com/FlavioDiogenes/focus-mode.git)
cd focus-mode

# 2. Instale as dependências
npm install

# 3. Valide tipagem e suíte de testes com cobertura
npm run typecheck
npm run test:ci

# 4. Inicie o servidor de desenvolvimento do Expo
npx expo start
```

Escaneie o QR Code exibido no terminal com o **Expo Go** para abrir o aplicativo no celular.

> **Nota sobre notificações:** No Expo Go, o teste de notificação local (5s) funciona normalmente, mas o ícone/nome exibido pertence ao próprio Expo Go e o toque na notificação não abre o projeto como app independente. Para comportamento nativo completo (ícone próprio, abertura direta pelo toque e disparo diário em segundo plano), gere o APK pelo perfil `preview` do EAS Build.

---

## Fluxo de Desenvolvimento e Release

```bash
# 1. Crie uma branch para a alteração
git checkout -b feat/nome-da-melhoria

# 2. Valide localmente antes de subir
npm run typecheck && npm run test:ci

# 3. Envie e abra um Pull Request para a main
git add .
git commit -m "feat: descrição objetiva da mudança"
git push -u origin feat/nome-da-melhoria

# 4. Após o merge aprovado pelo CI, publique uma versão (dispara CD + GitHub Release)
git checkout main
git pull origin main
git tag -a v1.0.0 -m "Release v1.0.0 — FocusMode"
git push origin v1.0.0
```

---

## Licença

Distribuído sob a licença presente no arquivo [`LICENSE`](./LICENSE).
