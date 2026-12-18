import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
BookOpen, Cat, Check, ChevronRight, Clock, Coffee, Coins, Fish, Flame, Image as ImageIcon,
Lamp, Layers, Leaf, ListTodo, MessageCircle, Music, Pause, Pencil, Play, Plus, RotateCcw,
Send, ShoppingBag, Sofa, Sparkles, Sprout, Timer, Trash2, TreePine, X,
type LucideIcon,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Task = State["tasks"][number];
type VillagerId = "xiaoli" | "abu" | "mianmian" | "dianzhang";
type Tab = "tasks" | "chat" | "focus" | "shop";
type Status = Task["status"];

const VILLAGERS: Record<VillagerId, { name: string; role: string; color: string; ear: string; greeting: string }> = {
  dianzhang: { name: "鸽子店长", role: "咖啡馆店长", color: "#8d9db6", ear: "#6b7d99", greeting: "欢迎光临，慢慢坐。" },
  xiaoli: { name: "小栗", role: "松鼠店员", color: "#d99a5b", ear: "#b57a3e", greeting: "今天也要元气满满哦！" },
  abu: { name: "阿布", role: "青蛙钓友", color: "#7cc46a", ear: "#5a9e4b", greeting: "刚从河边回来，鱼情不错。" },
  mianmian: { name: "绵绵", role: "绵羊织女", color: "#f2d5e0", ear: "#d9a7bd", greeting: "我织了新围巾，要看看吗？" },
};
const VILLAGER_IDS = Object.keys(VILLAGERS) as VillagerId[];

const DECOR_ICONS: Record<string, { icon: LucideIcon; bg: string; x: number; y: number }> = {
  lights: { icon: Sparkles, bg: "#f7d774", x: 50, y: 10 },
  poster: { icon: ImageIcon, bg: "#a8d8ea", x: 12, y: 26 },
  clock: { icon: Clock, bg: "#e8b4b8", x: 86, y: 24 },
  plant: { icon: Sprout, bg: "#9fd08a", x: 6, y: 58 },
  bonsai: { icon: TreePine, bg: "#7fb069", x: 92, y: 56 },
  lamp: { icon: Lamp, bg: "#f4c95d", x: 20, y: 52 },
  bookshelf: { icon: BookOpen, bg: "#c99a6b", x: 80, y: 50 },
  espresso: { icon: Coffee, bg: "#b08968", x: 66, y: 62 },
  aquarium: { icon: Fish, bg: "#7fc8bc", x: 32, y: 64 },
  musicbox: { icon: Music, bg: "#d9a7bd", x: 52, y: 58 },
  cushion: { icon: Cat, bg: "#f2b880", x: 14, y: 82 },
  rug: { icon: Layers, bg: "#e07a5f", x: 42, y: 86 },
  sofa: { icon: Sofa, bg: "#81b29a", x: 70, y: 84 },
  fireplace: { icon: Flame, bg: "#d95f4b", x: 90, y: 82 },
};

const CATEGORIES = ["日常", "工作", "学习", "健康", "创作", "家务"];
const PRIORITY_LABEL: Record<Task["priority"], string> = { low: "慢慢来", normal: "普通", high: "重要" };
const PRIORITY_COLOR: Record<Task["priority"], string> = { low: "#7fb069", normal: "#e8a91c", high: "#d95f4b" };
const STATUS_LABEL: Record<Status, string> = { todo: "待办", doing: "进行中", done: "已完成" };

function VillagerAvatar({ id, size = 44 }: { id: VillagerId; size?: number }) {
  const v = VILLAGERS[id];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={v.name} className="shrink-0">
      <circle cx="16" cy="14" r="9" fill={v.ear} />
      <circle cx="48" cy="14" r="9" fill={v.ear} />
      <circle cx="16" cy="14" r="4.5" fill="#fff3e0" />
      <circle cx="48" cy="14" r="4.5" fill="#fff3e0" />
      <circle cx="32" cy="36" r="24" fill={v.color} />
      <ellipse cx="32" cy="44" rx="13" ry="10" fill="#fff8ec" />
      <circle cx="24" cy="34" r="3" fill="#3a2c1e" />
      <circle cx="40" cy="34" r="3" fill="#3a2c1e" />
      <circle cx="25" cy="33" r="1" fill="#fff" />
      <circle cx="41" cy="33" r="1" fill="#fff" />
      <ellipse cx="32" cy="42" rx="3.4" ry="2.4" fill="#d95f4b" />
      <path d="M32 45 q0 4 -5 4 M32 45 q0 4 5 4" stroke="#3a2c1e" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="17" cy="42" r="4" fill="#f4a9a0" opacity="0.75" />
      <circle cx="47" cy="42" r="4" fill="#f4a9a0" opacity="0.75" />
      {id === "dianzhang" && <path d="M20 16 q12 -10 24 0 l-3 5 q-9 -6 -18 0 z" fill="#5a4632" />}
      {id === "mianmian" && (
        <>
          <circle cx="22" cy="14" r="7" fill="#fff8ec" />
          <circle cx="32" cy="10" r="8" fill="#fff8ec" />
          <circle cx="42" cy="14" r="7" fill="#fff8ec" />
        </>
      )}
      {id === "abu" && (
        <>
          <circle cx="20" cy="12" r="6" fill={v.color} />
          <circle cx="44" cy="12" r="6" fill={v.color} />
          <circle cx="20" cy="12" r="2.6" fill="#3a2c1e" />
          <circle cx="44" cy="12" r="2.6" fill="#3a2c1e" />
        </>
      )}
    </svg>
  );
}

