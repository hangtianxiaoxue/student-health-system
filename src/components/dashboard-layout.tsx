'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAppStore } from '@/store/app';
import { logout } from '@/store/app';
import { 
  Activity, 
  BarChart3, 
  FileUp, 
  Settings, 
  Search, 
  Download, 
  Database, 
  Wifi,
  Bell,
  LogOut,
  Menu,
  X,
  Users,
  User,
  Building2,
} from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';

interface DashboardLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function DashboardLayout({ 
  children, 
  activeTab, 
  onTabChange 
}: DashboardLayoutProps) {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // 检查登录状态
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // 自动初始化定时任务（仅在校医登录时执行一次）
  useEffect(() => {
    if (user?.role === 'doctor') {
      // 静默初始化定时任务
      fetch('/api/scheduler/init?internal=true', {
        method: 'POST',
        credentials: 'include',
      }).catch(error => {
        console.error('Failed to initialize scheduler:', error);
      });
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // 根据用户角色显示不同的标签页
  const tabs = user?.role === 'doctor' ? [
    { value: 'overview', label: '系统概览', icon: BarChart3 },
    { value: 'import', label: '数据导入', icon: FileUp },
    { value: 'auto-fill', label: '自动填充', icon: Settings },
    { value: 'records', label: '晨午晚检', icon: Activity },
    { value: 'query', label: '数据查询', icon: Search },
    { value: 'data-manage', label: '数据管理', icon: Database },
    { value: 'admin-users', label: '用户管理', icon: Users },
    { value: 'admin-classes', label: '班级管理', icon: Building2 },
    { value: 'admin-teachers', label: '班主任管理', icon: User },
    { value: 'offline', label: '离线设置', icon: Wifi },
  ] : [
    { value: 'students', label: '学生管理', icon: Users },
    { value: 'records', label: '晨午晚检', icon: Activity },
    { value: 'profile', label: '个人信息', icon: User },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* 顶部导航栏 */}
      <header className="border-b bg-card shadow-sm">
        <div className="flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
            >
              {showMobileMenu ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
            
            <div className="flex items-center gap-2">
              <Activity className="h-6 w-6 text-primary" />
              <h1 className="text-xl font-bold hidden sm:block">
                天河街道航天小学学生疾病追踪系统
              </h1>
              <h1 className="text-sm font-bold sm:hidden">
                疾病追踪系统
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 通知中心 */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell className="h-5 w-5" />
            </Button>

            {/* 用户信息和退出 */}
            <div className="hidden md:flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user?.role === 'doctor' ? '校医' : '班主任'}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                退出
              </Button>
            </div>
          </div>
        </div>

        {/* 移动端标签页导航 */}
        {showMobileMenu && (
          <div className="md:hidden border-t bg-card p-4">
            <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
              <TabsList className="w-full flex flex-col h-auto bg-transparent">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="w-full justify-start mb-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                    >
                      <Icon className="h-4 w-4 mr-2" />
                      {tab.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </div>
        )}
      </header>

      <div className="flex">
        {/* 桌面端侧边栏 */}
        <aside className="hidden md:block w-64 border-r bg-card min-h-[calc(100vh-4rem)]">
          <nav className="p-4">
            <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
              <TabsList className="w-full h-auto flex flex-col bg-transparent p-0">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="w-full justify-start mb-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground h-12"
                    >
                      <Icon className="h-4 w-4 mr-2" />
                      {tab.label}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>
          </nav>
        </aside>

        {/* 主内容区 */}
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {children}
        </main>
      </div>

      {/* 通知中心弹出层 */}
      {showNotifications && (
        <div className="fixed top-16 right-4 w-80 bg-card border shadow-lg rounded-lg p-4 z-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">通知中心</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowNotifications(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">暂无新通知</p>
          </div>
        </div>
      )}

      <Toaster />
    </div>
  );
}
