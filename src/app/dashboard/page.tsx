'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard-layout';
import OverviewPage from './overview/page';
import HealthRecordsPage from './records/page';
import QueryPage from './query/page';
import ImportPage from './import/page';
import AutoFillPage from './auto-fill/page';

import DataManagePage from './data-manage/page';
import OfflinePage from './offline/page';
import AdminTeachersPage from './admin/teachers/page';
import AdminUsersPage from './admin/users/page';
import AdminClassesPage from './admin/classes/page';
import StudentManagePage from './students/page';
import ProfilePage from './profile/page';
import { useAppStore, logout } from '@/store/app';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const user = useAppStore((state) => state.user);
  const router = useRouter();

  // 根据用户角色设置默认标签页
  useEffect(() => {
    if (user) {
      setActiveTab(user.role === 'doctor' ? 'overview' : 'records');
    }
  }, [user]);

  useEffect(() => {
    const checkSession = async () => {
      if (!user) {
        router.push('/login');
        return;
      }

      try {
        // 检查session是否仍然有效
        const response = await fetch('/api/session/check', {
          credentials: 'include',
        });

        if (!response.ok) {
          console.warn('Session已过期，需要重新登录');
          logout();
          router.push('/login');
          return;
        }

        const data = await response.json();

        if (!data.success || data.needRelogin) {
          console.warn('Session已过期或无效，需要重新登录');
          logout();
          router.push('/login');
        }
      } catch (error) {
        console.warn('Session检查失败，继续使用当前用户:', error);
        // 网络错误时，不强制登出，允许用户继续使用
      }
    };

    checkSession();
  }, [user, router, logout]);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage />;
      case 'students':
        return <StudentManagePage />;
      case 'records':
        return <HealthRecordsPage />;
      case 'query':
        return <QueryPage />;
      case 'import':
        return <ImportPage />;
      case 'auto-fill':
        return <AutoFillPage />;
      case 'data-manage':
        return <DataManagePage />;
      case 'admin-users':
        return <AdminUsersPage />;
      case 'admin-classes':
        return <AdminClassesPage />;
      case 'admin-teachers':
        return <AdminTeachersPage />;
      case 'offline':
        return <OfflinePage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <OverviewPage />;
    }
  };

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {renderContent()}
    </DashboardLayout>
  );
}
