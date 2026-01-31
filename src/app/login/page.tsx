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
  const [classId, setClassId] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [isLoadingClasses, setIsLoadingClasses] = useState(false);

  // 加载班级列表
  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    setIsLoadingClasses(true);
    try {
      const response = await fetch('/api/classes');
      const data = await response.json();
      if (data.success) {
        setClasses(data.data);
      }
    } catch (error) {
      console.error('Failed to load classes:', error);
    } finally {
      setIsLoadingClasses(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // 验证班主任登录时必须选择班级
    if (loginType === 'teacher' && !classId) {
      setError('请选择班级');
      setIsLoading(false);
      return;
    }

    try {
      console.log('Login request:', { username, role: loginType, classId });
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // 确保发送和接收 cookie
        body: JSON.stringify({
          username,
          password,
          role: loginType,
          classId: loginType === 'teacher' ? classId : undefined,
        }),
      });

      const data = await response.json();

      console.log('Login response:', { status: response.status, success: data.success, user: data.user });

      if (!response.ok || !data.success) {
        setError(data.error || '登录失败');
        return;
      }

      console.log('Login success, user:', data.user);
      setUser(data.user);
      
      // 等待一小段时间，确保 cookie 被正确设置
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // 检查登录状态
      const checkResponse = await fetch('/api/auth/check', {
        credentials: 'include',
      });
      const checkData = await checkResponse.json();
      console.log('Auth check:', checkData);
      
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
              setClassId('');
              setError('');
            }}
          >
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="doctor">校医登录</TabsTrigger>
              <TabsTrigger value="teacher">班主任登录</TabsTrigger>
            </TabsList>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginType === 'doctor' && (
                <div className="space-y-2">
                  <Label htmlFor="doctor-username">用户名</Label>
                  <Input
                    id="doctor-username"
                    type="text"
                    placeholder="请输入用户名"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                </div>
              )}

              {loginType === 'teacher' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="teacher-username">班主任姓名</Label>
                    <Input
                      id="teacher-username"
                      type="text"
                      placeholder="请输入班主任姓名"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={isLoading}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="class">班级</Label>
                    <Select value={classId} onValueChange={setClassId} required>
                      <SelectTrigger id="class">
                        <SelectValue placeholder="请选择班级" />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((cls) => (
                          <SelectItem key={cls.id} value={cls.id}>
                            {cls.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={
                    loginType === 'doctor'
                      ? '请输入密码'
                      : '请输入手机号后六位'
                  }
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
                  <p className="text-xs text-muted-foreground text-center">
                    班主任：用户名为班主任姓名 / 密码为手机号后六位
                  </p>
                )}
              </div>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
