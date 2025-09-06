import {
  users, sessions, voiceCommands, actionPlans, actionLogs, systemStatus,
  type User, type InsertUser, type Session, type InsertSession,
  type VoiceCommand, type InsertVoiceCommand, type ActionPlan, type InsertActionPlan,
  type ActionLog, type InsertActionLog, type SystemStatus, type InsertSystemStatus
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Sessions
  createSession(session: InsertSession): Promise<Session>;
  getSession(id: string): Promise<Session | undefined>;
  updateSession(id: string, updates: Partial<Session>): Promise<Session | undefined>;
  getActiveSessions(): Promise<Session[]>;

  // Voice Commands
  createVoiceCommand(command: InsertVoiceCommand): Promise<VoiceCommand>;
  getVoiceCommand(id: string): Promise<VoiceCommand | undefined>;
  getSessionCommands(sessionId: string): Promise<VoiceCommand[]>;

  // Action Plans
  createActionPlan(plan: InsertActionPlan): Promise<ActionPlan>;
  getActionPlan(id: string): Promise<ActionPlan | undefined>;
  updateActionPlan(id: string, updates: Partial<ActionPlan>): Promise<ActionPlan | undefined>;
  getActiveActionPlans(): Promise<ActionPlan[]>;

  // Action Logs
  createActionLog(log: InsertActionLog): Promise<ActionLog>;
  getPlanLogs(planId: string): Promise<ActionLog[]>;
  getRecentLogs(limit: number): Promise<ActionLog[]>;

  // System Status
  updateSystemStatus(status: InsertSystemStatus): Promise<SystemStatus>;
  getLatestSystemStatus(): Promise<SystemStatus | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async createSession(session: InsertSession): Promise<Session> {
    const [newSession] = await db.insert(sessions).values(session).returning();
    return newSession;
  }

  async getSession(id: string): Promise<Session | undefined> {
    const [session] = await db.select().from(sessions).where(eq(sessions.id, id));
    return session || undefined;
  }

  async updateSession(id: string, updates: Partial<Session>): Promise<Session | undefined> {
    const [session] = await db
      .update(sessions)
      .set(updates)
      .where(eq(sessions.id, id))
      .returning();
    return session || undefined;
  }

  async getActiveSessions(): Promise<Session[]> {
    return await db
      .select()
      .from(sessions)
      .where(sql`${sessions.endTime} IS NULL`)
      .orderBy(desc(sessions.startTime));
  }

  async createVoiceCommand(command: InsertVoiceCommand): Promise<VoiceCommand> {
    const [voiceCommand] = await db.insert(voiceCommands).values(command).returning();
    return voiceCommand;
  }

  async getVoiceCommand(id: string): Promise<VoiceCommand | undefined> {
    const [command] = await db.select().from(voiceCommands).where(eq(voiceCommands.id, id));
    return command || undefined;
  }

  async getSessionCommands(sessionId: string): Promise<VoiceCommand[]> {
    return await db
      .select()
      .from(voiceCommands)
      .where(eq(voiceCommands.sessionId, sessionId))
      .orderBy(desc(voiceCommands.timestamp));
  }

  async createActionPlan(plan: InsertActionPlan): Promise<ActionPlan> {
    const [actionPlan] = await db.insert(actionPlans).values(plan).returning();
    return actionPlan;
  }

  async getActionPlan(id: string): Promise<ActionPlan | undefined> {
    const [plan] = await db.select().from(actionPlans).where(eq(actionPlans.id, id));
    return plan || undefined;
  }

  async updateActionPlan(id: string, updates: Partial<ActionPlan>): Promise<ActionPlan | undefined> {
    const [plan] = await db
      .update(actionPlans)
      .set(updates)
      .where(eq(actionPlans.id, id))
      .returning();
    return plan || undefined;
  }

  async getActiveActionPlans(): Promise<ActionPlan[]> {
    return await db
      .select()
      .from(actionPlans)
      .where(and(
        eq(actionPlans.status, "executing"),
      ))
      .orderBy(desc(actionPlans.createdAt));
  }

  async createActionLog(log: InsertActionLog): Promise<ActionLog> {
    const [actionLog] = await db.insert(actionLogs).values(log).returning();
    return actionLog;
  }

  async getPlanLogs(planId: string): Promise<ActionLog[]> {
    return await db
      .select()
      .from(actionLogs)
      .where(eq(actionLogs.planId, planId))
      .orderBy(actionLogs.stepIndex);
  }

  async getRecentLogs(limit: number = 50): Promise<ActionLog[]> {
    return await db
      .select()
      .from(actionLogs)
      .orderBy(desc(actionLogs.timestamp))
      .limit(limit);
  }

  async updateSystemStatus(status: InsertSystemStatus): Promise<SystemStatus> {
    const [systemStat] = await db.insert(systemStatus).values(status).returning();
    return systemStat;
  }

  async getLatestSystemStatus(): Promise<SystemStatus | undefined> {
    const [status] = await db
      .select()
      .from(systemStatus)
      .orderBy(desc(systemStatus.timestamp))
      .limit(1);
    return status || undefined;
  }
}

export const storage = new DatabaseStorage();