function CafeScene({ placed, companion }: { placed: string[]; companion: VillagerId }) {
  const hour = new Date().getHours();
  const night = hour >= 19 || hour < 6;
  return (
    <div className="relative h-44 overflow-hidden rounded-b-[28px] sm:h-52" aria-label="咖啡馆场景">
      <div className="absolute inset-0" style={{ background: night ? "linear-gradient(#33452d 0 68%, #6b4a2f 68% 100%)" : "linear-gradient(#f7e3b8 0 68%, #c99a6b 68% 100%)" }} />
      {/* 窗户 */}
      <div className="absolute left-1/2 top-5 h-24 w-44 -translate-x-1/2 overflow-hidden rounded-t-full border-4 sm:w-56" style={{ borderColor: "var(--wood)", background: night ? "linear-gradient(#2b3a55,#4a5d7a)" : "linear-gradient(#a8d8ea,#dff3f7)" }}>
        <div className="absolute right-6 top-4 h-8 w-8 rounded-full" style={{ background: night ? "#f7ecd2" : "#ffd95e" }} />
        <div className="absolute left-5 top-6 h-4 w-12 rounded-full bg-white/80" />
        <div className="absolute -bottom-4 -left-4 h-12 w-32 rounded-full" style={{ background: night ? "#2f5d33" : "#7fb069" }} />
        <div className="absolute -bottom-5 right-0 h-12 w-32 rounded-full" style={{ background: night ? "#274d2b" : "#5a9e4b" }} />
      </div>
      {/* 遮阳棚条纹 */}
      <div className="absolute left-0 right-0 top-0 flex h-4">
        {Array.from({ length: 16 }).map((_, i) => (
          <div key={i} className="flex-1" style={{ background: i % 2 ? "#fdf6e3" : "#7fb069" }} />
        ))}
      </div>
      {/* 柜台 */}
      <div className="absolute bottom-6 left-1/2 h-9 w-52 -translate-x-1/2 rounded-t-xl sm:w-64" style={{ background: "var(--wood)" }}>
        <div className="absolute -top-2 left-0 right-0 h-3 rounded-full" style={{ background: "#a9744f" }} />
        <Coffee className="absolute -top-7 left-8 text-[#8a5a3b]" size={20} aria-hidden />
        <Coffee className="absolute -top-7 right-10 text-[#d95f4b]" size={17} aria-hidden />
      </div>
      <div className="animate-bob absolute bottom-12 left-1/2 -translate-x-1/2">
        <VillagerAvatar id={companion} size={62} />
      </div>
      {/* 已摆放装饰 */}
      {placed.map((id) => {
        const meta = DECOR_ICONS[id];
        if (!meta) return null;
        const Icon = meta.icon;
        return (
          <div
            key={id}
            className="animate-pop absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 shadow-md"
            style={{ left: `${meta.x}%`, top: `${meta.y}%`, background: meta.bg }}
          >
            <Icon size={19} className="text-[#4a3826]" aria-hidden />
          </div>
        );
      })}
      {placed.length === 0 && (
        <p className="absolute bottom-1.5 left-0 right-0 text-center text-xs text-[#fdf6e3]/90">
          店里还空空的，完成任务攒铃钱，去小店买装饰吧
        </p>
      )}
    </div>
  );
}

export function App() {
const queryClient = useQueryClient();
const state = useQuery({ queryKey: ["cafe"], queryFn: () => api.getState({})});
const [tab, setTab] = useState<Tab>("tasks");
const [toast, setToast] = useState("");
const toastTimer = useRef<number | undefined>(undefined);

const showToast = (msg: string) => {
setToast(msg);
window.clearTimeout(toastTimer.current);
toastTimer.current = window.setTimeout(() => setToast(""), 3400);
};
const invalidate = () => queryClient.invalidateQueries({ queryKey: ["cafe"]});
const onErr = (e: unknown) => showToast(e instanceof Error? e.message: "操作失败，再试一次");

const saveProfile = useMutation({ mutationFn: (a: { nickname: string; islandName: string; companion: VillagerId}) => api.saveProfile(a), onSuccess: invalidate, onError: onErr});
const loadSample = useMutation({ mutationFn: () => api.loadSample({}), onSuccess: () => { invalidate(); showToast("示例已载入，看懂后可在小店页一键清空");}, onError: onErr});
const clearSample = useMutation({ mutationFn: () => api.clearSample({}), onSuccess: () => { invalidate(); showToast("示例已清空");}, onError: onErr});
const addTask = useMutation({ mutationFn: (a: Parameters<typeof api.addTask>[0]) => api.addTask(a), onSuccess: () => { invalidate(); showToast("任务挂上公告板啦");}, onError: onErr});
const updateTask = useMutation({ mutationFn: (a: Parameters<typeof api.updateTask>[0]) => api.updateTask(a), onSuccess: () => { invalidate(); showToast("任务已更新");}, onError: onErr});
const moveTask = useMutation({
mutationFn: (a: { id: number; status: Status}) => api.moveTask(a),
onSuccess: (r, a) => {
invalidate();
if (r.bellsAwarded > 0) showToast(`叮铃！完成任务，+${r.bellsAwarded} 铃钱`);
else if (a.status === "doing") showToast("开始啦，加油");
else if (a.status === "done") showToast("完成啦");
},
onError: onErr,
});
const deleteTask = useMutation({ mutationFn: (id: number) => api.deleteTask({ id}), onSuccess: invalidate, onError: onErr});
const sendChat = useMutation({ mutationFn: (a: { text: string; villager: VillagerId}) => api.sendChat(a), onSuccess: invalidate, onError: onErr});
const logFocus = useMutation({
mutationFn: (a: { minutes: number; taskTitle: string}) => api.logFocus(a),
onSuccess: (r) => { invalidate(); showToast(`专注完成，+${r.bellsEarned} 铃钱`);},
onError: onErr,
});
const buyDecor = useMutation({
mutationFn: (decorId: string) => api.buyDecor({ decorId}),
onSuccess: (r) => { invalidate(); showToast(r.message);},
onError: onErr,
});
const toggleDecor = useMutation({ mutationFn: (decorId: string) => api.toggleDecor({ decorId}), onSuccess: invalidate, onError: onErr});

const data = state.data;
const todayKey = new Date().toDateString();
const stats = useMemo(() => {
if (!data) return { doneToday: 0, doing: 0, focusToday: 0, doneTotal: 0};
return {
doneToday: data.tasks.filter((t) => t.status === "done" && t.completedAt && new Date(t.completedAt).toDateString() === todayKey).length,
doing: data.tasks.filter((t) => t.status === "doing").length,
focusToday: data.focus.filter((f) => new Date(f.createdAt).toDateString() === todayKey).reduce((s, f) => s + f.minutes, 0),
doneTotal: data.tasks.filter((t) => t.status === "done").length,
};
}, [data, todayKey]);

if (state.isPending) {
return (
<div className="leaf-pattern flex min-h-screen items-center justify-center bg-[var(--bg)]">
<div className="text-center">
<Coffee className="mx-auto animate-bob text-[var(--accent)]" size={44} aria-hidden />
<p className="font-display mt-3 text-lg text-[var(--text)]">咖啡馆开门中…</p>
</div>
</div>
);
}
if (state.error ||!data) {
return (
<div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--bg)] px-6 text-center">
<p className="text-[var(--text)]">咖啡馆暂时打不开：{state.error instanceof Error? state.error.message: "未知错误"}</p>
<button type="button" onClick={() => state.refetch()} className="rounded-full bg-[var(--accent)] px-5 py-2 font-medium text-[var(--on-accent)]">
再敲敲门
</button>
</div>
);
}

