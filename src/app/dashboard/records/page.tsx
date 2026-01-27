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
import { format } from 'date-fns';
import { CalendarIcon, Search, Download, Edit, Save } from 'lucide-react';

export default function HealthRecordsPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedClass, setSelectedClass] = useState('');
  const [searchName, setSearchName] = useState('');
  const [selectedCheckType, setSelectedCheckType] = useState<'morning' | 'noon' | 'evening'>('morning');
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState<any[]>([]);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);

  const classes = [
    { id: 'all', name: '全部班级' },
    { id: 'class_1_1', name: '一年级1班' },
    { id: 'class_1_2', name: '一年级2班' },
    { id: 'class_2_1', name: '二年级1班' },
    { id: 'class_2_2', name: '二年级2班' },
  ];

  const checkTypes = [
    { value: 'morning', label: '晨检' },
    { value: 'noon', label: '午检' },
    { value: 'evening', label: '晚检' },
  ];

  useEffect(() => {
    loadRecords();
  }, [selectedDate, selectedClass, selectedCheckType]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      // 这里应该调用实际的 API
      // 暂时使用模拟数据
      const mockRecords = [
        {
          id: '1',
          studentName: '张小明',
          classId: 'class_1_1',
          className: '一年级1班',
          gender: '男',
          guardianName: '张父',
          guardianPhone: '138****1234',
          address: '天河路123号',
          headTeacherName: '张老师',
          headTeacherPhone: '138****5678',
          healthStatus: 'normal',
          symptoms: '',
          disposition: '',
        },
        {
          id: '2',
          studentName: '李小红',
          classId: 'class_1_1',
          className: '一年级1班',
          gender: '女',
          guardianName: '李母',
          guardianPhone: '139****2345',
          address: '天河路124号',
          headTeacherName: '张老师',
          headTeacherPhone: '138****5678',
          healthStatus: 'abnormal',
          symptoms: '发烧',
          disposition: '通知家长',
        },
        {
          id: '3',
          studentName: '王大力',
          classId: 'class_1_1',
          className: '一年级1班',
          gender: '男',
          guardianName: '王父',
          guardianPhone: '137****3456',
          address: '天河路125号',
          headTeacherName: '张老师',
          headTeacherPhone: '138****5678',
          healthStatus: 'leave',
          symptoms: '',
          disposition: '',
        },
      ];
      
      // 过滤数据
      let filteredRecords = mockRecords;
      if (selectedClass !== 'all') {
        filteredRecords = mockRecords.filter(r => r.classId === selectedClass);
      }
      if (searchName) {
        filteredRecords = filteredRecords.filter(r => r.studentName.includes(searchName));
      }
      
      setRecords(filteredRecords);
    } catch (error) {
      console.error('Failed to load records:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      // 这里应该调用实际的导出 API
      console.log('Exporting records...');
      alert('导出成功！');
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const openEditDialog = (record: any) => {
    setEditingRecord(record);
    setShowEditDialog(true);
  };

  const saveRecord = () => {
    // 这里应该调用实际的保存 API
    console.log('Saving record:', editingRecord);
    setShowEditDialog(false);
    setEditingRecord(null);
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

            {/* 检查类型 */}
            <div className="space-y-2">
              <Label>检查类型</Label>
              <Select value={selectedCheckType} onValueChange={(v) => setSelectedCheckType(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {checkTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 学生姓名搜索 */}
            <div className="space-y-2">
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
          </div>

          <div className="mt-4 flex justify-end">
            <Button onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              导出记录
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 记录列表 */}
      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="flex justify-center py-8">
              <p className="text-muted-foreground">加载中...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">暂无记录</p>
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
                    <th className="text-left p-3 font-medium hidden lg:table-cell">监护人</th>
                    <th className="text-left p-3 font-medium hidden xl:table-cell">联系电话</th>
                    <th className="text-center p-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id} className="border-b hover:bg-muted/50">
                      <td className="p-3">{record.className}</td>
                      <td className="p-3 font-medium">{record.studentName}</td>
                      <td className="p-3 hidden md:table-cell">{record.gender}</td>
                      <td className="p-3 text-center">
                        {getHealthStatusBadge(record.healthStatus)}
                      </td>
                      <td className="p-3 hidden lg:table-cell">{record.guardianName}</td>
                      <td className="p-3 hidden xl:table-cell">{record.guardianPhone}</td>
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
                  <Input value={editingRecord.className} disabled />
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
                <>
                  <div>
                    <Label>症状 *</Label>
                    <Textarea
                      value={editingRecord.symptoms}
                      onChange={(e) =>
                        setEditingRecord({ ...editingRecord, symptoms: e.target.value })
                      }
                      placeholder="请输入症状描述"
                      required
                    />
                  </div>
                  <div>
                    <Label>处置措施 *</Label>
                    <Textarea
                      value={editingRecord.disposition}
                      onChange={(e) =>
                        setEditingRecord({ ...editingRecord, disposition: e.target.value })
                      }
                      placeholder="请输入处置措施"
                      required
                    />
                  </div>
                </>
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
