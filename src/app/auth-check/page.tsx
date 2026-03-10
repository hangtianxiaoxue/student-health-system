'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/app';
import { Loader2 } from 'lucide-react';

export default function AuthCheckPage() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const setUser = useAppStore((state) => state.setUser);
  const logout = useAppStore((state) => state.logout);

  useEffect(() => {
    const checkAuth = async () => {
      // 如果没有用户信息，直接跳转到登录页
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
          console.warn('Session检查失败，需要重新登录');
          logout();
          router.push('/login');
          return;
        }

        const data = await response.json();

        if (!data.success || data.needRelogin) {
          console.warn('Session已过期或无效，需要重新登录');
          logout();
          router.push('/login');
          return;
        }

        // Session有效，跳转到dashboard
        router.push('/dashboard');
      } catch (error) {
        console.error('Auth check error:', error);
        // 如果网络错误，但localStorage中有用户信息，允许继续
        // 这样可以在网络问题时不阻塞用户使用
        router.push('/dashboard');
      }
    };

    checkAuth();
  }, [user, router, setUser, logout]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center">
        <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-blue-600" />
        <p className="text-gray-600">正在验证登录状态...</p>
      </div>
    </div>
  );
}
