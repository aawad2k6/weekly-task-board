import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Edit3,
  Eye,
  Filter,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";

/**
 * Weekly Task Tracker - Optimized Layout
 * - Switches to a 2-column grid (or list) on smaller screens
 * - Uses a wider column layout to ensure input boxes are readable
 */

type DayKey =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

type Task = {
  id: string;
  text: string;
  color: string;
  category: string;
  completed: boolean;
  createdAt: number;
};

type WeekState = Record<DayKey, Task[]>;

const STORAGE_KEY = "weekly-task-tracker:v1";

const DAYS: Array<{ key: DayKey; label: string; short: string }> = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" },
];

const PRESET_COLORS = [
  { label: "Sky", value: "#60A5FA" },
  { label: "Mint", value: "#34D399" },
  { label: "Lavender", value: "#A78BFA" },
  { label: "Peach", value: "#FDBA74" },
  { label: "Rose", value: "#FB7185" },
  { label: "Slate", value: "#94A3B8" },
];

function emptyWeek(): WeekState {
  return {
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
    sunday: [],
  };
}

function safeParseWeekState(raw: unknown): WeekState {
  const base = emptyWeek();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;

  for (const { key } of DAYS) {
    const dayVal = obj[key];
    if (!Array.isArray(dayVal)) continue;

    base[key] = dayVal
      .filter((t) => t && typeof t === "object")
      .map((t) => {
        const task = t as Partial<Task>;
        return {
          id: typeof task.id === "string" ? task.id : crypto.randomUUID(),
          text: typeof task.text === "string" ? task.text : "",
          color: typeof task.color === "string" ? task.color : "#60A5FA",
          category: typeof task.category === "string" ? task.category : "",
          completed: Boolean(task.completed),
          createdAt: typeof task.createdAt === "number" ? task.createdAt : Date.now(),
        } satisfies Task;
      })
      .filter((t) => t.text.trim().length > 0);
  }

  return base;
}

function loadWeekFromStorage(): WeekState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyWeek();
    return safeParseWeekState(JSON.parse(raw));
  } catch {
    return emptyWeek();
  }
}

function saveWeekToStorage(week: WeekState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(week));
  } catch {
    // ignore
  }
}

function normalizeCategory(input: string) {
  return input.trim().replace(/\s+/g, " ");
}

function isLight(hex: string) {
  const s = hex.replace("#", "");
  if (s.length !== 6) return true;
  const r = parseInt(s.slice(0, 2), 16) / 255;
  const g = parseInt(s.slice(2, 4), 16) / 255;
  const b = parseInt(s.slice(4, 6), 16) / 255;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return y > 0.6;
}

