'use client';

import { useEffect, useState } from 'react';
import { apiGet } from '@/lib/api';

export default function TestPage() {
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const testSession = async () => {
    try {
      // 测试 1: 检查浏览器中的 cookie
      const browserCookies = document.cookie;
      console.log('Browser cookies:', browserCookies);
      
      // 测试 2: 调用调试 API
      const response = await apiGet('/api/debug/session');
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
      const response = await apiGet('/api/template/import');
      console.log('Template download response:', response);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '下载失败');
      }
      alert('下载成功！');
    } catch (err) {
      console.error('Template download error:', err);
      alert(`下载失败：${(err as Error).message}`);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Session 测试页面</h1>
      
      <div className="space-y-4">
        <div className="p-4 bg-gray-100 rounded">
          <h2 className="text-lg font-semibold mb-2">浏览器 Cookie</h2>
          <pre className="text-sm whitespace-pre-wrap">
            {document.cookie || '无 cookie'}
          </pre>
        </div>
        
        <div className="space-x-2">
          <button
            onClick={testSession}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            测试 Session
          </button>
          
          <button
            onClick={testTemplateDownload}
            className="px-4 py-2 bg-green-500 text-white rounded"
          >
            测试模板下载
          </button>
        </div>
        
        {error && (
          <div className="p-4 bg-red-100 text-red-800 rounded">
            <h2 className="text-lg font-semibold mb-2">错误</h2>
            <pre>{error}</pre>
          </div>
        )}
        
        {sessionInfo && (
          <div className="p-4 bg-green-100 rounded">
            <h2 className="text-lg font-semibold mb-2">Session 信息</h2>
            <pre className="text-sm whitespace-pre-wrap">
              {JSON.stringify(sessionInfo, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
