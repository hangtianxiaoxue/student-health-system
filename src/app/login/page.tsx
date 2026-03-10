'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppStore } from '@/store/app';
import { Loader2, Activity } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const setUser = useAppStore((state) => state.setUser);
  const setLoading = useAppStore((state) => state.setLoading);
  
  const [loginType, setLoginType] = useState<'doctor' | 'teacher'>('doctor');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      console.log('Login request:', { username, role: loginType });
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // 确保发送和接收 cookie
        body: JSON.stringify({
          username,
          password,
          role: loginType,
        }),
      });

      if (!response.ok) {
        let errorMsg = `登录失败 (${response.status})`;
        try {
          const data = await response.json();
          if (data.error) errorMsg = data.error;
        } catch (e) {
          console.warn('Failed to parse error response:', e);
        }
        setError(errorMsg);
        return;
      }

      const data = await response.json();
      console.log('Login response:', { status: response.status, success: data.success, user: data.user });

      if (!data.success) {
        setError(data.error || '登录失败');
        return;
      }

      console.log('Login success, user:', data.user);
      setUser(data.user);
      
      // 等待一小段时间，确保 cookie 被正确设置
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // 检查登录状态
      try {
        const checkResponse = await fetch('/api/auth/check', {
          credentials: 'include',
        });
        const checkData = await checkResponse.json();
        console.log('Auth check:', checkData);
      } catch (checkError) {
        console.warn('Auth check failed:', checkError);
        // 不阻塞登录流程
      }
      
      router.push('/dashboard');
    } catch (err) {
      console.error('Login error:', err);
      setError('网络错误，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-full flex items-center justify-center">
              <Activity className="w-8 h-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">天河街道航天小学</CardTitle>
          <CardDescription className="text-lg">学生疾病追踪系统</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            defaultValue="doctor"
            className="w-full"
            onValueChange={(value) => {
              setLoginType(value as 'doctor' | 'teacher');
              setError('');
            }}
          >
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="doctor">校医登录</TabsTrigger>
              <TabsTrigger value="teacher">班主任登录</TabsTrigger>
            </TabsList>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">
                  {loginType === 'doctor' ? '用户名' : '班主任姓名'}
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder={loginType === 'doctor' ? '请输入用户名' : '请输入班主任姓名'}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="请输入密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    登录中...
                  </>
                ) : (
                  '登录'
                )}
              </Button>

              {loginType === 'teacher' && error?.includes('班主任姓名不存在') && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full text-xs"
                  onClick={async () => {
                    try {
                      const response = await fetch('/api/admin/create-test-teacher', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: username }),
                      });
                      const data = await response.json();
                      if (data.success) {
                        setError('');
                        alert(`测试班主任账号创建成功！\n姓名：${data.user.name}\n密码：123456`);
                      } else {
                        alert(`创建失败：${data.error}`);
                      }
                    } catch (err) {
                      alert('创建失败：网络错误');
                    }
                  }}
                >
                  创建测试班主任账号
                </Button>
              )}
            </form>

            <div className="mt-6 pt-4 border-t">
              <p className="text-xs text-muted-foreground text-center mb-2 font-medium">
                默认账号说明
              </p>
              <div className="space-y-1">
                {loginType === 'doctor' ? (
                  <p className="text-xs text-muted-foreground text-center">
                    校医：用户名 admin / 密码 admin123
                  </p>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground text-center mb-2">
                      班主任：用户名为班主任姓名 / 统一密码 123456
                    </p>
                    <p className="text-xs text-orange-600 text-center font-medium">
                      提示：如果显示"班主任姓名不存在"，请先使用校医账号登录，
                      在"班主任管理"中创建班主任账号
                    </p>
                  </>
                )}
              </div>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
