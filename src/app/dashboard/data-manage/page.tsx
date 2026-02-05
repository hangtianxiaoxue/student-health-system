'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Upload, Database, BarChart3, Trash2, Users, Settings, HardDrive, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { apiGet, apiPost, apiDelete } from '@/lib/api';

export default function DataManagePage() {
  const [stats, setStats] = useState({
    studentCount: 0,
    recordCount: 0,
    ruleCount: 0,
    storageSize: '0 KB',
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadStats();
  }, []);

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadStats();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const loadStats = async () => {
    try {
      const [studentsRes, recordsRes] = await Promise.all([
        apiGet('/api/students'),
        apiGet('/api/health-records'),
      ]);

      const studentsData = await studentsRes.json();
      const recordsData = await recordsRes.json();

      setStats({
        studentCount: studentsData.success ? studentsData.data.length : 0,
        recordCount: recordsData.success ? recordsData.data.length : 0,
        ruleCount: 0,
        storageSize: '0 KB',
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleExportAll = async () => {
    setIsLoading(true);
    try {
      const [studentsRes, recordsRes] = await Promise.all([
        apiGet('/api/students'),
        apiGet('/api/health-records'),
      ]);

      const studentsData = await studentsRes.json();
      const recordsData = await recordsRes.json();

      const students = studentsData.success ? studentsData.data : [];
      const records = recordsData.success ? recordsData.data : [];
      
      const data = {
        exportTime: new Date().toISOString(),
        students,
        records,
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `health-tracking-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: '导出成功',
        description: '所有数据已导出',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('确定要清空所有数据吗？此操作不可撤销！')) {
      return;
    }

    if (!confirm('再次确认：这将删除所有学生和检查记录数据！')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiPost('/api/data/cleanup', { action: 'clearAll' });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '清理失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      toast({
        title: '清理成功',
        description: data.message + '。请刷新系统概览页面查看最新数据。',
      });
      
      // 显示详细的清理统计
      if (data.stats) {
        console.log('Cleanup stats:', data.stats);
        const { deletedRecordsCount, deletedStudentsCount, deletedClassesCount, deletedUsersCount } = data.stats;
        alert(`清理完成！\n删除健康记录：${deletedRecordsCount} 条\n删除学生：${deletedStudentsCount} 人\n删除班级：${deletedClassesCount} 个\n删除用户：${deletedUsersCount} 人`);
      }
      
      await loadStats();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: '清理失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('确定要清理1年前的历史记录吗？此操作不可撤销。')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiPost('/api/data/cleanup', { action: 'clearHistory' });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '清理失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      toast({
        title: '清理成功',
        description: data.message,
      });
      await loadStats();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: '清理失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 页面标题和刷新按钮 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">数据管理</h1>
        <Button onClick={loadStats} variant="outline" size="sm">
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* 统计信息 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">学生总数</p>
                <p className="text-2xl font-bold mt-1">{stats.studentCount}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">检查记录数</p>
                <p className="text-2xl font-bold mt-1">{stats.recordCount}</p>
              </div>
              <Database className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">自动规则数</p>
                <p className="text-2xl font-bold mt-1">{stats.ruleCount}</p>
              </div>
              <Settings className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">存储占用</p>
                <p className="text-2xl font-bold mt-1">{stats.storageSize}</p>
              </div>
              <HardDrive className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 数据备份 */}
      <Card>
        <CardHeader>
          <CardTitle>数据备份</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleExportAll} disabled={isLoading}>
            <Download className="h-4 w-4 mr-2" />
            导出所有数据
          </Button>
          <Button variant="outline" disabled>
            <Upload className="h-4 w-4 mr-2" />
            恢复数据（开发中）
          </Button>
        </CardContent>
      </Card>

      {/* 数据清理 */}
      <Card>
        <CardHeader>
          <CardTitle>数据清理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="outline"
            onClick={handleClearAll}
            disabled={isLoading}
          >
            <Database className="h-4 w-4 mr-2" />
            清空所有数据
          </Button>
          <Button
            variant="outline"
            onClick={handleClearHistory}
            disabled={isLoading}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            清理历史记录（1年前）
          </Button>
          <Button variant="outline" disabled>
            <BarChart3 className="h-4 w-4 mr-2" />
            导出统计报表（开发中）
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
