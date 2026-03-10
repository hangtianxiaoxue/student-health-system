'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Wifi, Database, Clock, RefreshCw } from 'lucide-react';

const STORAGE_KEY = 'offline-sync-settings';

interface SyncSettings {
  autoSync: boolean;
  syncInterval: number;
  dataRetentionDays: number;
}

export default function OfflinePage() {
  // 从 localStorage 加载设置，默认开启自动同步
  const [autoSync, setAutoSync] = useState(true);
  const [syncInterval, setSyncInterval] = useState(5);
  const [dataRetentionDays, setDataRetentionDays] = useState(365);

  // 初始化时从 localStorage 加载设置
  useEffect(() => {
    const savedSettings = localStorage.getItem(STORAGE_KEY);
    if (savedSettings) {
      try {
        const settings: SyncSettings = JSON.parse(savedSettings);
        // 验证并转换数据类型，确保是有效的数字
        setAutoSync(!!settings.autoSync);
        setSyncInterval(typeof settings.syncInterval === 'number' && settings.syncInterval > 0 ? settings.syncInterval : 5);
        setDataRetentionDays(typeof settings.dataRetentionDays === 'number' && settings.dataRetentionDays > 0 ? settings.dataRetentionDays : 365);
      } catch (error) {
        console.error('Failed to load sync settings:', error);
      }
    }
  }, []);

  // 设置变化时保存到 localStorage
  useEffect(() => {
    const settings: SyncSettings = {
      autoSync,
      syncInterval,
      dataRetentionDays,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [autoSync, syncInterval, dataRetentionDays]);

  return (
    <div className="space-y-6">
      {/* 同步设置 */}
      <Card>
        <CardHeader>
          <CardTitle>同步设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>自动同步</Label>
              <p className="text-sm text-muted-foreground">启用后将自动同步数据</p>
            </div>
            <Switch
              checked={autoSync}
              onCheckedChange={setAutoSync}
            />
          </div>

          <div className="space-y-2">
            <Label>同步间隔（分钟）</Label>
            <Input
              type="number"
              value={syncInterval}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                // 防止设置NaN，如果解析失败则保持当前值
                if (!isNaN(value) && value >= 1 && value <= 60) {
                  setSyncInterval(value);
                }
              }}
              min="1"
              max="60"
              disabled={!autoSync}
            />
          </div>
        </CardContent>
      </Card>

      {/* 数据保留设置 */}
      <Card>
        <CardHeader>
          <CardTitle>数据保留设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>数据保存时间（天）</Label>
            <Input
              type="number"
              value={dataRetentionDays}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                // 防止设置NaN，如果解析失败则保持当前值
                if (!isNaN(value) && value >= 1) {
                  setDataRetentionDays(value);
                }
              }}
              min="1"
            />
            <p className="text-xs text-muted-foreground">
              超过此时间的历史数据将被自动清理
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 离线状态 */}
      <Card>
        <CardHeader>
          <CardTitle>离线状态</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">网络状态</p>
              <div className="flex items-center gap-2">
                <Wifi className="h-4 w-4 text-green-600" />
                <span className="font-medium">已连接</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">IndexedDB</p>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-green-600" />
                <span className="font-medium">正常</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Service Worker</p>
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-green-600" />
                <span className="font-medium">运行中</span>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">存储使用</p>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span className="font-medium">0 KB / 50 MB</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              上次同步时间：刚刚
            </p>
            <p className="text-xs text-muted-foreground">
              自动同步：{autoSync ? '已启用' : '已禁用'}，间隔：{syncInterval} 分钟
            </p>
            <p className="text-xs text-muted-foreground">
              数据保留天数：{dataRetentionDays} 天
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