const profile = data.profile;
const companion = (VILLAGER_IDS.includes(profile.companion as VillagerId)? profile.companion: "xiaoli") as VillagerId;
const nickname = profile.nickname || "岛民";
const island = profile.islandName || "无名小岛";
const hour = new Date().getHours();
const greeting = hour < 6? "夜深了": hour < 11? "早上好": hour < 14? "中午好": hour < 19? "下午好": "晚上好";
const hasSample = data.tasks.some((t) => t.isSample) || data.messages.some((m) => m.isSample);

const tabs: { id: Tab; label: string; icon: LucideIcon}[] = [
{ id: "tasks", label: "任务板", icon: ListTodo},
{ id: "chat", label: "咖啡馆", icon: MessageCircle},
{ id: "focus", label: "番茄钟", icon: Timer},
{ id: "shop", label: "装饰小店", icon: ShoppingBag},
];

return (
<div className="leaf-pattern min-h-screen bg-[var(--bg)] text-[var(--text)]">
<SafeAreaTopScrim backgroundColor="var(--bg)" />
<div className="mx-auto max-w-4xl px-3 pb-28 sm:px-5 md:pb-10">
<CafeScene placed={profile.placedDecor} companion={companion} />

<header className="flex flex-wrap items-center gap-3 px-1 pt-4">
<div className="min-w-0 flex-1">
<h1 className="font-display text-2xl leading-tight sm:text-3xl">
{greeting}，{nickname}
</h1>
<p className="text-sm text-[var(--dim)]">
{island} · {new Date().toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "long"})} · {VILLAGERS[companion].name}在店里等你
</p>
</div>
<div className="flex items-center gap-2 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-4 py-2 shadow-sm" aria-label={`铃钱余额 ${profile.bells}`}>
<Coins className="text-[var(--gold)]" size={22} aria-hidden />
<span className="font-display text-xl">{profile.bells.toLocaleString()}</span>
<span className="text-sm text-[var(--dim)]">铃钱</span>
</div>
</header>

<div className="mt-4 grid grid-cols-3 gap-2 px-1 sm:gap-3">
{[
{ label: "今日完成", value: `${stats.doneToday} 件`},
{ label: "进行中", value: `${stats.doing} 件`},
{ label: "今日专注", value: `${stats.focusToday} 分钟`},
].map((s) => (
<div key={s.label} className="rounded-2xl border-2 border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-center shadow-sm">
<p className="font-display text-lg leading-tight text-[var(--accent-deep)]">{s.value}</p>
<p className="text-xs text-[var(--dim)]">{s.label}</p>
</div>
))}
</div>

<nav aria-label="咖啡馆分区" className="mt-5 hidden gap-2 px-1 md:flex">
{tabs.map((t) => (
<button
key={t.id}
type="button"
onClick={() => setTab(t.id)}
aria-pressed={tab === t.id}
className={`flex items-center gap-2 rounded-full px-5 py-2.5 font-medium transition ${tab === t.id? "bg-[var(--accent)] text-[var(--on-accent)] shadow": "border-2 border-[var(--border)] bg-[var(--surface)]"}`}
>
<t.icon size={18} aria-hidden /> {t.label}
</button>
))}
</nav>

<main className="mt-5 px-1">
{tab === "tasks" && (
<TasksTab
tasks={data.tasks}
onAdd={(a) => addTask.mutate(a)}
onUpdate={(a) => updateTask.mutate(a)}
onMove={(id, status) => moveTask.mutate({ id, status})}
onDelete={(id) => deleteTask.mutate(id)}
adding={addTask.isPending || updateTask.isPending}
/>
)}
{tab === "chat" && (
<ChatTab
messages={data.messages}
companion={companion}
nickname={nickname}
sending={sendChat.isPending}
onSend={(text, villager) => sendChat.mutate({ text, villager})}
/>
)}
{tab === "focus" && (
<FocusTab
tasks={data.tasks.filter((t) => t.status!== "done")}
focus={data.focus}
onComplete={(minutes, taskTitle) => logFocus.mutate({ minutes, taskTitle})}
/>
)}
{tab === "shop" && (
<ShopTab
catalog={data.catalog}
bells={profile.bells}
owned={profile.ownedDecor}
placed={profile.placedDecor}
profile={profile}
hasSample={hasSample}
onBuy={(id) => buyDecor.mutate(id)}
onToggle={(id) => toggleDecor.mutate(id)}
onSaveProfile={(a) => saveProfile.mutate(a)}
onLoadSample={() => loadSample.mutate()}
onClearSample={() => clearSample.mutate()}
/>
)}
</main>
</div>

{/* 手机底部导航 */}
<nav aria-label="咖啡馆分区" className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t-2 border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur md:hidden">
<div className="mx-auto grid max-w-md grid-cols-4">
{tabs.map((t) => (
<button
key={t.id}
type="button"
onClick={() => setTab(t.id)}
aria-pressed={tab === t.id}
className={`flex flex-col items-center gap-0.5 py-2 text-xs font-medium ${tab === t.id? "text-[var(--accent-deep)]": "text-[var(--dim)]"}`}
>
<t.icon size={22} aria-hidden />
{t.label}
</button>
))}
</div>
</nav>

{toast && (
<div role="status" className="animate-pop fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent-deep)] px-5 py-2.5 font-medium text-white shadow-lg md:bottom-8">
<Coins size={18} className="text-[var(--gold)]" aria-hidden /> {toast}
</div>
)}

{!profile.onboarded && (
<Onboarding
onSave={(a) => saveProfile.mutate(a)}
onSample={() => { saveProfile.mutate({ nickname: "", islandName: "", companion: "xiaoli"}); loadSample.mutate();}}
onSkip={() => saveProfile.mutate({ nickname: "", islandName: "", companion: "xiaoli"})}
/>
)}
</div>
);
}

