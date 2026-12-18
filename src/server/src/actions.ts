import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

export const DECOR_CATALOG = [
{ id: "plant", name: "窗边绿植", price: 200, desc: "叶子会跟着海风轻轻晃"},
{ id: "poster", name: "岛屿海报", price: 300, desc: "画着日落时分的码头"},
{ id: "lamp", name: "蘑菇台灯", price: 350, desc: "晚上亮起暖暖的光"},
{ id: "cushion", name: "猫咪坐垫", price: 450, desc: "软乎乎，村民最爱抢"},
{ id: "rug", name: "格纹地毯", price: 500, desc: "踩上去像踩在云朵上"},
{ id: "clock", name: "布谷鸟钟", price: 550, desc: "整点会探出小脑袋"},
{ id: "lights", name: "星星串灯", price: 600, desc: "把天花板变成夜空"},
{ id: "bonsai", name: "小松盆景", price: 700, desc: "店长每天给它浇水"},
{ id: "bookshelf", name: "原木书架", price: 800, desc: "塞满了岛上的旧杂志"},
{ id: "espresso", name: "手摇咖啡机", price: 900, desc: "现磨的香气飘满整条街"},
{ id: "sofa", name: "云朵沙发", price: 1100, desc: "坐下就不想起来了"},
{ id: "musicbox", name: "八音盒", price: 1200, desc: "转一圈，整间店都安静下来"},
{ id: "aquarium", name: "小鱼缸", price: 1500, desc: "两条小鱼在里面追泡泡"},
{ id: "fireplace", name: "砖砌壁炉", price: 2000, desc: "冬天整个岛都想来蹭暖"},
] as const;

const VILLAGERS = ["xiaoli", "abu", "mianmian", "dianzhang"] as const;
type VillagerId = (typeof VILLAGERS)[number];

const REPLIES: Record<string, string[]> = {
tired: [
"累了就先靠一会儿吧，我给你续杯热牛奶，任务不会跑掉的。",
"今天已经很努力啦。休息也是岛民生活的一部分哦。",
"要不要去海边走走？回来再看任务板，会顺眼很多。",
],
task: [
"任务板我帮你盯着呢，一件一件来，先挑最小的那件热热身。",
"做完记得来柜台领铃钱，我把钱袋都准备好了。",
"大任务拆成小块，就像切蛋糕一样，一口一口吃。",
],
coffee: [
"今天的豆子是新到的，带一点坚果香，要尝尝吗？",
"咖啡配任务，效率翻倍——这是店里的祖传秘方。",
"我给你拉个叶子图案，喝完这杯再开工。",
],
happy: [
"嘿嘿，你开心我就开心，今天岛上的风都甜甜的。",
"这种好心情要记下来，贴在咖啡馆的留言墙上！",
"太棒啦，值得奖励自己一块小饼干。",
],
sad: [
"没关系，难过的日子也会过去的。先喝点热的，我陪你坐会儿。",
"想哭就哭一会儿吧，店里没人会笑话你。",
"明天太阳照常升起，岛上的花也照常开。慢慢来。",
],
weather: [
"今天的云像棉花糖，适合把任务搬到窗边做。",
"风里有海的味道，是个适合出门散步的好天气。",
"不管晴天雨天，咖啡馆的灯都为你亮着。",
],
bells: [
"铃钱攒起来可以买装饰，把小店布置成你喜欢的样子。",
"叮铃叮铃，钱袋鼓起来的声音最好听了。",
"完成任务和专注都有铃钱，慢慢攒，不着急。",
],
hello: [
"你来啦！今天想喝点什么，还是先看看任务板？",
"欢迎光临，今天的座位还是靠窗那个老位置。",
"早上好呀，岛上的花都开了，你也精神起来啦。",
],
generic: [
"嗯嗯，我听着呢。岛上最近没什么大事，就是你的事最重要。",
"说起来，昨天阿布在河边钓到一条好大的鱼，炫耀了一整天。",
"我刚烤了小饼干，你要不要来一块？边吃边聊。",
"这种事急不来，像煮咖啡一样，火候到了自然香。",
"你说的有道理。来，续杯，慢慢说。",
"今天店里放的是老唱片，听着听着心就静下来了。",
],
};

