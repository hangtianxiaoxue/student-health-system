'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Users, 
  AlertTriangle, 
  CheckCircle, 
  Activity, 
  Building2, 
  UserCheck,
  Phone,
  PhoneCall,
  RefreshCw
} from 'lucide-react';
import { apiGet } from '@/lib/api';
import { useAppStore } from '@/store/app';

export default function OverviewPage() {
  const user = useAppStore((state) => state.user);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayAbnormal: 0,
    todayLeave: 0,
    completionRate: 0,
    totalClasses: 0,
    totalTeachers: 0,
  });
  
  const [teachers, setTeachers] = useState<Array<{
    id: string;
    name: string;
    classId: string;
    className: string;
    phone: string;
    studentCount: number;
    todayAbnormal: number;
    todayLeave: number;
    completionRate: number;
  }>>([]);

  useEffect(() => {
    // 只在用户已登录时加载数据
    if (user) {
      loadOverviewData();
      // 初始化定时任务管理器
      initializeScheduler();
    }
  }, [user]);

  // 初始化定时任务管理器
  const initializeScheduler = async () => {
    try {
      const response = await fetch('/api/scheduler/init', {
        method: 'POST',
        credentials: 'include',
      });
      // 不需要处理响应，静默初始化即可
    } catch (error) {
      console.error('Failed to initialize scheduler:', error);
    }
  };

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadOverviewData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // 定时刷新数据（每分钟刷新一次）
  useEffect(() => {
    const interval = setInterval(() => {
      loadOverviewData();
    }, 60000); // 60秒 = 1分钟

    return () => clearInterval(interval);
  }, []);

  const loadOverviewData = async () => {
    try {
      setLoading(true);
      const response = await apiGet('/api/overview');
      const data = await response.json();

      if (data.success) {
        setStats(data.data.stats);
        setTeachers(data.data.teachers);
      } else {
        const errorMsg = data.error || '未知错误（服务器未返回错误信息）';
        console.error('Failed to load overview data:', errorMsg, 'Full response:', data);
        alert(`加载概览数据失败: ${errorMsg}\n\n可能原因:\n1. 未登录或登录已过期\n2. 浏览器禁用了Cookie\n3. Session未正确设置\n\n建议: 刷新页面重新登录`);
      }
    } catch (error) {
      console.error('Failed to load overview data:', error);
      const errorMsg = error instanceof Error ? error.message : '未知错误';
      alert(`加载概览数据失败: 网络错误\n\n${errorMsg}\n\n建议: 检查网络连接后刷新页面`);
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

  return (
    <div className="space-y-6">
      {/* 页面标题和刷新按钮 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">系统概览</h1>
        <Button onClick={loadOverviewData} variant="outline" size="sm">
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="学生总数"
          value={stats.totalStudents}
          subtitle={`${stats.totalClasses} 个班级`}
          icon={<Users className="h-5 w-5" />}
          color="blue"
        />
        <StatsCard
          title="今日异常"
          value={stats.todayAbnormal}
          icon={<AlertTriangle className="h-5 w-5" />}
          color="red"
        />
        <StatsCard
          title="今日事假"
          value={stats.todayLeave}
          icon={<Activity className="h-5 w-5" />}
          color="yellow"
        />
        <StatsCard
          title="完成率"
          value={`${stats.completionRate}%`}
          icon={<CheckCircle className="h-5 w-5" />}
          color="green"
        />
      </div>

      {/* 班主任信息卡片 */}
      <div>
        <h2 className="text-lg font-semibold mb-4">班主任信息</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {teachers.map((teacher) => (
            <TeacherCard key={teacher.id} teacher={teacher} />
          ))}
        </div>
      </div>

      {/* 今日检查情况表格 */}
      <Card>
        <CardHeader>
          <CardTitle>今日检查情况</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2 font-medium">班级</th>
                  <th className="text-left p-2 font-medium">班主任</th>
                  <th className="text-left p-2 font-medium hidden md:table-cell">班主任电话</th>
                  <th className="text-center p-2 font-medium">学生人数</th>
                  <th className="text-center p-2 font-medium">今日异常</th>
                  <th className="text-center p-2 font-medium">今日事假</th>
                  <th className="text-center p-2 font-medium">完成率</th>
                  <th className="text-center p-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr key={teacher.id} className="border-b hover:bg-muted/50">
                    <td className="p-2">{teacher.className}</td>
                    <td className="p-2">{teacher.name}</td>
                    <td className="p-2 hidden md:table-cell">{teacher.phone}</td>
                    <td className="p-2 text-center">{teacher.studentCount}</td>
                    <td className="p-2 text-center">
                      <span className={teacher.todayAbnormal > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
                        {teacher.todayAbnormal}
                      </span>
                    </td>
                    <td className="p-2 text-center">
                      <span className={teacher.todayLeave > 0 ? 'text-yellow-600 font-medium' : 'text-green-600'}>
                        {teacher.todayLeave}
                      </span>
                    </td>
                    <td className="p-2 text-center">{teacher.completionRate}%</td>
                    <td className="p-2 text-center">
                      <Button variant="ghost" size="sm">
                        <PhoneCall className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 系统提醒 */}
      <Card>
        <CardHeader>
          <CardTitle>系统提醒</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {stats.todayAbnormal > 0 ? (
              <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <AlertTriangle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">异常记录提醒</p>
                  <p className="text-sm text-yellow-700">今日有 {stats.todayAbnormal} 条异常记录需要关注</p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 p-3 bg-green-50 border border-green-200 rounded-md">
                <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-green-800">今日检查完成</p>
                  <p className="text-sm text-green-700">今日暂无异常记录，一切正常</p>
                </div>
              </div>
            )}
            
            {stats.completionRate < 100 && (
              <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-md">
                <Activity className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-800">检查完成率提醒</p>
                  <p className="text-sm text-blue-700">
                    今日检查完成率为 {stats.completionRate}%，还有 {stats.totalStudents * 3 - Math.round(stats.totalStudents * 3 * stats.completionRate / 100)} 条检查记录待完成
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  subtitle?: string;
}

function StatsCard({ title, value, icon, color, subtitle }: StatsCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-600',
    red: 'bg-red-50 border-red-200 text-red-600',
    green: 'bg-green-50 border-green-200 text-green-600',
    purple: 'bg-purple-50 border-purple-200 text-purple-600',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-600',
  };

  return (
    <Card className={`${colorClasses[color as keyof typeof colorClasses]} border`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium opacity-80">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {subtitle && (
              <p className="text-xs opacity-70 mt-1">{subtitle}</p>
            )}
          </div>
          <div className="p-3 rounded-full bg-white/50">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

interface TeacherCardProps {
  teacher: {
    id: string;
    name: string;
    className: string;
    phone: string;
    studentCount: number;
    todayAbnormal: number;
    todayLeave: number;
    completionRate: number;
  };
}

function TeacherCard({ teacher }: TeacherCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <UserCheck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold">{teacher.name}</p>
              <p className="text-sm text-muted-foreground">{teacher.className}</p>
            </div>
          </div>
        </div>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">联系电话</span>
            <div className="flex items-center gap-1">
              <Phone className="h-4 w-4" />
              <span>{teacher.phone}</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">学生人数</span>
            <span className="font-medium">{teacher.studentCount}</span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">今日异常</span>
            <span className={`font-medium ${teacher.todayAbnormal > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {teacher.todayAbnormal}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">今日事假</span>
            <span className={`font-medium ${teacher.todayLeave > 0 ? 'text-yellow-600' : 'text-green-600'}`}>
              {teacher.todayLeave}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">完成率</span>
            <span className="font-medium">{teacher.completionRate}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