function Onboarding({
onSave, onSample, onSkip,
}: {
onSave: (a: { nickname: string; islandName: string; companion: VillagerId}) => void;
onSample: () => void;
onSkip: () => void;
}) {
const [nickname, setNickname] = useState("");
const [islandName, setIslandName] = useState("");
const [companion, setCompanion] = useState<VillagerId>("xiaoli");
return (
<div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="欢迎来到任务咖啡馆">
<div className="animate-pop max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[26px] border-4 border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
<p className="text-sm text-[var(--dim)]">欢迎来到</p>
<h2 className="font-display mt-1 text-3xl">动森任务咖啡馆</h2>
<p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
把要做的事挂上任务板，做完赚铃钱，买装饰布置你的小店；累了就和村民闲聊，或者开个番茄钟专注一会儿。先花半分钟填你的信息，之后随时能在「装饰小店」页改。
</p>
<label className="mt-4 block text-sm font-medium" htmlFor="ob-nickname">你的昵称</label>
<input id="ob-nickname" {...FIELDS.saveProfile.nickname} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="例如：小林" className="mt-1 w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]" />
<label className="mt-3 block text-sm font-medium" htmlFor="ob-island">你的岛名</label>
<input id="ob-island" {...FIELDS.saveProfile.islandName} value={islandName} onChange={(e) => setIslandName(e.target.value)} placeholder="例如：椰子岛" className="mt-1 w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]" />
<p className="mt-4 text-sm font-medium">选一位常驻伙伴</p>
<div className="mt-2 grid grid-cols-4 gap-2">
{VILLAGER_IDS.map((id) => (
<button
key={id}
type="button"
onClick={() => setCompanion(id)}
aria-pressed={companion === id}
aria-label={`选择伙伴 ${VILLAGERS[id].name}`}
className={`flex flex-col items-center rounded-2xl border-2 px-1 py-2 ${companion === id? "border-[var(--accent)] bg-[var(--surface2)]": "border-[var(--border)]"}`}
>
<VillagerAvatar id={id} size={40} />
<span className="mt-1 text-xs font-medium">{VILLAGERS[id].name}</span>
</button>
))}
</div>
<div className="mt-5 flex flex-wrap gap-2">
<button type="button" onClick={() => onSave({ nickname: nickname.trim(), islandName: islandName.trim(), companion})} className="rounded-full bg-[var(--accent)] px-6 py-2.5 font-medium text-[var(--on-accent)] shadow">
保存并开始
</button>
<button type="button" onClick={onSample} className="rounded-full border-2 border-[var(--border)] px-5 py-2.5 font-medium">
载入示例数据看看
</button>
<button type="button" onClick={onSkip} className="rounded-full px-4 py-2.5 text-[var(--dim)]">
先逛逛，跳过
</button>
</div>
<p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">示例数据都标着，看懂用法后可在「装饰小店」页一键清空，不影响你自己的内容。你的数据只存在你自己的空间里。</p>
</div>
</div>
);
}

type TaskForm = { title: string; note: string; category: string; priority: Task["priority"]; bells: number; dueDate: string};

