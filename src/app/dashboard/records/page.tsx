'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';
import { CalendarIcon, Search, Download, Edit, Save } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAppStore } from '@/store/app';
import { apiGet, apiPut } from '@/lib/api';

export default function HealthRecordsPage() {
  const user = useAppStore((state) => state.user);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedClass, setSelectedClass] = useState(user?.role === 'teacher' ? user?.classId || '' : 'all');
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<Record<string, any[]>>({
    morning: [],
    noon: [],
    evening: [],
  });
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'morning' | 'noon' | 'evening'>('morning');
  const { toast } = useToast();

  const [classes, setClasses] = useState<any[]>([]);

  const checkTypes = [
    { value: 'morning', label: '晨检' },
    { value: 'noon', label: '午检' },
    { value: 'evening', label: '晚检' },
  ];

  useEffect(() => {
    loadClasses();
    loadRecords();
  }, [selectedDate, selectedClass, searchName]);

  const loadClasses = async () => {
    try {
      const response = await apiGet('/api/classes');
      const result = await response.json();
      if (result.success) {
        setClasses(result.data);
      }
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const loadRecords = async () => {
    setLoading(true);
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const params = new URLSearchParams({
        date: dateStr,
        ...(selectedClass !== 'all' && { classId: selectedClass }),
        ...(searchName && { studentName: searchName }),
      });

      const response = await apiGet(`/api/health-records?${params}`);
      const result = await response.json();

      if (result.success) {
        const allRecords = result.data;

        // 按检查类型分组并排序（异常记录在前）
        const groupedRecords: {
          morning: any[];
          noon: any[];
          evening: [];
        } = {
          morning: [],
          noon: [],
          evening: [],
        };

        // 过滤并分组数据，将异常记录排在前面
        allRecords.forEach((record: any) => {
          const checkType = record.checkType as 'morning' | 'noon' | 'evening';
          const recordWithPriority = {
            ...record,
            isAbnormal: record.healthStatus !== 'normal', // 标记是否异常
            priority: record.healthStatus !== 'normal' ? 0 : 1, // 异常的优先级为0，正常的优先级为1
          };
          
          if (checkType === 'morning') {
            groupedRecords.morning.push(recordWithPriority);
          } else if (checkType === 'noon') {
            groupedRecords.noon.push(recordWithPriority);
          } else if (checkType === 'evening') {
            groupedRecords.evening.push(recordWithPriority);
          }
        });

        // 按优先级排序（异常记录在前）
        groupedRecords.morning.sort((a, b) => a.priority - b.priority);
        groupedRecords.noon.sort((a, b) => a.priority - b.priority);
        groupedRecords.evening.sort((a, b) => a.priority - b.priority);

        setRecords(groupedRecords);
      }
    } catch (error) {
      console.error('Failed to load records:', error);
      toast({
        variant: 'destructive',
        title: '加载失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const exportData: any[] = [];

      // 导出所有时段的记录
      Object.keys(records).forEach((type) => {
        records[type as keyof typeof records].forEach((record: any) => {
          exportData.push({
            日期: record.checkDate,
            时段: type === 'morning' ? '晨检' : type === 'noon' ? '午检' : '晚检',
            班级: record.classId,
            学生姓名: record.studentName,
            健康状态: record.healthStatus === 'normal' ? '正常' : record.healthStatus,
            备注: record.notes || '',
            记录人: record.recordedBy,
          });
        });
      });

      const XLSX = (await import('xlsx')).default;
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '晨午晚检记录');
      XLSX.writeFile(workbook, `晨午晚检记录_${dateStr}.xlsx`);

      toast({
        title: '导出成功',
        description: `已导出 ${exportData.length} 条记录`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: '请稍后重试',
      });
    }
  };

  const openEditDialog = (record: any) => {
    setEditingRecord(record);
    setShowEditDialog(true);
  };

  const saveRecord = async () => {
    try {
      const updateData: any = {
        healthStatus: editingRecord.healthStatus,
      };

      // 根据健康状态设置症状或备注
      if (editingRecord.healthStatus === 'abnormal') {
        updateData.symptoms = editingRecord.notes;
        updateData.disposition = '请就医';
      } else if (editingRecord.healthStatus === 'leave') {
        updateData.disposition = '事假';
      }

      const response = await apiPut(
        `/api/health-records/${editingRecord.id}`,
        updateData
      );

      const result = await response.json();

      if (result.success) {
        toast({
          title: '保存成功',
        });
        setShowEditDialog(false);
        setEditingRecord(null);
        await loadRecords();
      } else {
        toast({
          variant: 'destructive',
          title: '保存失败',
          description: result.error || '请稍后重试',
        });
      }
    } catch (error) {
      console.error('Save failed:', error);
      toast({
        variant: 'destructive',
        title: '保存失败',
        description: '请稍后重试',
      });
    }
  };

  const getHealthStatusBadge = (status: string) => {
    const statusConfig = {
      normal: { label: '正常', className: 'bg-green-100 text-green-800 border-green-200' },
      abnormal: { label: '异常', className: 'bg-red-100 text-red-800 border-red-200' },
      leave: { label: '事假', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.normal;
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const getTabCount = (type: 'morning' | 'noon' | 'evening') => {
    return records[type]?.length || 0;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>晨午晚检记录</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 日期选择 */}
            <div className="space-y-2">
              <Label>选择日期</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, 'yyyy-MM-dd')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => date && setSelectedDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* 班级选择 - 仅校医可见 */}
            {user?.role === 'doctor' && (
              <div className="space-y-2">
                <Label>选择班级</Label>
                <Select value={selectedClass} onValueChange={setSelectedClass}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全部班级</SelectItem>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 学生姓名搜索 */}
            <div className={`space-y-2 ${user?.role === 'doctor' ? 'md:col-span-1 lg:col-span-1' : 'md:col-span-2 lg:col-span-2'}`}>
              <Label>学生姓名</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="搜索学生姓名"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                />
                <Button onClick={loadRecords} variant="outline">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* 导出按钮 */}
            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <Button onClick={handleExport} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                导出记录
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 记录列表 */}
      <Card>
        <CardContent className="p-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {checkTypes.map((type) => (
                <TabsTrigger key={type.value} value={type.value}>
                  {type.label} ({getTabCount(type.value as any)})
                </TabsTrigger>
              ))}
            </TabsList>

            {checkTypes.map((type) => (
              <TabsContent key={type.value} value={type.value}>
                {loading ? (
                  <div className="flex justify-center py-8">
                    <p className="text-muted-foreground">加载中...</p>
                  </div>
                ) : records[type.value as keyof typeof records]?.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">
                      暂无{type.label}记录
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-3 font-medium">班级</th>
                          <th className="text-left p-3 font-medium">姓名</th>
                          <th className="text-left p-3 font-medium hidden md:table-cell">性别</th>
                          <th className="text-center p-3 font-medium">健康状况</th>
                          <th className="text-left p-3 font-medium hidden lg:table-cell">备注</th>
                          <th className="text-left p-3 font-medium hidden xl:table-cell">记录人</th>
                          <th className="text-center p-3 font-medium">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {records[type.value as keyof typeof records]?.map((record) => (
                          <tr 
                            key={record.id} 
                            className={`border-b hover:bg-muted/50 ${
                              record.isAbnormal ? 'bg-yellow-50 hover:bg-yellow-100' : ''
                            }`}
                          >
                            <td className="p-3">{record.className || record.classId}</td>
                            <td className="p-3 font-medium">{record.studentName}</td>
                            <td className="p-3 hidden md:table-cell">{record.gender}</td>
                            <td className="p-3 text-center">
                              {getHealthStatusBadge(record.healthStatus)}
                            </td>
                            <td className="p-3 hidden lg:table-cell max-w-xs truncate">
                              {record.notes || '-'}
                            </td>
                            <td className="p-3 hidden xl:table-cell">{record.recordedBy}</td>
                            <td className="p-3 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(record)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* 编辑对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>编辑健康记录</DialogTitle>
          </DialogHeader>
          {editingRecord && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>学生姓名</Label>
                  <Input value={editingRecord.studentName} disabled />
                </div>
                <div>
                  <Label>班级</Label>
                  <Input value={editingRecord.classId} disabled />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>检查日期</Label>
                  <Input value={editingRecord.checkDate} disabled />
                </div>
                <div>
                  <Label>检查类型</Label>
                  <Input 
                    value={
                      editingRecord.checkType === 'morning' 
                        ? '晨检' 
                        : editingRecord.checkType === 'noon' 
                        ? '午检' 
                        : '晚检'
                    } 
                    disabled 
                  />
                </div>
              </div>

              <div>
                <Label>健康状况</Label>
                <Select
                  value={editingRecord.healthStatus}
                  onValueChange={(value) =>
                    setEditingRecord({ ...editingRecord, healthStatus: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">正常</SelectItem>
                    <SelectItem value="abnormal">异常</SelectItem>
                    <SelectItem value="leave">事假</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {editingRecord.healthStatus === 'abnormal' && (
                <div>
                  <Label>症状描述 *</Label>
                  <Textarea
                    value={editingRecord.notes || ''}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, notes: e.target.value })
                    }
                    placeholder="请输入症状描述和处置措施"
                    required
                  />
                </div>
              )}

              {editingRecord.healthStatus !== 'abnormal' && (
                <div>
                  <Label>备注</Label>
                  <Textarea
                    value={editingRecord.notes || ''}
                    onChange={(e) =>
                      setEditingRecord({ ...editingRecord, notes: e.target.value })
                    }
                    placeholder="可选备注信息"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                  取消
                </Button>
                <Button onClick={saveRecord}>
                  <Save className="h-4 w-4 mr-2" />
                  保存
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
