'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Search, Download } from 'lucide-react';

export default function QueryPage() {
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [selectedClass, setSelectedClass] = useState('');
  const [healthStatus, setHealthStatus] = useState('all');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const classes = [
    { id: 'all', name: '全部班级' },
    { id: 'class_1_1', name: '一年级1班' },
    { id: 'class_1_2', name: '一年级2班' },
    { id: 'class_2_1', name: '二年级1班' },
    { id: 'class_2_2', name: '二年级2班' },
  ];

  const handleSearch = async () => {
    setLoading(true);
    try {
      // 这里应该调用实际的 API
      // 暂时使用模拟数据
      const mockResults = [
        {
          date: '2024-01-15',
          className: '一年级1班',
          studentName: '张小明',
          guardianName: '张父',
          guardianPhone: '138****1234',
          address: '天河路123号',
          headTeacherName: '张老师',
          headTeacherPhone: '138****5678',
          checkType: '晨检',
          healthStatus: '正常',
          symptoms: '',
          disposition: '',
        },
        {
          date: '2024-01-15',
          className: '一年级1班',
          studentName: '李小红',
          guardianName: '李母',
          guardianPhone: '139****2345',
          address: '天河路124号',
          headTeacherName: '张老师',
          headTeacherPhone: '138****5678',
          checkType: '晨检',
          healthStatus: '异常',
          symptoms: '发烧',
          disposition: '通知家长',
        },
      ];
      
      setResults(mockResults);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      console.log('Exporting query results...');
      alert('导出成功！');
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const getHealthStatusBadge = (status: string) => {
    const statusConfig = {
      正常: { className: 'bg-green-100 text-green-800' },
      异常: { className: 'bg-red-100 text-red-800' },
      事假: { className: 'bg-yellow-100 text-yellow-800' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['正常'];
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>数据查询</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 开始日期 */}
            <div className="space-y-2">
              <Label>开始日期</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {startDate ? format(startDate, 'yyyy-MM-dd') : '选择开始日期'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={setStartDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* 结束日期 */}
            <div className="space-y-2">
              <Label>结束日期</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {endDate ? format(endDate, 'yyyy-MM-dd') : '选择结束日期'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={setEndDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* 班级选择 */}
            <div className="space-y-2">
              <Label>选择班级</Label>
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger>
                  <SelectValue />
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

            {/* 健康状况 */}
            <div className="space-y-2">
              <Label>健康状况</Label>
              <Select value={healthStatus} onValueChange={setHealthStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">全部</SelectItem>
                  <SelectItem value="正常">正常</SelectItem>
                  <SelectItem value="abnormal">异常</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Button onClick={handleSearch}>
              <Search className="h-4 w-4 mr-2" />
              查询
            </Button>
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              导出结果
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 查询结果 */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>查询结果 ({results.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">日期</th>
                    <th className="text-left p-3 font-medium">班级</th>
                    <th className="text-left p-3 font-medium">姓名</th>
                    <th className="text-left p-3 font-medium hidden md:table-cell">监护人</th>
                    <th className="text-left p-3 font-medium hidden lg:table-cell">联系电话</th>
                    <th className="text-center p-3 font-medium">检查类型</th>
                    <th className="text-center p-3 font-medium">健康状况</th>
                    <th className="text-left p-3 font-medium hidden xl:table-cell">症状</th>
                    <th className="text-left p-3 font-medium hidden xl:table-cell">处理情况</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((result, index) => (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-3">{result.date}</td>
                      <td className="p-3">{result.className}</td>
                      <td className="p-3 font-medium">{result.studentName}</td>
                      <td className="p-3 hidden md:table-cell">{result.guardianName}</td>
                      <td className="p-3 hidden lg:table-cell">{result.guardianPhone}</td>
                      <td className="p-3 text-center">{result.checkType}</td>
                      <td className="p-3 text-center">
                        {getHealthStatusBadge(result.healthStatus)}
                      </td>
                      <td className="p-3 hidden xl:table-cell">{result.symptoms || '-'}</td>
                      <td className="p-3 hidden xl:table-cell">{result.disposition || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