function TasksTab({
tasks, onAdd, onUpdate, onMove, onDelete, adding,
}: {
tasks: Task[];
onAdd: (a: TaskForm) => void;
onUpdate: (a: TaskForm & { id: number}) => void;
onMove: (id: number, status: Status) => void;
onDelete: (id: number) => void;
adding: boolean;
}) {
const [filter, setFilter] = useState<Status>("todo");
const [editingId, setEditingId] = useState<number | null>(null);
const [title, setTitle] = useState("");
const [note, setNote] = useState("");
const [category, setCategory] = useState("日常");
const [priority, setPriority] = useState<Task["priority"]>("normal");
const [bells, setBells] = useState(100);
const [dueDate, setDueDate] = useState("");
const [error, setError] = useState("");
const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
const formRef = useRef<HTMLFormElement>(null);

const reset = () => {
setEditingId(null); setTitle(""); setNote(""); setCategory("日常"); setPriority("normal"); setBells(100); setDueDate(""); setError("");
};
const startEdit = (t: Task) => {
setEditingId(t.id); setTitle(t.title.replace(/^/, "")); setNote(t.note); setCategory(t.category);
setPriority(t.priority); setBells(t.bells); setDueDate(t.dueDate);
formRef.current?.scrollIntoView({ behavior: "smooth", block: "center"});
};
const submit = (e: FormEvent) => {
e.preventDefault();
if (!title.trim()) { setError("先写下任务名字，再挂上公告板"); return;}
const payload: TaskForm = { title: title.trim(), note: note.trim(), category, priority, bells, dueDate};
if (editingId!= null) onUpdate({ id: editingId,...payload});
else onAdd(payload);
reset();
};

const columns: Status[] = ["todo", "doing", "done"];
const byStatus = (s: Status) =>
tasks.filter((t) => t.status === s).sort((a, b) => {
const rank = { high: 0, normal: 1, low: 2} as const;
return rank[a.priority] - rank[b.priority] || a.id - b.id;
});

return (
<section aria-label="任务看板">
<form ref={formRef} onSubmit={submit} className="rounded-[22px] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<h2 className="font-display flex items-center gap-2 text-xl">
<Leaf className="text-[var(--accent)]" size={20} aria-hidden />
{editingId!= null? "修改这件任务": "挂一件新任务"}
</h2>
<div className="mt-3 flex flex-col gap-2 sm:flex-row">
<input
{...FIELDS.addTask.title}
aria-label="任务标题"
value={title}
onChange={(e) => { setTitle(e.target.value); setError("");}}
placeholder="例如：写完方案初稿"
className="min-w-0 flex-1 rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
/>
<input
{...FIELDS.addTask.note}
aria-label="任务备注"
value={note}
onChange={(e) => setNote(e.target.value)}
placeholder="备注（可选）"
className="min-w-0 flex-1 rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]"
/>
</div>
{error && <p role="alert" className="mt-2 text-sm text-[var(--berry)]">{error}</p>}
<div className="mt-3 flex flex-wrap items-center gap-2">
{CATEGORIES.map((c) => (
<button
key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${category === c? "bg-[var(--accent)] text-[var(--on-accent)]": "border-2 border-[var(--border)]"}`}
>
{c}
</button>
))}
</div>
<div className="mt-3 flex flex-wrap items-end gap-3">
<label className="text-sm">
<span className="mb-1 block text-[var(--dim)]">重要程度</span>
<select aria-label="重要程度" value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])} className="rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2">
<option value="low">慢慢来</option>
<option value="normal">普通</option>
<option value="high">重要</option>
</select>
</label>
<label className="text-sm">
<span className="mb-1 block text-[var(--dim)]">完成奖励（铃钱）</span>
<select aria-label="完成奖励铃钱" value={bells} onChange={(e) => setBells(Number(e.target.value))} className="rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2">
{[50, 100, 150, 200, 300, 500].map((n) => <option key={n} value={n}>{n} 铃钱</option>)}
</select>
</label>
<label className="text-sm">
<span className="mb-1 block text-[var(--dim)]">截止日（可选）</span>
<input aria-label="截止日" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2" />
</label>
<div className="ml-auto flex gap-2">
{editingId!= null && (
<button type="button" onClick={reset} className="rounded-full border-2 border-[var(--border)] px-4 py-2 font-medium">取消编辑</button>
)}
<button type="submit" disabled={adding} className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2 font-medium text-[var(--on-accent)] shadow disabled:opacity-60">
<Plus size={18} aria-hidden /> {editingId!= null? "保存修改": "挂上公告板"}
</button>
</div>
</div>
</form>

<div className="mt-5 flex gap-2 md:hidden" role="tablist" aria-label="任务状态筛选">
{columns.map((s) => (
<button
key={s} type="button" role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}
className={`flex-1 rounded-full py-2 font-medium ${filter === s? "bg-[var(--accent-deep)] text-white": "border-2 border-[var(--border)] bg-[var(--surface)]"}`}
>
{STATUS_LABEL[s]} · {byStatus(s).length}
</button>
))}
</div>

<div className="mt-4 grid gap-4 md:grid-cols-3">
{columns.map((s) => (
<div key={s} className={`${filter === s? "block": "hidden"} md:block`}>
<h3 className="font-display mb-2 hidden items-center gap-2 text-lg md:flex">
<span className="h-3 w-3 rounded-full" style={{ background: s === "done"? "var(--accent)": s === "doing"? "var(--gold)": "var(--dim)"}} />
{STATUS_LABEL[s]} <span className="text-sm text-[var(--dim)]">{byStatus(s).length} 件</span>
</h3>
<ul className="flex flex-col gap-2.5">
{byStatus(s).map((t) => (
<li key={t.id} className={`rounded-[18px] border-2 border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm ${s === "done"? "opacity-75": ""}`}>
<div className="flex items-start gap-2">
<span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PRIORITY_COLOR[t.priority]}} aria-hidden />
<div className="min-w-0 flex-1">
<p className={`font-medium leading-snug ${s === "done"? "line-through": ""}`}>{t.title}</p>
{t.note && <p className="mt-0.5 text-sm text-[var(--dim)]">{t.note}</p>}
<p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--dim)]">
<span className="rounded-full bg-[var(--surface2)] px-2 py-0.5">{t.category}</span>
<span>{PRIORITY_LABEL[t.priority]}</span>
<span className="inline-flex items-center gap-0.5"><Coins size={13} className="text-[var(--gold)]" aria-hidden />{t.bells}</span>
{t.dueDate && <span>截止 {t.dueDate.slice(5).replace("-", "/")}</span>}
{t.isSample && <span className="rounded-full border border-[var(--border)] px-2 py-0.5">示例</span>}
</p>
</div>
</div>
<div className="mt-3 flex flex-wrap items-center gap-1.5">
{s === "todo" && (
<button type="button" onClick={() => onMove(t.id, "doing")} aria-label={`开始任务 ${t.title}`} className="flex items-center gap-1 rounded-full bg-[var(--gold)] px-3.5 py-1.5 text-sm font-medium text-[#4a3826]">
<Play size={14} aria-hidden /> 开始做
</button>
)}
{s!== "done" && (
<button type="button" onClick={() => onMove(t.id, "done")} aria-label={`完成任务 ${t.title}`} className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-medium text-[var(--on-accent)]">
<Check size={14} aria-hidden /> 完成领铃钱
</button>
)}
{s === "doing" && (
<button type="button" onClick={() => onMove(t.id, "todo")} aria-label={`把任务放回待办 ${t.title}`} className="rounded-full border-2 border-[var(--border)] px-3 py-1.5 text-sm">放回待办</button>
)}
{s === "done" && (
<button type="button" onClick={() => onMove(t.id, "todo")} aria-label={`重开任务 ${t.title}`} className="flex items-center gap-1 rounded-full border-2 border-[var(--border)] px-3 py-1.5 text-sm">
<RotateCcw size={14} aria-hidden /> 再做一次
</button>
)}
<span className="ml-auto flex gap-1">
<button type="button" onClick={() => startEdit(t)} aria-label={`编辑任务 ${t.title}`} className="rounded-full p-2 text-[var(--dim)] hover:bg-[var(--surface2)]">
<Pencil size={16} aria-hidden />
</button>
{confirmDelete === t.id? (
<button type="button" onClick={() => { onDelete(t.id); setConfirmDelete(null);}} aria-label={`确认删除任务 ${t.title}`} className="rounded-full bg-[var(--berry)] px-3 py-1.5 text-sm font-medium text-white">
确认删除
</button>
): (
<button type="button" onClick={() => setConfirmDelete(t.id)} aria-label={`删除任务 ${t.title}`} className="rounded-full p-2 text-[var(--dim)] hover:bg-[var(--surface2)]">
<Trash2 size={16} aria-hidden />
</button>
)}
</span>
</div>
</li>
))}
{byStatus(s).length === 0 && (
<li className="rounded-[18px] border-2 border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--dim)]">
{s === "todo"? "公告板还空着，挂上第一件任务吧": s === "doing"? "还没有进行中的任务，挑一件开始吧": "完成的任务会收在这里"}
</li>
)}
</ul>
</div>
))}
</div>
</section>
);
}

const QUICK_PHRASES = ["今天任务好多，有点累", "来杯咖啡提提神", "我完成了一件大事！", "铃钱攒多少能买壁炉？", "今天天气怎么样？"];

function ChatTab({
messages, companion, nickname, sending, onSend,
}: {
messages: State["messages"];
companion: VillagerId;
nickname: string;
sending: boolean;
onSend: (text: string, villager: VillagerId) => void;
}) {
const [villager, setVillager] = useState<VillagerId>(companion);
const [text, setText] = useState("");
const [error, setError] = useState("");
const listRef = useRef<HTMLDivElement>(null);

useEffect(() => {
listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth"});
}, [messages.length, sending]);

const submit = (e: FormEvent) => {
e.preventDefault();
if (!text.trim()) { setError("先说点什么吧，村民在等你开口"); return;}
onSend(text.trim(), villager);
setText(""); setError("");
};

return (
<section aria-label="咖啡馆闲聊" className="rounded-[22px] border-2 border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
<h2 className="font-display flex items-center gap-2 text-xl">
<Coffee className="text-[var(--wood)]" size={20} aria-hidden /> 柜台闲聊
</h2>
<p className="mt-1 text-sm text-[var(--dim)]">村民们是虚构陪伴角色，回复来自本地台词库，不消耗额度。选一位坐下聊聊：</p>
<div className="mt-3 flex flex-wrap gap-2">
{VILLAGER_IDS.map((id) => (
<button
key={id} type="button" onClick={() => setVillager(id)} aria-pressed={villager === id}
aria-label={`和${VILLAGERS[id].name}聊天`}
className={`flex items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3.5 ${villager === id? "border-[var(--accent)] bg-[var(--surface2)]": "border-[var(--border)]"}`}
>
<VillagerAvatar id={id} size={32} />
<span className="text-left leading-tight">
<span className="block text-sm font-medium">{VILLAGERS[id].name}</span>
<span className="block text-xs text-[var(--dim)]">{VILLAGERS[id].role}</span>
</span>
</button>
))}
</div>

<div ref={listRef} className="mt-4 max-h-[46vh] overflow-y-auto rounded-2xl bg-[var(--surface2)] p-3" aria-live="polite">
{messages.length === 0 && (
<div className="flex items-start gap-2.5 py-2">
<VillagerAvatar id={villager} size={38} />
<div className="rounded-2xl rounded-tl-md bg-[var(--surface)] px-3.5 py-2.5 shadow-sm">
<p className="text-xs font-medium text-[var(--accent-deep)]">{VILLAGERS[villager].name}</p>
<p className="mt-0.5">{nickname}，{VILLAGERS[villager].greeting}今天过得怎么样？</p>
</div>
</div>
)}
<ul className="flex flex-col gap-3">
{messages.map((m) => {
const mine = m.sender === "me";
const who = (VILLAGER_IDS.includes(m.sender as VillagerId)? m.sender: "xiaoli") as VillagerId;
return (
<li key={m.id} className={`flex items-start gap-2.5 ${mine? "flex-row-reverse": ""}`}>
{!mine && <VillagerAvatar id={who} size={38} />}
<div className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 shadow-sm ${mine? "rounded-tr-md bg-[var(--accent)] text-[var(--on-accent)]": "rounded-tl-md bg-[var(--surface)]"}`}>
{!mine && <p className="text-xs font-medium text-[var(--accent-deep)]">{VILLAGERS[who].name}</p>}
<p className="mt-0.5 leading-relaxed">{m.text}</p>
<p className={`mt-1 text-[11px] ${mine? "text-white/70": "text-[var(--dim)]"}`}>
{new Date(m.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit"})}
{m.isSample? " · 示例": ""}
</p>
</div>
</li>
);
})}
{sending && (
<li className="flex items-start gap-2.5">
<VillagerAvatar id={villager} size={38} />
<div className="flex gap-1 rounded-2xl rounded-tl-md bg-[var(--surface)] px-4 py-3.5 shadow-sm" aria-label={`${VILLAGERS[villager].name}正在回复`}>
{[0, 1, 2].map((i) => (
<span key={i} className="typing-dot h-2 w-2 rounded-full bg-[var(--dim)]" style={{ animationDelay: `${i * 0.18}s`}} />
))}
</div>
</li>
)}
</ul>
</div>

<div className="mt-3 flex flex-wrap gap-1.5">
{QUICK_PHRASES.map((p) => (
<button key={p} type="button" onClick={() => onSend(p, villager)} className="rounded-full border-2 border-[var(--border)] px-3 py-1.5 text-sm">
{p}
</button>
))}
</div>
<form onSubmit={submit} className="mt-3 flex gap-2">
<input
{...FIELDS.sendChat.text}
aria-label="想对村民说的话"
value={text}
onChange={(e) => { setText(e.target.value); setError("");}}
placeholder={`和${VILLAGERS[villager].name}说点什么…`}
className="min-w-0 flex-1 rounded-full border-2 border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 outline-none focus:border-[var(--accent)]"
/>
<button type="submit" disabled={sending} aria-label="发送消息" className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)] shadow disabled:opacity-60">
<Send size={17} aria-hidden /> 发送
</button>
</form>
{error && <p role="alert" className="mt-2 text-sm text-[var(--berry)]">{error}</p>}
</section>
);
}

