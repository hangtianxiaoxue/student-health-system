'use client';

import { useEffect, useState } from 'react';

export default function TestPage() {
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [browserCookies, setBrowserCookies] = useState<string>('');

  useEffect(() => {
    // 自动加载浏览器 cookie
    setBrowserCookies(document.cookie);
  }, []);

  const testSession = async () => {
    try {
      // 刷新浏览器 cookie
      setBrowserCookies(document.cookie);
      
      console.log('Browser cookies:', document.cookie);
      
      // 调用调试 API
      const response = await fetch('/api/debug/session', {
        credentials: 'include',
      });
      
      const data = await response.json();
      console.log('Debug API response:', data);
      
      setSessionInfo(data);
      setError(null);
    } catch (err) {
      console.error('Test error:', err);
      setError((err as Error).message);
    }
  };

  const testTemplateDownload = async () => {
    try {
      const response = await fetch('/api/template/import', {
        credentials: 'include',
      });
      console.log('Template download response status:', response.status);
      console.log('Template download response headers:', Object.fromEntries(response.headers.entries()));
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '下载失败');
      }
      
      const blob = await response.blob();
      console.log('Blob size:', blob.size);
      alert('下载成功！blob size: ' + blob.size);
    } catch (err) {
      console.error('Template download error:', err);
      alert(`下载失败：${(err as Error).message}`);
    }
  };

  const login = async () => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          username: 'admin',
          password: 'admin123',
          role: 'doctor',
        }),
      });
      
      const data = await response.json();
      console.log('Login response:', data);
      
      if (!response.ok || !data.success) {
        throw new Error(data.error || '登录失败');
      }
      
      alert('登录成功！');
      setBrowserCookies(document.cookie);
      testSession();
    } catch (err) {
      console.error('Login error:', err);
      alert(`登录失败：${(err as Error).message}`);
    }
  };

  const clearCookies = () => {
    document.cookie.split(";").forEach(c => {
      document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/");
    });
    setBrowserCookies(document.cookie);
    setSessionInfo(null);
    alert('Cookies 已清除');
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Session 测试页面</h1>
      
      <div className="space-y-4">
        {/* 操作按钮 */}
        <div className="space-x-2 mb-4">
          <button
            onClick={login}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            登录
          </button>
          
          <button
            onClick={testSession}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            测试 Session
          </button>
          
          <button
            onClick={testTemplateDownload}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
          >
            测试模板下载
          </button>
          
          <button
            onClick={clearCookies}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
          >
            清除 Cookies
          </button>
        </div>
        
        {/* 浏览器 Cookie */}
        <div className="p-4 bg-gray-100 rounded">
          <h2 className="text-lg font-semibold mb-2">🍪 浏览器 Cookie</h2>
          {browserCookies ? (
            <pre className="text-sm whitespace-pre-wrap break-all bg-white p-2 rounded border">
              {browserCookies}
            </pre>
          ) : (
            <p className="text-red-600">无 cookie</p>
          )}
        </div>
        
        {/* 错误信息 */}
        {error && (
          <div className="p-4 bg-red-100 text-red-800 rounded border border-red-300">
            <h2 className="text-lg font-semibold mb-2">❌ 错误</h2>
            <pre>{error}</pre>
          </div>
        )}
        
        {/* Session 信息 */}
        {sessionInfo && (
          <div className="p-4 bg-green-100 rounded border border-green-300">
            <h2 className="text-lg font-semibold mb-2">✅ Session 信息</h2>
            <pre className="text-sm whitespace-pre-wrap bg-white p-2 rounded border overflow-auto max-h-96">
              {JSON.stringify(sessionInfo, null, 2)}
            </pre>
          </div>
        )}
        
        {/* 说明 */}
        <div className="p-4 bg-blue-50 rounded border border-blue-200">
          <h2 className="text-lg font-semibold mb-2">📝 使用说明</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>点击"登录"按钮进行登录</li>
            <li>查看"浏览器 Cookie"区域是否出现 session cookie</li>
            <li>点击"测试 Session"按钮查看服务器端的 cookie 信息</li>
            <li>点击"测试模板下载"按钮验证下载功能</li>
            <li>如果遇到问题，点击"清除 Cookies"重新开始</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
