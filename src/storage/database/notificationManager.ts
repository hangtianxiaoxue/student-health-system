import { eq, and, SQL, lt, sql } from "drizzle-orm";
import { getDb } from "coze-coding-dev-sdk";
import { notifications, insertNotificationSchema } from "./shared/schema";
import type { Notification, InsertNotification } from "./shared/schema";

export class NotificationManager {
  async createNotification(data: InsertNotification): Promise<Notification> {
    const db = await getDb();
    const validated = insertNotificationSchema.parse({
      ...data,
      expiresAt: data.expiresAt || new Date(Date.now() + 3000), // 默认3秒后过期
    });
    const [notification] = await db.insert(notifications).values(validated).returning();
    return notification;
  }

  async getNotifications(options: {
    skip?: number;
    limit?: number;
    userId?: string;
    unreadOnly?: boolean;
    filters?: Partial<Pick<Notification, "id" | "type" | "createdBy">>;
  } = {}): Promise<Notification[]> {
    const { skip = 0, limit = 100, userId, unreadOnly = false, filters = {} } = options;
    const db = await getDb();

    const conditions: SQL[] = [lt(notifications.expiresAt, new Date(Date.now() + 3000 * 60))]; // 只获取未过期的通知
    
    if (filters.id !== undefined) {
      conditions.push(eq(notifications.id, filters.id));
    }
    if (filters.type !== undefined) {
      conditions.push(eq(notifications.type, filters.type));
    }
    if (filters.createdBy !== undefined && filters.createdBy !== null) {
      conditions.push(eq(notifications.createdBy, filters.createdBy));
    }
    
    if (userId && unreadOnly) {
      // 对于只读未读消息，需要检查 is_read 字段中是否包含该 userId
      conditions.push(sql`NOT (${notifications.isRead}->>${userId} = true)`);
    }

    if (conditions.length > 0) {
      return db
        .select()
        .from(notifications)
        .where(and(...conditions))
        .orderBy(notifications.createdAt)
        .limit(limit)
        .offset(skip);
    }

    return db
      .select()
      .from(notifications)
      .orderBy(notifications.createdAt)
      .limit(limit)
      .offset(skip);
  }

  async getNotificationById(id: string): Promise<Notification | null> {
    const db = await getDb();
    const [notification] = await db.select().from(notifications).where(eq(notifications.id, id));
    return notification || null;
  }

  async markAsRead(userId: string, notificationId?: string): Promise<void> {
    const db = await getDb();
    
    if (notificationId) {
      // 标记单个通知为已读
      const [notification] = await db
        .select()
        .from(notifications)
        .where(eq(notifications.id, notificationId));
      
      if (notification) {
        const isRead = notification.isRead as Record<string, boolean>;
        await db
          .update(notifications)
          .set({
            isRead: {
              ...isRead,
              [userId]: true,
            },
          })
          .where(eq(notifications.id, notificationId));
      }
    } else {
      // 标记所有通知为已读
      const allNotifications = await db.select().from(notifications);
      for (const notification of allNotifications) {
        const isRead = notification.isRead as Record<string, boolean>;
        await db
          .update(notifications)
          .set({
            isRead: {
              ...isRead,
              [userId]: true,
            },
          })
          .where(eq(notifications.id, notification.id));
      }
    }
  }

  async deleteNotification(id: string): Promise<boolean> {
    const db = await getDb();
    const result = await db.delete(notifications).where(eq(notifications.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  async cleanupExpiredNotifications(): Promise<number> {
    const db = await getDb();
    const result = await db
      .delete(notifications)
      .where(lt(notifications.expiresAt, new Date()));
    return result.rowCount ?? 0;
  }

  async getUnreadCount(userId: string): Promise<number> {
    const db = await getDb();
    const allNotifications = await db.select().from(notifications);
    let unreadCount = 0;
    
    for (const notification of allNotifications) {
      const isRead = notification.isRead as Record<string, boolean>;
      if (!isRead[userId]) {
        unreadCount++;
      }
    }
    
    return unreadCount;
  }

  async broadcastNotification(type: string, message: string, createdBy: string): Promise<Notification> {
    return this.createNotification({
      type,
      message,
      createdBy,
    });
  }
}

export const notificationManager = new NotificationManager();
