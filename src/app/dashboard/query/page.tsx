'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Search, Download } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';
import * as XLSX from 'xlsx';

export default function QueryPage() {
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [selectedClass, setSelectedClass] = useState('all');
  const [healthStatus, setHealthStatus] = useState('all');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [quickDateRange, setQuickDateRange] = useState<string>('custom');

  useEffect(() => {
    loadClasses();
  }, []);

  // 快捷日期选择处理
  const handleQuickDateSelect = (range: string) => {
    setQuickDateRange(range);
    const today = new Date();
    
    switch (range) {
      case 'today':
        setStartDate(today);
        setEndDate(today);
        break;
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        setStartDate(yesterday);
        setEndDate(yesterday);
        break;
      case 'last7days':
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        setStartDate(sevenDaysAgo);
        setEndDate(today);
        break;
      case 'last30days':
        const thirtyDaysAgo = new Date(today);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        setStartDate(thirtyDaysAgo);
        setEndDate(today);
        break;
      case 'thisMonth':
        const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        setStartDate(firstDayOfMonth);
        setEndDate(today);
        break;
      case 'lastMonth':
        const firstDayOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDayOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        setStartDate(firstDayOfLastMonth);
        setEndDate(lastDayOfLastMonth);
        break;
      case 'custom':
        setStartDate(undefined);
        setEndDate(undefined);
        break;
    }
  };

  const loadClasses = async () => {
    try {
      const response = await apiGet('/api/classes');
      const data = await response.json();
      
      if (data.success) {
        setClasses([{ id: 'all', name: '全部班级' }, ...data.data]);
      }
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const response = await apiPost('/api/query', {
        startDate: startDate ? startDate.toISOString() : undefined,
        endDate: endDate ? endDate.toISOString() : undefined,
        classId: selectedClass,
        healthStatus,
      });
      
      const data = await response.json();
      
      if (data.success) {
        setResults(data.data);
      } else {
        console.error('Search failed:', data.error);
        alert('查询失败：' + (data.error || '请稍后重试'));
      }
    } catch (error) {
      console.error('Search failed:', error);
      alert('查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      if (results.length === 0) {
        alert('没有可导出的数据，请先查询');
        return;
      }

      // 准备导出数据（按学生+日期分组）
      const exportData = [
        [
          '日期',
          '班级',
          '学生姓名',
          '监护人',
          '联系电话',
          '晨检状态',
          '晨检症状',
          '晨检处置',
          '午检状态',
          '午检症状',
          '午检处置',
          '晚检状态',
          '晚检症状',
          '晚检处置',
          '班主任姓名',
          '班主任电话',
        ],
        ...groupedResults.map((group) => [
          group.date,
          group.className,
          group.studentName,
          group.guardianName,
          group.guardianPhone,
          group.morning?.healthStatus || '未检测',
          group.morning?.symptoms || '',
          group.morning?.disposition || '',
          group.noon?.healthStatus || '未检测',
          group.noon?.symptoms || '',
          group.noon?.disposition || '',
          group.evening?.healthStatus || '未检测',
          group.evening?.symptoms || '',
          group.evening?.disposition || '',
          group.headTeacherName,
          group.headTeacherPhone,
        ]),
      ];

      // 创建工作表
      const worksheet = XLSX.utils.aoa_to_sheet(exportData);

      // 设置列宽
      worksheet['!cols'] = [
        { wch: 12 }, // 日期
        { wch: 12 }, // 班级
        { wch: 10 }, // 学生姓名
        { wch: 12 }, // 监护人
        { wch: 18 }, // 联系电话
        { wch: 8 },  // 晨检状态
        { wch: 20 }, // 晨检症状
        { wch: 20 }, // 晨检处置
        { wch: 8 },  // 午检状态
        { wch: 20 }, // 午检症状
        { wch: 20 }, // 午检处置
        { wch: 8 },  // 晚检状态
        { wch: 20 }, // 晚检症状
        { wch: 20 }, // 晚检处置
        { wch: 10 }, // 班主任姓名
        { wch: 14 }, // 班主任电话
      ];

      // 创建工作簿
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '查询结果');

      // 生成文件名
      const dateStr = startDate ? format(startDate, 'yyyy-MM-dd') : '';
      const dateEndStr = endDate ? format(endDate, 'yyyy-MM-dd') : '';
      const fileName = `查询结果_${dateStr}_${dateEndStr}.xlsx`;

      // 下载文件
      XLSX.writeFile(workbook, fileName);

      console.log('Export successful');
      alert('导出成功！');
    } catch (error) {
      console.error('Export failed:', error);
      alert('导出失败，请稍后重试');
    }
  };

  // 对查询结果进行分组，按学生+日期分组
  const groupResultsByStudentAndDate = () => {
    const groups = new Map<string, any>();
    
    results.forEach((record) => {
      const key = `${record.studentId}_${record.date}`;
      if (!groups.has(key)) {
        groups.set(key, {
          studentId: record.studentId,
          studentName: record.studentName,
          className: record.className,
          guardianName: record.guardianName,
          guardianPhone: record.guardianPhone,
          headTeacherName: record.headTeacherName,
          headTeacherPhone: record.headTeacherPhone,
          date: record.date,
          morning: null,
          noon: null,
          evening: null,
        });
      }
      
      const group = groups.get(key);
      if (record.checkType === '晨检') {
        group.morning = record;
      } else if (record.checkType === '午检') {
        group.noon = record;
      } else if (record.checkType === '晚检') {
        group.evening = record;
      }
    });
    
    return Array.from(groups.values());
  };

  const groupedResults = groupResultsByStudentAndDate();

  const getHealthStatusBadge = (status: string) => {
    const statusConfig = {
      '正常': { className: 'bg-green-100 text-green-800' },
      '异常': { className: 'bg-red-100 text-red-800' },
      '事假': { className: 'bg-yellow-100 text-yellow-800' },
      '未检测': { className: 'bg-gray-100 text-gray-800' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig['未检测'];
    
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
          <div className="space-y-4">
            {/* 快捷日期选择 */}
            <div className="space-y-2">
              <Label>快捷选择</Label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'today', label: '今天' },
                  { value: 'yesterday', label: '昨天' },
                  { value: 'last7days', label: '最近7天' },
                  { value: 'last30days', label: '最近30天' },
                  { value: 'thisMonth', label: '本月' },
                  { value: 'lastMonth', label: '上月' },
                  { value: 'custom', label: '自定义' },
                ].map((item) => (
                  <Button
                    key={item.value}
                    type="button"
                    variant={quickDateRange === item.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleQuickDateSelect(item.value)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>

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
                      onSelect={(date) => {
                        setStartDate(date);
                        setQuickDateRange('custom');
                      }}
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
                      onSelect={(date) => {
                        setEndDate(date);
                        setQuickDateRange('custom');
                      }}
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
                    <SelectItem value="normal">正常</SelectItem>
                    <SelectItem value="abnormal">异常</SelectItem>
                    <SelectItem value="leave">事假</SelectItem>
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
        </div>
        </CardContent>
      </Card>

      {/* 查询结果 */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>查询结果 ({groupedResults.length} 条记录)</CardTitle>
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
                    <th className="text-center p-3 font-medium">晨检</th>
                    <th className="text-center p-3 font-medium">午检</th>
                    <th className="text-center p-3 font-medium">晚检</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedResults.map((group, index) => (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-3">{group.date}</td>
                      <td className="p-3">{group.className}</td>
                      <td className="p-3 font-medium">{group.studentName}</td>
                      <td className="p-3 hidden md:table-cell">{group.guardianName}</td>
                      <td className="p-3 hidden lg:table-cell">{group.guardianPhone}</td>
                      <td className="p-3 text-center">
                        {group.morning ? (
                          <div className="space-y-1">
                            {getHealthStatusBadge(group.morning.healthStatus)}
                            {group.morning.symptoms && (
                              <p className="text-xs text-red-600 truncate max-w-24" title={group.morning.symptoms}>
                                {group.morning.symptoms}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {group.noon ? (
                          <div className="space-y-1">
                            {getHealthStatusBadge(group.noon.healthStatus)}
                            {group.noon.symptoms && (
                              <p className="text-xs text-red-600 truncate max-w-24" title={group.noon.symptoms}>
                                {group.noon.symptoms}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {group.evening ? (
                          <div className="space-y-1">
                            {getHealthStatusBadge(group.evening.healthStatus)}
                            {group.evening.symptoms && (
                              <p className="text-xs text-red-600 truncate max-w-24" title={group.evening.symptoms}>
                                {group.evening.symptoms}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </td>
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