function FocusTab({
tasks, focus, onComplete,
}: {
tasks: Task[];
focus: State["focus"];
onComplete: (minutes: number, taskTitle: string) => void;
}) {
const [mode, setMode] = useState<"focus" | "break">("focus");
const [preset, setPreset] = useState(25);
const [custom, setCustom] = useState("");
const [totalSec, setTotalSec] = useState(25 * 60);
const [remainSec, setRemainSec] = useState(25 * 60);
const [running, setRunning] = useState(false);
const [taskTitle, setTaskTitle] = useState("");
const [finished, setFinished] = useState("");
const endAtRef = useRef(0);
const doneRef = useRef(false);

const setDuration = (minutes: number, m: "focus" | "break") => {
setMode(m); setPreset(minutes); setTotalSec(minutes * 60); setRemainSec(minutes * 60);
setRunning(false); setFinished(""); doneRef.current = false;
};

useEffect(() => {
if (!running) return;
endAtRef.current = Date.now() + remainSec * 1000;
const tick = () => {
const left = Math.max(0, Math.round((endAtRef.current - Date.now()) / 1000));
setRemainSec(left);
if (left <= 0 &&!doneRef.current) {
doneRef.current = true;
setRunning(false);
try {
const ctx = new AudioContext();
const osc = ctx.createOscillator();
const gain = ctx.createGain();
osc.frequency.value = 880;
gain.gain.setValueAtTime(0.15, ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
osc.connect(gain).connect(ctx.destination);
osc.start(); osc.stop(ctx.currentTime + 0.9);
} catch { /* 无声环境忽略 */}
if (mode === "focus") {
const minutes = Math.max(1, Math.round(totalSec / 60));
onComplete(minutes, taskTitle);
setFinished(`专注 ${minutes} 分钟完成，铃钱已入账。去柜台喝杯咖啡休息一下吧。`);
} else {
setFinished("休息结束，回到任务板挑下一件吧。");
}
}
};
const id = window.setInterval(tick, 250);
return () => window.clearInterval(id);
// eslint-disable-next-line react-hooks/exhaustive-deps
}, [running]);

const mm = String(Math.floor(remainSec / 60)).padStart(2, "0");
const ss = String(remainSec % 60).padStart(2, "0");
const progress = totalSec > 0? 1 - remainSec / totalSec: 0;
const R = 84;
const circumference = 2 * Math.PI * R;
const todayKey = new Date().toDateString();
const todayMinutes = focus.filter((f) => new Date(f.createdAt).toDateString() === todayKey).reduce((s, f) => s + f.minutes, 0);
const totalMinutes = focus.reduce((s, f) => s + f.minutes, 0);

return (
<section aria-label="番茄钟" className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
<div className="rounded-[22px] border-2 border-[var(--border)] bg-[var(--surface)] p-5 text-center shadow-sm">
<h2 className="font-display flex items-center justify-center gap-2 text-xl">
<Timer className="text-[var(--berry)]" size={20} aria-hidden /> 番茄钟
</h2>
<p className="mt-1 text-sm text-[var(--dim)]">专注每分钟得 4 铃钱，25 分钟就是 100 铃钱。</p>

<div className="relative mx-auto mt-5 h-52 w-52">
<svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
<circle cx="100" cy="100" r={R} fill="none" stroke="var(--surface2)" strokeWidth="14" />
<circle
cx="100" cy="100" r={R} fill="none"
stroke={mode === "focus"? "var(--berry)": "var(--accent)"}
strokeWidth="14" strokeLinecap="round"
strokeDasharray={circumference}
strokeDashoffset={circumference * (1 - progress)}
style={{ transition: "stroke-dashoffset 0.3s linear"}}
/>
</svg>
<div className="absolute inset-0 flex flex-col items-center justify-center">
<p className="font-display text-5xl tabular-nums" aria-label={`剩余 ${mm} 分 ${ss} 秒`}>{mm}:{ss}</p>
<p className="mt-1 text-sm text-[var(--dim)]">{mode === "focus"? (taskTitle? `专注：${taskTitle}`: "专注时间"): "休息时间"}</p>
</div>
<Leaf className="absolute -top-1 left-1/2 -translate-x-1/2 text-[var(--accent)]" size={26} aria-hidden />
</div>

{finished && <p role="status" className="animate-pop mx-auto mt-3 max-w-sm rounded-2xl bg-[var(--surface2)] px-4 py-2.5 text-sm">{finished}</p>}

<div className="mt-4 flex flex-wrap justify-center gap-2">
{[15, 25, 45].map((m) => (
<button
key={m} type="button" onClick={() => setDuration(m, "focus")} aria-pressed={mode === "focus" && preset === m}
className={`rounded-full px-4 py-2 font-medium ${mode === "focus" && preset === m? "bg-[var(--berry)] text-white": "border-2 border-[var(--border)]"}`}
>
专注 {m} 分钟
</button>
))}
<button
type="button" onClick={() => setDuration(5, "break")} aria-pressed={mode === "break"}
className={`rounded-full px-4 py-2 font-medium ${mode === "break"? "bg-[var(--accent)] text-[var(--on-accent)]": "border-2 border-[var(--border)]"}`}
>
休息 5 分钟
</button>
</div>
<div className="mt-3 flex items-center justify-center gap-2">
<label className="text-sm text-[var(--dim)]" htmlFor="custom-minutes">自定义专注</label>
<input
id="custom-minutes" type="number" min={1} max={120} value={custom}
onChange={(e) => setCustom(e.target.value)} placeholder="分钟"
className="w-20 rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-2.5 py-1.5 text-center"
/>
<button
type="button"
onClick={() => { const m = Math.min(120, Math.max(1, Number(custom) || 0)); if (m > 0) setDuration(m, "focus");}}
className="rounded-full border-2 border-[var(--border)] px-3.5 py-1.5 text-sm font-medium"
>
设定
</button>
</div>

<label className="mx-auto mt-4 block max-w-sm text-left text-sm">
<span className="mb-1 block text-[var(--dim)]">这次专注做哪件任务？（可选）</span>
<select aria-label="关联任务" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5">
<option value="">不关联，自由专注</option>
{tasks.map((t) => <option key={t.id} value={t.title.replace(/^/, "")}>{t.title}</option>)}
</select>
</label>

<div className="mt-5 flex justify-center gap-2">
{running? (
<button type="button" onClick={() => setRunning(false)} className="flex items-center gap-2 rounded-full bg-[var(--gold)] px-7 py-3 font-medium text-[#4a3826] shadow">
<Pause size={19} aria-hidden /> 暂停
</button>
): (
<button
type="button"
onClick={() => { if (remainSec <= 0) { setRemainSec(totalSec); doneRef.current = false;} setFinished(""); setRunning(true);}}
className="flex items-center gap-2 rounded-full bg-[var(--berry)] px-7 py-3 font-medium text-white shadow"
>
<Play size={19} aria-hidden /> {remainSec < totalSec && remainSec > 0? "继续专注": "开始专注"}
</button>
)}
<button
type="button" aria-label="重置番茄钟"
onClick={() => { setRunning(false); setRemainSec(totalSec); setFinished(""); doneRef.current = false;}}
className="flex items-center gap-1.5 rounded-full border-2 border-[var(--border)] px-5 py-3 font-medium"
>
<RotateCcw size={17} aria-hidden /> 重置
</button>
</div>
</div>

<div className="rounded-[22px] border-2 border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
<h3 className="font-display text-lg">专注记录</h3>
<p className="mt-1 text-sm text-[var(--dim)]">今日 {todayMinutes} 分钟 · 累计 {totalMinutes} 分钟 · 共 {focus.length} 次</p>
<ul className="mt-3 flex max-h-[52vh] flex-col gap-2 overflow-y-auto">
{focus.map((f) => (
<li key={f.id} className="flex items-center gap-3 rounded-2xl bg-[var(--surface2)] px-3.5 py-2.5">
<Timer className="shrink-0 text-[var(--berry)]" size={18} aria-hidden />
<div className="min-w-0 flex-1">
<p className="truncate font-medium">{f.taskTitle || "自由专注"}{f.isSample? "（示例）": ""}</p>
<p className="text-xs text-[var(--dim)]">
{new Date(f.createdAt).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"})}
</p>
</div>
<span className="text-sm font-medium">{f.minutes} 分钟</span>
<span className="inline-flex items-center gap-0.5 text-sm text-[var(--dim)]">
<Coins size={14} className="text-[var(--gold)]" aria-hidden />+{f.bellsEarned}
</span>
</li>
))}
{focus.length === 0 && (
<li className="rounded-2xl border-2 border-dashed border-[var(--border)] px-4 py-6 text-center text-sm text-[var(--dim)]">
还没有专注记录，开第一个番茄钟吧
</li>
)}
</ul>
</div>
</section>
);
}

function ShopTab({
catalog, bells, owned, placed, profile, hasSample, onBuy, onToggle, onSaveProfile, onLoadSample, onClearSample,
}: {
catalog: State["catalog"];
bells: number;
owned: string[];
placed: string[];
profile: State["profile"];
hasSample: boolean;
onBuy: (id: string) => void;
onToggle: (id: string) => void;
onSaveProfile: (a: { nickname: string; islandName: string; companion: VillagerId}) => void;
onLoadSample: () => void;
onClearSample: () => void;
}) {
const [nickname, setNickname] = useState(profile.nickname);
const [islandName, setIslandName] = useState(profile.islandName);
const [companion, setCompanion] = useState<VillagerId>(
(VILLAGER_IDS.includes(profile.companion as VillagerId)? profile.companion: "xiaoli") as VillagerId,
);
const [confirmClear, setConfirmClear] = useState(false);

return (
<section aria-label="装饰小店">
<div className="flex flex-wrap items-center gap-3">
<h2 className="font-display flex items-center gap-2 text-xl">
<ShoppingBag className="text-[var(--accent)]" size={20} aria-hidden /> 装饰小店
</h2>
<p className="text-sm text-[var(--dim)]">已收集 {owned.length} / {catalog.length} 件 · 买下的装饰会自动摆进店里场景</p>
<span className="ml-auto inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 font-medium">
<Coins size={17} className="text-[var(--gold)]" aria-hidden /> {bells.toLocaleString()} 铃钱
</span>
</div>

<ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
{catalog.map((item) => {
const meta = DECOR_ICONS[item.id];
const Icon = meta?.icon?? Sparkles;
const isOwned = owned.includes(item.id);
const isPlaced = placed.includes(item.id);
const afford = bells >= item.price;
return (
<li key={item.id} className="flex flex-col rounded-[20px] border-2 border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-sm">
<div className="flex h-16 items-center justify-center rounded-2xl" style={{ background: meta?.bg?? "var(--surface2)"}}>
<Icon size={34} className="text-[#4a3826]" aria-hidden />
</div>
<p className="mt-2.5 font-medium leading-tight">{item.name}</p>
<p className="mt-0.5 flex-1 text-xs leading-relaxed text-[var(--dim)]">{item.desc}</p>
{isOwned? (
<button
type="button" onClick={() => onToggle(item.id)} aria-pressed={isPlaced}
aria-label={`${isPlaced? "收起": "摆上"}装饰 ${item.name}`}
className={`mt-3 rounded-full py-2 text-sm font-medium ${isPlaced? "bg-[var(--accent)] text-[var(--on-accent)]": "border-2 border-[var(--border)]"}`}
>
{isPlaced? "已摆在店里": "摆上店里"}
</button>
): (
<button
type="button" onClick={() => onBuy(item.id)} disabled={!afford}
aria-label={`购买装饰 ${item.name}，${item.price} 铃钱`}
className={`mt-3 flex items-center justify-center gap-1 rounded-full py-2 text-sm font-medium ${afford? "bg-[var(--gold)] text-[#4a3826] shadow-sm": "cursor-not-allowed bg-[var(--surface2)] text-[var(--dim)]"}`}
>
<Coins size={15} aria-hidden /> {item.price} 铃钱{afford? " · 买下": ` · 还差 ${item.price - bells}`}
</button>
)}
</li>
);
})}
</ul>

<div className="mt-6 rounded-[22px] border-2 border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
<h3 className="font-display text-lg">我的资料与示例</h3>
<div className="mt-3 grid gap-3 sm:grid-cols-2">
<label className="text-sm">
<span className="mb-1 block text-[var(--dim)]">昵称</span>
<input {...FIELDS.saveProfile.nickname} aria-label="昵称" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="例如：小林" className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]" />
</label>
<label className="text-sm">
<span className="mb-1 block text-[var(--dim)]">岛名</span>
<input {...FIELDS.saveProfile.islandName} aria-label="岛名" value={islandName} onChange={(e) => setIslandName(e.target.value)} placeholder="例如：椰子岛" className="w-full rounded-xl border-2 border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 outline-none focus:border-[var(--accent)]" />
</label>
</div>
<p className="mt-4 text-sm text-[var(--dim)]">常驻伙伴</p>
<div className="mt-2 flex flex-wrap gap-2">
{VILLAGER_IDS.map((id) => (
<button
key={id} type="button" onClick={() => setCompanion(id)} aria-pressed={companion === id}
aria-label={`选择伙伴 ${VILLAGERS[id].name}`}
className={`flex items-center gap-2 rounded-full border-2 py-1 pl-1 pr-3.5 ${companion === id? "border-[var(--accent)] bg-[var(--surface2)]": "border-[var(--border)]"}`}
>
<VillagerAvatar id={id} size={30} />
<span className="text-sm font-medium">{VILLAGERS[id].name}</span>
</button>
))}
</div>
<div className="mt-4 flex flex-wrap items-center gap-2">
<button type="button" onClick={() => onSaveProfile({ nickname: nickname.trim(), islandName: islandName.trim(), companion})} className="flex items-center gap-1 rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)] shadow">
保存资料 <ChevronRight size={16} aria-hidden />
</button>
{!hasSample && (
<button type="button" onClick={onLoadSample} className="rounded-full border-2 border-[var(--border)] px-4 py-2.5 font-medium">载入示例数据</button>
)}
{hasSample && (confirmClear? (
<button type="button" onClick={() => { onClearSample(); setConfirmClear(false);}} className="flex items-center gap-1 rounded-full bg-[var(--berry)] px-4 py-2.5 font-medium text-white">
<X size={16} aria-hidden /> 确认清空全部示例
</button>
): (
<button type="button" onClick={() => setConfirmClear(true)} className="rounded-full border-2 border-[var(--berry)] px-4 py-2.5 font-medium text-[var(--berry)]">一键清空示例</button>
))}
</div>
<p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
村民为虚构陪伴角色，闲聊回复来自本地台词库。任务、铃钱、装饰与专注记录都保存在你自己的空间里。
</p>
</div>
</section>
);
}
