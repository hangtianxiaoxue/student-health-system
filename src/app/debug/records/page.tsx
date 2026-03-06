'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { apiGet } from '@/lib/api';

export default function DebugRecordsPage() {
  const [date, setDate] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const loadRecords = async () => {
    if (!date) {
      toast({
        variant: 'destructive',
        title: '请输入日期',
        description: '请输入要查询的日期（格式：yyyy-MM-dd）',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await apiGet(`/api/health-records?date=${date}`);
      const result = await response.json();

      console.log('[调试页面] 记录查询结果:', result);

      if (result.success) {
        setRecords(result.data);
        toast({
          title: '查询成功',
          description: `找到 ${result.data.length} 条记录`,
        });
      } else {
        toast({
          variant: 'destructive',
          title: '查询失败',
          description: result.error,
        });
      }
    } catch (error) {
      console.error('[调试页面] 查询失败:', error);
      toast({
        variant: 'destructive',
        title: '查询失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  const getRecordDate = (recordDate: any) => {
    try {
      const date = new Date(recordDate);
      return date.toISOString();
    } catch {
      return String(recordDate);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>调试工具 - 健康记录查询</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="flex-1">
              <Label>日期（yyyy-MM-dd）</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="例如：2026-03-06"
              />
            </div>
            <div className="flex items-end">
              <Button onClick={loadRecords} disabled={loading}>
                {loading ? '查询中...' : '查询记录'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {records.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>查询结果（{records.length} 条）</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 max-h-[600px] overflow-y-auto">
              {records.map((record) => (
                <div key={record.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold">记录ID: {record.id}</span>
                    <span className="text-sm text-muted-foreground">
                      {record.checkType === 'morning' ? '晨检' : record.checkType === 'noon' ? '午检' : '晚检'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-medium">学生ID:</span> {record.studentId}
                    </div>
                    <div>
                      <span className="font-medium">日期:</span> {getRecordDate(record.date)}
                    </div>
                    <div>
                      <span className="font-medium">健康状态:</span> {record.healthStatus}
                    </div>
                    <div>
                      <span className="font-medium">自动填充:</span> {String(record.isAutoFill)}
                    </div>
                    {record.symptoms && (
                      <div className="col-span-2">
                        <span className="font-medium">症状:</span> {record.symptoms}
                      </div>
                    )}
                    {record.disposition && (
                      <div className="col-span-2">
                        <span className="font-medium">处置状况:</span> {record.disposition}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