function pickReply(text: string, seed: number): string {
const t = text.toLowerCase();
let bucket = "generic";
if (/累|困|疲|没劲|不想动|躺/.test(t)) bucket = "tired";
else if (/任务|待办|工作|作业| deadline|截止|忙/.test(t)) bucket = "task";
else if (/咖啡|拿铁|美式|喝/.test(t)) bucket = "coffee";
else if (/开心|高兴|太棒|成功|完成啦|好耶|哈哈/.test(t)) bucket = "happy";
else if (/难过|伤心|哭|烦|焦虑|压力|不开心/.test(t)) bucket = "sad";
else if (/天气|下雨|晴天|太阳|风/.test(t)) bucket = "weather";
else if (/铃钱|钱|买|装饰|商店/.test(t)) bucket = "bells";
else if (/你好|hi|hello|早上好|下午好|晚上好|在吗/.test(t)) bucket = "hello";
const list = REPLIES[bucket]?? REPLIES.generic?? [];
return list[seed % list.length]?? "嗯嗯，我听着呢。";
}

async function getProfile(ctx: Ctx) {
const db = ctx.db<typeof schema>();
const rows = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
if (rows[0]) return rows[0];
const [created] = await db.insert(schema.profile).values({ id: 1}).returning();
if (!created) throw new Error("初始化咖啡馆失败");
return created;
}

function parseList(raw: string): string[] {
try {
const v: unknown = JSON.parse(raw);
return Array.isArray(v)? v.filter((x): x is string => typeof x === "string"): [];
} catch {
return [];
}
}

const profileShape = z.object({
nickname: z.string(),
islandName: z.string(),
companion: z.string(),
bells: z.number(),
ownedDecor: z.array(z.string()),
placedDecor: z.array(z.string()),
onboarded: z.boolean(),
});

function profileOut(row: typeof schema.profile.$inferSelect): z.infer<typeof profileShape> {
return {
nickname: row.nickname,
islandName: row.islandName,
companion: row.companion,
bells: row.bells,
ownedDecor: parseList(row.ownedDecor),
placedDecor: parseList(row.placedDecor),
onboarded: row.onboarded === 1,
};
}

const taskShape = z.object({
id: z.number(),
title: z.string(),
note: z.string(),
category: z.string(),
priority: z.enum(["low", "normal", "high"]),
status: z.enum(["todo", "doing", "done"]),
bells: z.number(),
dueDate: z.string(),
isSample: z.boolean(),
createdAt: z.string(),
completedAt: z.string().nullable(),
});

const taskFields = {
title: z.string().trim().min(1, "先写下任务名字").max(80),
note: z.string().max(300).default(""),
category: z.string().trim().min(1).max(12).default("日常"),
priority: z.enum(["low", "normal", "high"]).default("normal"),
bells: z.number().int().min(10).max(2000).default(100),
dueDate: z.string().max(10).default(""),
};

