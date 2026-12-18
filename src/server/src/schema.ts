import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const profile = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  nickname: text("nickname").notNull().default(""),
  islandName: text("island_name").notNull().default(""),
  companion: text("companion").notNull().default("xiaoli"),
  bells: integer("bells").notNull().default(300),
  ownedDecor: text("owned_decor").notNull().default("[]"),
  placedDecor: text("placed_decor").notNull().default("[]"),
  onboarded: integer("onboarded").notNull().default(0),
});

export const tasks = sqliteTable("tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  note: text("note").notNull().default(""),
  category: text("category").notNull().default("日常"),
  priority: text("priority", { enum: ["low", "normal", "high"] }).notNull().default("normal"),
  status: text("status", { enum: ["todo", "doing", "done"] }).notNull().default("todo"),
  bells: integer("bells").notNull().default(100),
  dueDate: text("due_date").notNull().default(""),
  rewarded: integer("rewarded").notNull().default(0),
  isSample: integer("is_sample").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});

export const chatMessages = sqliteTable("chat_messages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sender: text("sender").notNull(), // "me" or villager id
  text: text("text").notNull(),
  isSample: integer("is_sample").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const focusSessions = sqliteTable("focus_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  taskTitle: text("task_title").notNull().default(""),
  minutes: integer("minutes").notNull(),
  bellsEarned: integer("bells_earned").notNull().default(0),
  isSample: integer("is_sample").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
