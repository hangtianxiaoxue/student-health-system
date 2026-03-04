'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard-layout';
import OverviewPage from './overview/page';
import ClassOverviewPage from './class-overview/page';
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
import { useAppStore } from '@/store/app';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('class-overview');
  const user = useAppStore((state) => state.user);
  const router = useRouter();

  // 根据用户角色设置默认标签页
  useEffect(() => {
    if (user) {
      setActiveTab(user.role === 'doctor' ? 'overview' : 'class-overview');
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      router.push('/login');
    }
  }, [user, router]);

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage />;
      case 'class-overview':
        return <ClassOverviewPage />;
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