export default function WeeklyTaskTracker() {
  const [week, setWeek] = useState<WeekState>(() => {
    if (typeof window === "undefined") return emptyWeek();
    return loadWeekFromStorage();
  });

  const [isEditMode, setIsEditMode] = useState(false);
  const [expandingDay, setExpandingDay] = useState<DayKey | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("");

  const [draftByDay, setDraftByDay] = useState<
    Record<DayKey, { text: string; category: string; color: string }>
  >(() => {
    const base = {} as Record<DayKey, { text: string; category: string; color: string }>;
    for (const { key } of DAYS) {
      base[key] = {
        text: "",
        category: "",
        color: PRESET_COLORS[0].value,
      };
    }
    return base;
  });

  useEffect(() => {
    saveWeekToStorage(week);
  }, [week]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const day of Object.values(week)) {
      for (const task of day) {
        const c = normalizeCategory(task.category);
        if (c) set.add(c);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [week]);

  const stats = useMemo(() => {
    const total = Object.values(week).reduce((acc, list) => acc + list.length, 0);
    const completed = Object.values(week).reduce(
      (acc, list) => acc + list.filter((t) => t.completed).length,
      0,
    );
    return { total, completed };
  }, [week]);

  function addTask(day: DayKey) {
    const draft = draftByDay[day];
    const text = draft.text.trim();
    const category = normalizeCategory(draft.category);
    if (!text) return;

    const task: Task = {
      id: crypto.randomUUID(),
      text,
      color: draft.color,
      category,
      completed: false,
      createdAt: Date.now(),
    };

    setWeek((prev) => ({
      ...prev,
      [day]: [task, ...prev[day]],
    }));

    setDraftByDay((prev) => ({
      ...prev,
      [day]: { ...prev[day], text: "" },
    }));
    
    if (!isEditMode) {
      setExpandingDay(null);
    }
  }

  function deleteTask(day: DayKey, taskId: string) {
    setWeek((prev) => ({
      ...prev,
      [day]: prev[day].filter((t) => t.id !== taskId),
    }));
  }

  function toggleTask(day: DayKey, taskId: string) {
    setWeek((prev) => ({
      ...prev,
      [day]: prev[day].map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  }

  const filterValue = normalizeCategory(filterCategory);

  return (
    <div className="min-h-screen bg-soft-grid pb-20">
      <div className="mx-auto max-w-7xl px-4 py-8 md:py-12">
        <header className="mb-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <p className="text-xs font-bold uppercase tracking-widest opacity-70">Weekly Planner</p>
              </div>
              <h1 className="mt-2 font-[Fraunces] text-4xl font-semibold tracking-tight md:text-5xl">
                My Week
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border bg-card/50 px-4 py-2 text-sm font-medium backdrop-blur-sm card-surface">
                <span className="text-primary">{stats.completed}</span>
                <span className="mx-1 opacity-40">/</span>
                <span>{stats.total}</span>
                <span className="ml-2 text-muted-foreground font-normal">tasks completed</span>
              </div>
              
              <button
                className={`btn btn-ghost border card-surface h-11 px-5 rounded-2xl transition-all duration-300 ${
                  isEditMode ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20" : "bg-card"
                }`}
                onClick={() => setIsEditMode(!isEditMode)}
                data-testid="button-toggle-edit"
              >
                {isEditMode ? (
                  <>
                    <Eye className="h-4 w-4" />
                    Finish Editing
                  </>
                ) : (
                  <>
                    <Edit3 className="h-4 w-4" />
                    Edit Week
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-md">
              <Filter className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="input h-11 pl-11 rounded-2xl bg-card/60 backdrop-blur-sm"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                placeholder="Filter by category..."
                data-testid="input-filter"
              />
              {filterCategory && (
                <button
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
                  onClick={() => setFilterCategory("")}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            
            <div className="flex flex-wrap gap-2">
              {categories.slice(0, 8).map((c) => (
                <button
                  key={c}
                  className={`px-4 py-2 rounded-2xl text-xs font-semibold border transition-all ${
                    normalizeCategory(filterCategory) === c 
                    ? "bg-primary/10 border-primary/30 text-primary" 
                    : "bg-card/40 border-transparent hover:border-border"
                  }`}
                  onClick={() => setFilterCategory(normalizeCategory(filterCategory) === c ? "" : c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Change: Using a grid that stays legible. 
            On large screens, we still show 7 columns, but we ensure they have a minimum width.
            On smaller screens, it wraps naturally to 2-3 columns. */}
        <main className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
          {DAYS.map(({ key, label, short }) => {
            const tasks = week[key];
            const visibleTasks = filterValue
              ? tasks.filter((t) => normalizeCategory(t.category) === filterValue)
              : tasks;
            const isExpanding = expandingDay === key;
            const showInputs = isEditMode || isExpanding;

            return (
              <section
                key={key}
                className={`flex flex-col rounded-[2rem] border p-6 transition-all duration-500 min-w-[280px] ${
                  isEditMode ? "bg-card border-dashed border-primary/20" : "bg-card/40 border-transparent"
                }`}
                data-testid={`column-${key}`}
              >
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">{label}</h2>
                    <p className="text-xs font-semibold uppercase tracking-tighter text-muted-foreground/60">
                      {short}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-secondary/50 text-sm font-bold">
                    {tasks.length}
                  </div>
                </div>

                <div className="space-y-4 mb-6 flex-1">
                  {visibleTasks.map((task) => {
                    const badgeLight = isLight(task.color);
                    return (
                      <div
                        key={task.id}
                        className="group relative rounded-3xl bg-card p-4 shadow-sm border border-border/50 hover:shadow-md transition-all duration-300"
                        data-testid={`task-${task.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            className="mt-1 shrink-0 transition-transform active:scale-90"
                            onClick={() => toggleTask(key, task.id)}
                          >
                            {task.completed ? (
                              <CheckCircle2 className="h-5 w-5" style={{ color: task.color }} />
                            ) : (
                              <Circle className="h-5 w-5 opacity-30" style={{ color: task.color }} />
                            )}
                          </button>
                          
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-medium leading-relaxed break-words ${task.completed ? "line-through opacity-40" : ""}`}>
                              {task.text}
                            </p>
                            
                            {task.category && (
                              <div className="mt-2 flex">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                                  style={{
                                    backgroundColor: task.color + "15",
                                    color: task.color,
                                    border: `1px solid ${task.color}30`,
                                  }}
                                >
                                  {task.category}
                                </span>
                              </div>
                            )}
                          </div>

                          {isEditMode && (
                            <button
                              className="absolute -right-2 -top-2 h-7 w-7 rounded-full bg-destructive text-destructive-foreground shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
                              onClick={() => deleteTask(key, task.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  
                  {visibleTasks.length === 0 && !showInputs && (
                    <div className="py-12 text-center opacity-20 flex flex-col items-center gap-3">
                      <div className="h-12 w-12 rounded-full border-2 border-dashed border-current flex items-center justify-center">
                        <Plus className="h-5 w-5" />
                      </div>
                    </div>
                  )}
                </div>

                {showInputs ? (
                  <div className="space-y-4 rounded-3xl bg-secondary/30 p-5 border border-border/30 animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">New Task</span>
                      {!isEditMode && (
                        <button onClick={() => setExpandingDay(null)} className="text-muted-foreground hover:text-foreground">
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    
                    <textarea
                      className="input min-h-[80px] py-3 text-sm rounded-xl resize-none"
                      placeholder="What needs to be done?"
                      value={draftByDay[key].text}
                      autoFocus={!isEditMode}
                      onChange={(e) => setDraftByDay(prev => ({
                        ...prev, [key]: { ...prev[key], text: e.target.value }
                      }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          addTask(key);
                        }
                      }}
                    />
                    
                    <div className="flex gap-2">
                      <input
                        className="input h-10 text-sm rounded-xl flex-1"
                        placeholder="Tag (e.g. Work)"
                        value={draftByDay[key].category}
                        onChange={(e) => setDraftByDay(prev => ({
                          ...prev, [key]: { ...prev[key], category: e.target.value }
                        }))}
                      />
                      <div className="relative h-10 w-10 shrink-0">
                        <input
                          type="color"
                          className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
                          value={draftByDay[key].color}
                          onChange={(e) => setDraftByDay(prev => ({
                            ...prev, [key]: { ...prev[key], color: e.target.value }
                          }))}
                        />
                        <div 
                          className="h-full w-full rounded-xl border-2 border-white shadow-sm"
                          style={{ backgroundColor: draftByDay[key].color }}
                        />
                      </div>
                    </div>

                    <button
                      className="btn btn-primary w-full h-11 text-sm rounded-xl font-bold shadow-md shadow-primary/10"
                      onClick={() => addTask(key)}
                    >
                      Add to {label}
                    </button>
                  </div>
                ) : (
                  <button
                    className="group flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-transparent hover:border-primary/20 hover:bg-primary/5 transition-all text-muted-foreground hover:text-primary"
                    onClick={() => setExpandingDay(key)}
                  >
                    <Plus className="h-5 w-5 transition-transform group-hover:rotate-90" />
                    <span className="text-xs font-bold uppercase tracking-wider">Add Task</span>
                  </button>
                )}
              </section>
            );
          })}
        </main>
      </div>
    </div>
  );
}
