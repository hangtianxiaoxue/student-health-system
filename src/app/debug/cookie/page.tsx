'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function CookieDebugPage() {
  const [username, setUsername] = useState('test_doctor');
  const [password, setPassword] = useState('123456');
  const [logs, setLogs] = useState<Array<{ time: string; message: string }>>([]);

  const addLog = (message: string) => {
    const now = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time: now, message }]);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const checkCookieSupport = () => {
    addLog('=== 检查Cookie支持 ===');
    addLog(`Cookie启用: ${navigator.cookieEnabled}`);
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);

    // 尝试设置测试Cookie
    try {
      document.cookie = 'test_cookie=test_value; max-age=60';
      setTimeout(() => {
        const testValue = document.cookie.includes('test_cookie');
        addLog(`测试Cookie设置: ${testValue ? '✅ 成功' : '❌ 失败'}`);
      }, 100);
    } catch (e) {
      addLog(`❌ Cookie设置失败: ${(e as Error).message}`);
    }
  };

  const testLogin = async () => {
    addLog('=== 测试登录 ===');
    addLog(`用户名: ${username}`);
    addLog(`密码: ${password ? '***' : '(空)'}`);

    try {
      // 清除旧session
      addLog('清除旧的session cookie...');
      document.cookie = 'session=; max-age=0; path=/';
      addLog(`当前Cookie: ${document.cookie || '(空)'}`);

      // 发送登录请求
      addLog('发送登录请求...');
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password, role: 'doctor' }),
      });

      addLog(`响应状态: ${response.status}`);
      const data = await response.json();
      addLog(`响应数据: ${JSON.stringify(data, null, 2)}`);

      if (data.success) {
        addLog('✅ 登录成功');
        addLog(`用户信息: ${JSON.stringify(data.user)}`);
      } else {
        addLog(`❌ 登录失败: ${data.error}`);
      }

      // 检查Cookie是否设置
      setTimeout(() => {
        addLog(`登录后Cookie: ${document.cookie || '(空)'}`);
      }, 200);

    } catch (e) {
      addLog(`❌ 请求失败: ${(e as Error).message}`);
    }
  };

  const checkAuth = async () => {
    addLog('=== 检查登录状态 ===');
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);

    try {
      const response = await fetch('/api/auth/check', {
        credentials: 'include',
      });

      const data = await response.json();
      addLog(`检查结果: ${JSON.stringify(data, null, 2)}`);

      if (data.authenticated) {
        addLog('✅ 已登录');
        addLog(`用户: ${data.user?.username} (${data.user?.role})`);
      } else {
        addLog('❌ 未登录');
      }
    } catch (e) {
      addLog(`❌ 检查失败: ${(e as Error).message}`);
    }
  };

  const testOverview = async () => {
    addLog('=== 测试概览API ===');
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);

    try {
      const response = await fetch('/api/overview', {
        credentials: 'include',
      });

      const data = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`响应数据: ${JSON.stringify(data, null, 2)}`);

      if (data.success) {
        addLog('✅ 概览数据加载成功');
      } else {
        addLog(`❌ 概览数据加载失败: ${data.error}`);
      }
    } catch (e) {
      addLog(`❌ 请求失败: ${(e as Error).message}`);
    }
  };

  const testHeaders = async () => {
    addLog('=== 测试Headers和Cookie ===');
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);

    try {
      const response = await fetch('/api/debug/headers', {
        credentials: 'include',
      });

      const data = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`收到Cookies数量: ${data.cookies.all.length}`);
      addLog(`Session Cookie存在: ${data.cookies.sessionCookie.exists ? '✅' : '❌'}`);
      addLog(`Cookie Header: ${data.cookieHeader || '(空)'}`);
      addLog(`User-Agent: ${data.userAgent || '(空)'}`);

      // 检查测试Cookie是否设置成功
      setTimeout(() => {
        const testCookie = document.cookie.includes('test_cookie');
        addLog(`测试Cookie设置: ${testCookie ? '✅ 成功' : '❌ 失败'}`);
        addLog(`更新后Cookie: ${document.cookie || '(空)'}`);
      }, 200);
    } catch (e) {
      addLog(`❌ 请求失败: ${(e as Error).message}`);
    }
  };

  const testSetCookie = async () => {
    addLog('=== 测试设置Cookie ===');
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);

    try {
      const response = await fetch('/api/debug/set-cookie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: 'debug_user', role: 'doctor' }),
      });

      const data = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`响应数据: ${JSON.stringify(data, null, 2)}`);

      if (data.success) {
        addLog('✅ Cookie设置响应成功');
      }

      // 检查Cookie是否设置成功
      setTimeout(() => {
        const hasSession = document.cookie.includes('session=');
        addLog(`Session Cookie设置: ${hasSession ? '✅ 成功' : '❌ 失败'}`);
        addLog(`更新后Cookie: ${document.cookie || '(空)'}`);

        // 尝试读取Cookie值
        if (hasSession) {
          const cookies = document.cookie.split('; ');
          const sessionCookie = cookies.find(c => c.startsWith('session='));
          if (sessionCookie) {
            const value = sessionCookie.split('=')[1];
            addLog(`Cookie值长度: ${value.length}`);
          }
        }
      }, 200);
    } catch (e) {
      addLog(`❌ 请求失败: ${(e as Error).message}`);
    }
  };

  const clearSession = () => {
    addLog('=== 清除Session ===');
    document.cookie = 'session=; max-age=0; path=/';
    addLog('Session cookie已清除');
    addLog(`当前Cookie: ${document.cookie || '(空)'}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Cookie和登录诊断工具</h1>

        {/* 检查Cookie支持 */}
        <Card>
          <CardHeader>
            <CardTitle>1. 检查Cookie支持</CardTitle>
            <CardDescription>检查浏览器是否启用了Cookie</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={checkCookieSupport}>检查Cookie支持</Button>
          </CardContent>
        </Card>

        {/* 测试登录 */}
        <Card>
          <CardHeader>
            <CardTitle>2. 测试登录</CardTitle>
            <CardDescription>使用测试账号登录</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">用户名</Label>
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button onClick={testLogin}>测试登录</Button>
          </CardContent>
        </Card>

        {/* 检查登录状态 */}
        <Card>
          <CardHeader>
            <CardTitle>3. 检查登录状态</CardTitle>
            <CardDescription>验证当前登录状态</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={checkAuth}>检查登录状态</Button>
          </CardContent>
        </Card>

        {/* 测试概览API */}
        <Card>
          <CardHeader>
            <CardTitle>4. 测试概览API</CardTitle>
            <CardDescription>测试概览数据接口</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={testOverview}>测试概览API</Button>
          </CardContent>
        </Card>

        {/* 测试Headers */}
        <Card>
          <CardHeader>
            <CardTitle>5. 测试Headers</CardTitle>
            <CardDescription>检查请求头和Cookie传输</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={testHeaders}>测试Headers和Cookie</Button>
          </CardContent>
        </Card>

        {/* 测试设置Cookie */}
        <Card>
          <CardHeader>
            <CardTitle>6. 测试设置Cookie</CardTitle>
            <CardDescription>直接测试Cookie设置功能</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={testSetCookie}>测试设置Cookie</Button>
          </CardContent>
        </Card>

        {/* 清除Session */}
        <Card>
          <CardHeader>
            <CardTitle>7. 清除Session</CardTitle>
            <CardDescription>清除登录状态</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={clearSession} variant="destructive">清除Session</Button>
          </CardContent>
        </Card>

        {/* 日志输出 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>日志输出</CardTitle>
              <Button onClick={clearLogs} variant="outline" size="sm">清空日志</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="bg-black text-green-400 p-4 rounded-md font-mono text-sm h-96 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-gray-500">暂无日志，请执行测试操作</p>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="mb-1">
                    <span className="text-gray-500">[{log.time}]</span> {log.message}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* 说明 */}
        <Card>
          <CardHeader>
            <CardTitle>使用说明</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>1. 点击"检查Cookie支持" - 验证浏览器是否启用了Cookie</p>
            <p>2. 点击"测试设置Cookie" - 直接测试Cookie设置功能（最简单）</p>
            <p>3. 点击"测试登录" - 使用测试账号登录</p>
            <p>4. 点击"检查登录状态" - 验证Session是否正确保存</p>
            <p>5. 点击"测试概览API" - 测试概览数据接口</p>
            <p>6. 点击"测试Headers" - 检查Cookie是否正确发送到服务器</p>
            <p>7. 查看日志输出 - 了解详细的执行过程和结果</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
