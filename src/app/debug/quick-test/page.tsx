'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { apiGet, apiPost } from '@/lib/api';

export default function QuickTestPage() {
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
    console.log(`[测试] ${message}`);
  };

  const clearLogs = () => {
    setLogs([]);
  };

  const test1 = async () => {
    addLog('测试1: 获取学生列表');
    try {
      const response = await apiGet('/api/students?limit=10');
      const result = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`响应数据: ${JSON.stringify(result).substring(0, 200)}...`);
      if (result.success) {
        addLog(`✓ 成功获取 ${result.data.length} 个学生`);
      } else {
        addLog(`✗ 失败: ${result.error}`);
      }
    } catch (error) {
      addLog(`✗ 异常: ${(error as Error).message}`);
    }
  };

  const test2 = async () => {
    addLog('测试2: 获取班级列表');
    try {
      const response = await apiGet('/api/classes');
      const result = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`响应数据: ${JSON.stringify(result).substring(0, 200)}...`);
      if (result.success) {
        addLog(`✓ 成功获取 ${result.data.length} 个班级`);
      } else {
        addLog(`✗ 失败: ${result.error}`);
      }
    } catch (error) {
      addLog(`✗ 异常: ${(error as Error).message}`);
    }
  };

  const test3 = async () => {
    addLog('测试3: 获取2026-03-06的健康记录');
    try {
      const response = await apiGet('/api/health-records?date=2026-03-06');
      const result = await response.json();
      addLog(`响应状态: ${response.status}`);
      addLog(`响应数据: ${JSON.stringify(result).substring(0, 200)}...`);
      if (result.success) {
        addLog(`✓ 成功获取 ${result.data.length} 条记录`);
      } else {
        addLog(`✗ 失败: ${result.error}`);
      }
    } catch (error) {
      addLog(`✗ 异常: ${(error as Error).message}`);
    }
  };

  const test4 = async () => {
    addLog('测试4: 批量填充晨检（小规模测试）');
    setLoading(true);
    try {
      const response = await apiPost('/api/health-records/bulk-fill', {
        classId: 'all',
        date: '2026-03-06',
        checkType: 'morning',
      });
      addLog(`响应状态: ${response.status}`);
      const result = await response.json();
      addLog(`响应数据: ${JSON.stringify(result).substring(0, 300)}...`);
      if (result.success) {
        addLog(`✓ 批量填充成功: ${result.message}`);
        toast({
          title: '批量填充成功',
          description: result.message,
        });
      } else {
        addLog(`✗ 失败: ${result.error}`);
        toast({
          variant: 'destructive',
          title: '批量填充失败',
          description: result.error,
        });
      }
    } catch (error) {
      addLog(`✗ 异常: ${(error as Error).message}`);
      toast({
        variant: 'destructive',
        title: '测试失败',
        description: (error as Error).message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>快速测试工具</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <Button onClick={test1} disabled={loading}>
              测试1: 获取学生列表
            </Button>
            <Button onClick={test2} disabled={loading}>
              测试2: 获取班级列表
            </Button>
            <Button onClick={test3} disabled={loading}>
              测试3: 获取健康记录
            </Button>
            <Button onClick={test4} disabled={loading} variant="outline">
              测试4: 批量填充晨检
            </Button>
          </div>
          <Button onClick={clearLogs} variant="ghost" size="sm">
            清除日志
          </Button>
        </CardContent>
      </Card>

      {logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>测试日志</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-900 text-green-400 p-4 rounded-lg font-mono text-sm overflow-y-auto max-h-[600px]">
              {logs.map((log, index) => (
                <div key={index} className="mb-1">
                  {log}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
