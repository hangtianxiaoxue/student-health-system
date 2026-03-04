'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  Activity, 
  RefreshCw,
  Calendar
} from 'lucide-react';
import { apiGet } from '@/lib/api';
import { useAppStore } from '@/store/app';

export default function ClassOverviewPage() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    studentCount: 0,
    todayAbnormal: 0,
    todayLeave: 0,
    completionRate: 0,
    className: '',
  });

  useEffect(() => {
    if (!user?.classId) {
      router.push('/dashboard/records');
      return;
    }
    loadClassOverview();
  }, [user]);

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadClassOverview();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);

  // 定时刷新数据（每分钟刷新一次）
  useEffect(() => {
    const interval = setInterval(() => {
      loadClassOverview();
    }, 60000); // 60秒 = 1分钟

    return () => clearInterval(interval);
  }, [user]);

  const loadClassOverview = async () => {
    if (!user?.classId) return;

    try {
      setLoading(true);
      const response = await apiGet(`/api/class-overview?classId=${user.classId}`);
      const data = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        console.error('Failed to load class overview:', data.error);
      }
    } catch (error) {
      console.error('Failed to load class overview:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">加载中...</p>
      </div>
    );
  }

  const getStatusColor = (count: number) => {
    return count > 0 ? 'text-red-600' : 'text-green-600';
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">班级概览</h1>
          <p className="text-muted-foreground">{stats.className}</p>
        </div>
        <Button onClick={loadClassOverview} variant="outline" size="sm">
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">学生总数</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.studentCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">今日异常</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(stats.todayAbnormal)}`}>
              {stats.todayAbnormal}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">今日事假</CardTitle>
            <Activity className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(stats.todayLeave)}`}>
              {stats.todayLeave}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">完成率</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completionRate}%</div>
          </CardContent>
        </Card>
      </div>

      {/* 今日检查提示 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            今日检查提醒
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {stats.todayAbnormal > 0 && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 dark:bg-red-950/20 p-3 rounded-lg">
                <AlertTriangle className="h-5 w-5" />
                <span>今日有 {stats.todayAbnormal} 名学生异常，请及时处理</span>
              </div>
            )}
            
            {stats.todayLeave > 0 && (
              <div className="flex items-center gap-2 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20 p-3 rounded-lg">
                <Activity className="h-5 w-5" />
                <span>今日有 {stats.todayLeave} 名学生事假</span>
              </div>
            )}
            
            {stats.todayAbnormal === 0 && stats.todayLeave === 0 && (
              <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-950/20 p-3 rounded-lg">
                <CheckCircle className="h-5 w-5" />
                <span>今日全班学生状态正常</span>
              </div>
            )}

            {stats.completionRate < 100 && (
              <div className="flex items-center gap-2 text-muted-foreground bg-muted p-3 rounded-lg">
                <AlertTriangle className="h-5 w-5" />
                <span>完成率为 {stats.completionRate}%，请完成剩余的检查记录</span>
              </div>
            )}

            {stats.completionRate === 100 && (
              <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-950/20 p-3 rounded-lg">
                <CheckCircle className="h-5 w-5" />
                <span>今日所有检查已完成</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 快捷操作 */}
      <Card>
        <CardHeader>
          <CardTitle>快捷操作</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Button
              onClick={() => router.push('/dashboard/records')}
              className="h-24 flex-col"
              variant="outline"
            >
              <Activity className="h-8 w-8 mb-2" />
              <span>填写晨午晚检</span>
            </Button>
            
            <Button
              onClick={() => router.push('/dashboard/query')}
              className="h-24 flex-col"
              variant="outline"
            >
              <Activity className="h-8 w-8 mb-2" />
              <span>查询历史记录</span>
            </Button>

            <Button
              onClick={() => router.push('/dashboard/students')}
              className="h-24 flex-col"
              variant="outline"
            >
              <Users className="h-8 w-8 mb-2" />
              <span>管理学生信息</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
