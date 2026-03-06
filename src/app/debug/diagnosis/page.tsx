'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { apiGet, apiPost } from '@/lib/api';

export default function RecordsDiagnosisPage() {
  const [date, setDate] = useState('');
  const [checkType, setCheckType] = useState<'morning' | 'noon' | 'evening'>('morning');
  const [loading, setLoading] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);
  const { toast } = useToast();

  const runDiagnosis = async () => {
    if (!date) {
      toast({
        variant: 'destructive',
        title: '请输入日期',
        description: '请输入要诊断的日期（格式：yyyy-MM-dd）',
      });
      return;
    }

    setLoading(true);
    try {
      // 1. 检查数据库中的记录
      const recordsCheck = await apiGet(`/api/debug/check-records?date=${date}`);
      const recordsData = await recordsCheck.json();

      // 2. 检查学生数据
      const studentsCheck = await apiGet('/api/students?limit=10000');
      const studentsData = await studentsCheck.json();

      setDiagnosisResult({
        date,
        records: recordsData,
        students: studentsData,
      });

      // 显示诊断结果
      if (recordsData.success && recordsData.data.matchedRecords === 0) {
        toast({
          title: '诊断完成',
          description: `数据库中${date}没有检测记录，可以执行批量填充`,
          variant: 'default',
        });
      } else if (recordsData.success && recordsData.data.matchedRecords > 0) {
        toast({
          title: '诊断完成',
          description: `数据库中${date}有${recordsData.data.matchedRecords}条记录，应该可以正常显示`,
          variant: 'default',
        });
      } else {
        toast({
          variant: 'destructive',
          title: '诊断失败',
          description: recordsData.error || '未知错误',
        });
      }
    } catch (error) {
      console.error('[诊断] 诊断失败:', error);
      toast({
        variant: 'destructive',
        title: '诊断失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  const executeBulkFill = async () => {
    if (!date) {
      toast({
        variant: 'destructive',
        title: '请先运行诊断',
        description: '请先运行诊断，确认没有记录后再批量填充',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await apiPost('/api/health-records/bulk-fill', {
        classId: 'all',
        date: date,
        checkType: checkType,
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: '批量填充成功',
          description: `${result.message}`,
        });
        // 重新运行诊断
        setTimeout(() => runDiagnosis(), 1000);
      } else {
        toast({
          variant: 'destructive',
          title: '批量填充失败',
          description: result.error,
        });
      }
    } catch (error) {
      console.error('[批量填充] 失败:', error);
      toast({
        variant: 'destructive',
        title: '批量填充失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>检测记录诊断工具</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <Label>诊断日期（yyyy-MM-dd）</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <Label>批量填充类型</Label>
              <select
                value={checkType}
                onChange={(e) => setCheckType(e.target.value as any)}
                className="w-full h-10 px-3 py-2 border rounded-md"
              >
                <option value="morning">晨检</option>
                <option value="noon">午检</option>
                <option value="evening">晚检</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={runDiagnosis} disabled={loading}>
              {loading ? '诊断中...' : '运行诊断'}
            </Button>
            <Button
              onClick={executeBulkFill}
              disabled={loading}
              variant="outline"
            >
              批量填充{checkType === 'morning' ? '晨检' : checkType === 'noon' ? '午检' : '晚检'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {diagnosisResult && (
        <Card>
          <CardHeader>
            <CardTitle>诊断结果</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 记录检查结果 */}
            <div>
              <h3 className="font-semibold mb-2">记录检查</h3>
              {diagnosisResult.records.success ? (
                <div className="space-y-2 text-sm">
                  <div>查询日期: {diagnosisResult.records.data.queryDate}</div>
                  <div>数据库总记录数: {diagnosisResult.records.data.totalRecords}</div>
                  <div className={`font-semibold ${diagnosisResult.records.data.matchedRecords === 0 ? 'text-red-600' : 'text-green-600'}`}>
                    匹配记录数: {diagnosisResult.records.data.matchedRecords}
                  </div>
                  {diagnosisResult.records.data.matchedRecords === 0 && (
                    <div className="text-yellow-600">
                      ⚠️ 数据库中没有该日期的记录，请执行批量填充
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-red-600">记录检查失败: {diagnosisResult.records.error}</div>
              )}
            </div>

            {/* 学生检查结果 */}
            <div>
              <h3 className="font-semibold mb-2">学生检查</h3>
              {diagnosisResult.students.success ? (
                <div className="text-sm">
                  学生总数: {diagnosisResult.students.data.length}
                </div>
              ) : (
                <div className="text-red-600">学生检查失败: {diagnosisResult.students.error}</div>
              )}
            </div>

            {/* 匹配的记录详情 */}
            {diagnosisResult.records.success && diagnosisResult.records.data.matchedRecords > 0 && (
              <div>
                <h3 className="font-semibold mb-2">匹配的记录详情</h3>
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {diagnosisResult.records.data.records.map((record: any) => (
                    <div key={record.id} className="border rounded-lg p-3 text-sm">
                      <div className="grid grid-cols-2 gap-2">
                        <div><span className="font-medium">记录ID:</span> {record.id}</div>
                        <div><span className="font-medium">学生:</span> {record.student?.name || record.studentId}</div>
                        <div><span className="font-medium">检测类型:</span> {record.checkType}</div>
                        <div><span className="font-medium">健康状态:</span> {record.healthStatus}</div>
                        <div className="col-span-2">
                          <span className="font-medium">日期:</span> {record.date.formatted} (ISO: {record.date.iso})
                        </div>
                        <div className="col-span-2">
                          <span className="font-medium">自动填充:</span> {String(record.isAutoFill)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