export const Actions = {
getState: defineAction({
description: "读取咖啡馆全部状态：资料、铃钱、任务、闲聊记录、专注记录与装饰目录。",
request: z.object({}),
response: z.object({
profile: profileShape,
tasks: z.array(taskShape),
messages: z.array(
z.object({ id: z.number(), sender: z.string(), text: z.string(), isSample: z.boolean(), createdAt: z.string()}),
),
focus: z.array(
z.object({ id: z.number(), taskTitle: z.string(), minutes: z.number(), bellsEarned: z.number(), isSample: z.boolean(), createdAt: z.string()}),
),
catalog: z.array(z.object({ id: z.string(), name: z.string(), price: z.number(), desc: z.string()})),
}),
async handler(ctx) {
const db = ctx.db<typeof schema>();
const profile = await getProfile(ctx);
const taskRows = await db.select().from(schema.tasks).orderBy(asc(schema.tasks.id));
const msgRows = await db.select().from(schema.chatMessages).orderBy(desc(schema.chatMessages.id)).limit(120);
const focusRows = await db.select().from(schema.focusSessions).orderBy(desc(schema.focusSessions.id)).limit(60);
return {
profile: profileOut(profile),
tasks: taskRows.map((t) => ({
id: t.id,
title: t.title,
note: t.note,
category: t.category,
priority: t.priority,
status: t.status,
bells: t.bells,
dueDate: t.dueDate,
isSample: t.isSample === 1,
createdAt: t.createdAt.toISOString(),
completedAt: t.completedAt? t.completedAt.toISOString(): null,
})),
messages: msgRows.reverse().map((m) => ({
id: m.id,
sender: m.sender,
text: m.text,
isSample: m.isSample === 1,
createdAt: m.createdAt.toISOString(),
})),
focus: focusRows.map((f) => ({
id: f.id,
taskTitle: f.taskTitle,
minutes: f.minutes,
bellsEarned: f.bellsEarned,
isSample: f.isSample === 1,
createdAt: f.createdAt.toISOString(),
})),
catalog: DECOR_CATALOG.map((d) => ({...d})),
};
},
}),

saveProfile: defineAction({
description: "保存岛民资料（昵称、岛名、常驻伙伴），首次保存即完成引导。",
request: z.object({
nickname: z.string().trim().max(20).default(""),
islandName: z.string().trim().max(20).default(""),
companion: z.enum(VILLAGERS).default("xiaoli"),
}),
response: z.object({ profile: profileShape}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await getProfile(ctx);
const [row] = await db
.update(schema.profile)
.set({ nickname: args.nickname, islandName: args.islandName, companion: args.companion, onboarded: 1})
.where(eq(schema.profile.id, 1))
.returning();
if (!row) throw new Error("保存失败");
ctx.invalidateQueries();
return { profile: profileOut(row)};
},
}),

loadSample: defineAction({
description: "载入带标记的示例任务、闲聊与专注记录，可一键清空。",
request: z.object({}),
response: z.object({ ok: z.boolean()}),
async handler(ctx) {
const db = ctx.db<typeof schema>();
await getProfile(ctx);
const existing = await db.select().from(schema.tasks).where(eq(schema.tasks.isSample, 1));
if (existing.length > 0) return { ok: true};
const now = Date.now();
await db.insert(schema.tasks).values([
{ title: "给阳台的花浇水", note: "顺便看看有没有新芽", category: "日常", priority: "low", status: "todo", bells: 50, isSample: 1},
{ title: "写完本周周报", note: "先列提纲，再填内容", category: "工作", priority: "high", status: "doing", bells: 200, isSample: 1},
{ title: "背 20 个单词", note: "", category: "学习", priority: "normal", status: "todo", bells: 100, isSample: 1},
{ title: "整理桌面文件", note: "按项目归档", category: "工作", priority: "normal", status: "todo", bells: 120, isSample: 1},
{ title: "晨跑 3 公里", note: "", category: "健康", priority: "normal", status: "done", bells: 150, rewarded: 1, isSample: 1, completedAt: new Date(now - 3600_000)},
{ title: "给朋友回消息", note: "", category: "日常", priority: "low", status: "done", bells: 60, rewarded: 1, isSample: 1, completedAt: new Date(now - 7200_000)},
]);
await db.insert(schema.chatMessages).values([
{ sender: "dianzhang", text: "欢迎光临，今天的咖啡豆是新到的，带一点坚果香。", isSample: 1},
{ sender: "me", text: "今天任务有点多，先喝一杯再说。", isSample: 1},
{ sender: "xiaoli", text: "一件一件来，先挑最小的那件热热身，做完来柜台领铃钱哦。", isSample: 1},
]);
await db.insert(schema.focusSessions).values([
{ taskTitle: "写周报", minutes: 25, bellsEarned: 100, isSample: 1},
{ taskTitle: "背单词", minutes: 15, bellsEarned: 60, isSample: 1},
]);
ctx.invalidateQueries();
return { ok: true};
},
}),

clearSample: defineAction({
description: "清空全部数据，不影响用户自己的记录与铃钱。",
request: z.object({}),
response: z.object({ ok: z.boolean()}),
async handler(ctx) {
const db = ctx.db<typeof schema>();
await db.delete(schema.tasks).where(eq(schema.tasks.isSample, 1));
await db.delete(schema.chatMessages).where(eq(schema.chatMessages.isSample, 1));
await db.delete(schema.focusSessions).where(eq(schema.focusSessions.isSample, 1));
ctx.invalidateQueries();
return { ok: true};
},
}),

addTask: defineAction({
description: "往任务板添加一件新任务，可设分类、优先级、铃钱奖励与截止日。",
request: z.object(taskFields),
response: z.object({ id: z.number()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const [row] = await db.insert(schema.tasks).values({...args}).returning();
if (!row) throw new Error("添加失败");
ctx.invalidateQueries();
return { id: row.id};
},
}),

updateTask: defineAction({
description: "编辑一件任务的标题、备注、分类、优先级、奖励与截止日。",
request: z.object({ id: z.number().int(),...taskFields}),
response: z.object({ ok: z.boolean()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const { id,...fields} = args;
await db.update(schema.tasks).set(fields).where(eq(schema.tasks.id, id));
ctx.invalidateQueries();
return { ok: true};
},
}),

moveTask: defineAction({
description: "移动任务状态（待办/进行中/已完成）；首次完成时发放铃钱奖励。",
request: z.object({ id: z.number().int(), status: z.enum(["todo", "doing", "done"])}),
response: z.object({ ok: z.boolean(), bellsAwarded: z.number(), balance: z.number()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const profile = await getProfile(ctx);
const rows = await db.select().from(schema.tasks).where(eq(schema.tasks.id, args.id));
const task = rows[0];
if (!task) throw new Error("任务不存在");
let awarded = 0;
let balance = profile.bells;
const patch: Partial<typeof schema.tasks.$inferInsert> = { status: args.status};
if (args.status === "done") {
patch.completedAt = new Date();
if (task.rewarded!== 1) {
awarded = task.bells;
balance = profile.bells + awarded;
patch.rewarded = 1;
await db.update(schema.profile).set({ bells: balance}).where(eq(schema.profile.id, 1));
}
} else {
patch.completedAt = null;
}
await db.update(schema.tasks).set(patch).where(eq(schema.tasks.id, args.id));
ctx.invalidateQueries();
return { ok: true, bellsAwarded: awarded, balance};
},
}),

deleteTask: defineAction({
description: "删除一件任务。",
request: z.object({ id: z.number().int()}),
response: z.object({ ok: z.boolean()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await db.delete(schema.tasks).where(eq(schema.tasks.id, args.id));
ctx.invalidateQueries();
return { ok: true};
},
}),

sendChat: defineAction({
description: "在咖啡馆里发一句话，村民会用本地台词库回复（不消耗额度）。",
request: z.object({
text: z.string().trim().min(1, "先说点什么吧").max(300),
villager: z.enum(VILLAGERS).default("xiaoli"),
}),
response: z.object({ reply: z.string(), villager: z.string()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
await db.insert(schema.chatMessages).values({ sender: "me", text: args.text});
const count = (await db.select().from(schema.chatMessages)).length;
const villager: VillagerId = args.villager;
const reply = pickReply(args.text, count + villager.length);
await db.insert(schema.chatMessages).values({ sender: villager, text: reply});
ctx.invalidateQueries();
return { reply, villager};
},
}),

logFocus: defineAction({
description: "记录一次完成的番茄钟专注，按每分钟 4 铃钱发放奖励。",
request: z.object({
minutes: z.number().int().min(1).max(180),
taskTitle: z.string().max(80).default(""),
}),
response: z.object({ bellsEarned: z.number(), balance: z.number()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const profile = await getProfile(ctx);
const earned = args.minutes * 4;
const balance = profile.bells + earned;
await db.insert(schema.focusSessions).values({
taskTitle: args.taskTitle,
minutes: args.minutes,
bellsEarned: earned,
});
await db.update(schema.profile).set({ bells: balance}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return { bellsEarned: earned, balance};
},
}),

buyDecor: defineAction({
description: "用铃钱购买一件装饰并摆进咖啡馆。",
request: z.object({ decorId: z.string().min(1)}),
response: z.object({ ok: z.boolean(), balance: z.number(), message: z.string()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const profile = await getProfile(ctx);
const item = DECOR_CATALOG.find((d) => d.id === args.decorId);
if (!item) throw new Error("这件装饰不存在");
const owned = parseList(profile.ownedDecor);
const placed = parseList(profile.placedDecor);
if (owned.includes(item.id)) return { ok: false, balance: profile.bells, message: "已经拥有啦"};
if (profile.bells < item.price)
return { ok: false, balance: profile.bells, message: `铃钱还差 ${item.price - profile.bells}，先去做几件任务吧`};
const balance = profile.bells - item.price;
await db
.update(schema.profile)
.set({
bells: balance,
ownedDecor: JSON.stringify([...owned, item.id]),
placedDecor: JSON.stringify([...placed, item.id]),
})
.where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return { ok: true, balance, message: `${item.name} 已经摆进店里啦`};
},
}),

toggleDecor: defineAction({
description: "把已拥有的装饰摆上或收起。",
request: z.object({ decorId: z.string().min(1)}),
response: z.object({ ok: z.boolean(), placed: z.boolean()}),
async handler(ctx, args) {
const db = ctx.db<typeof schema>();
const profile = await getProfile(ctx);
const owned = parseList(profile.ownedDecor);
if (!owned.includes(args.decorId)) return { ok: false, placed: false};
const placed = parseList(profile.placedDecor);
const isPlaced = placed.includes(args.decorId);
const next = isPlaced? placed.filter((x) => x!== args.decorId): [...placed, args.decorId];
await db.update(schema.profile).set({ placedDecor: JSON.stringify(next)}).where(eq(schema.profile.id, 1));
ctx.invalidateQueries();
return { ok: true, placed:!isPlaced};
},
}),
} satisfies ActionsModule;
