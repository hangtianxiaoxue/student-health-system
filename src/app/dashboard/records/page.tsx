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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { CalendarIcon, Search, Download, Edit, Save, Plus, CheckCircle2, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAppStore } from '@/store/app';
import { apiGet, apiPut, apiPost } from '@/lib/api';

interface HealthRecord {
  id: string;
  studentId: string;
  date: string;
  checkType: 'morning' | 'noon' | 'evening';
  healthStatus: 'normal' | 'abnormal' | 'leave';
  symptoms?: string;
  disposition?: string;
  checkedBy?: string;
}

interface StudentWithRecords {
  id: string;
  name: string;
  gender: string;
  className: string;
  classId: string;
  guardianName: string;
  guardianPhone1: string;
  headTeacherName: string;
  headTeacherPhone: string;
  morningRecord?: HealthRecord;
  noonRecord?: HealthRecord;
  eveningRecord?: HealthRecord;
}

export default function HealthRecordsPage() {
  const user = useAppStore((state) => state.user);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedClass, setSelectedClass] = useState(user?.role === 'teacher' ? user?.classId || '' : 'all');
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(false);
  const [bulkFilling, setBulkFilling] = useState(false);
  const [students, setStudents] = useState<StudentWithRecords[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  const [debugData, setDebugData] = useState<any>(null);
  const [showDebugDialog, setShowDebugDialog] = useState(false);
  const [creatingTestRecords, setCreatingTestRecords] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classes.length > 0) {
      loadStudentsAndRecords();
    }
  }, [selectedDate, selectedClass, searchName, classes]);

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

  const loadStudentsAndRecords = async () => {
    setLoading(true);
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');

      const studentParams = new URLSearchParams({
        ...(selectedClass !== 'all' && { classId: selectedClass }),
        ...(searchName && { name: searchName }),
      });

      const [studentsRes, recordsRes] = await Promise.all([
        apiGet(`/api/students?${studentParams}`),
        apiGet(`/api/health-records?date=${dateStr}`),
      ]);

      const studentsData = await studentsRes.json();
      const recordsData = await recordsRes.json();

      if (!studentsData.success) {
        throw new Error('获取学生列表失败');
      }

      // 添加调试信息
      console.log('📊 加载健康记录:', {
        dateStr,
        selectedClass,
        searchName,
        studentsCount: studentsData.data?.length || 0,
        recordsCount: recordsData.data?.length || 0,
        recordsSuccess: recordsData.success,
      });

      if (recordsData.success && recordsData.data?.length > 0) {
        console.log('📋 健康记录详情:', recordsData.data.map((r: HealthRecord) => ({
          studentId: r.studentId,
          checkType: r.checkType,
          healthStatus: r.healthStatus,
          date: r.date,
        })));
      }

      const recordsByStudent = new Map<string, Map<'morning' | 'noon' | 'evening', HealthRecord>>();
      if (recordsData.success) {
        recordsData.data.forEach((record: HealthRecord) => {
          if (!recordsByStudent.has(record.studentId)) {
            recordsByStudent.set(record.studentId, new Map());
          }
          recordsByStudent.get(record.studentId)!.set(record.checkType, record);
        });
      }

      console.log('🗂️ 记录分组结果:', {
        totalStudents: recordsByStudent.size,
        recordsByStudent: Array.from(recordsByStudent.entries()).map(([studentId, records]) => ({
          studentId,
          records: Array.from(records.entries()),
        })),
      });

      console.log('👥 学生列表:', studentsData.data.map((s: any) => ({
        id: s.id,
        name: s.name,
        classId: s.classId,
      })));

      const studentsWithRecords: StudentWithRecords[] = studentsData.data.map((student: any) => {
        const classData = classes.find(c => c.id === student.classId);
        const studentRecords = recordsByStudent.get(student.id);
        
        return {
          id: student.id,
          name: student.name,
          gender: student.gender,
          className: classData?.name || student.classId,
          classId: student.classId,
          guardianName: student.guardianName,
          guardianPhone1: student.guardianPhone1,
          headTeacherName: student.headTeacherName,
          headTeacherPhone: student.headTeacherPhone,
          morningRecord: studentRecords?.get('morning'),
          noonRecord: studentRecords?.get('noon'),
          eveningRecord: studentRecords?.get('evening'),
        };
      });

      studentsWithRecords.sort((a, b) => {
        const getAbnormalCount = (s: StudentWithRecords) => {
          let count = 0;
          if (s.morningRecord && s.morningRecord.healthStatus !== 'normal') count++;
          if (s.noonRecord && s.noonRecord.healthStatus !== 'normal') count++;
          if (s.eveningRecord && s.eveningRecord.healthStatus !== 'normal') count++;
          return count;
        };
        return getAbnormalCount(b) - getAbnormalCount(a);
      });

      setStudents(studentsWithRecords);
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

  const openCreateDialog = (studentId: string, checkType: 'morning' | 'noon' | 'evening') => {
    setEditingRecord({
      studentId,
      date: format(selectedDate, 'yyyy-MM-dd'),
      checkType,
      healthStatus: 'normal',
      isCreate: true,
    });
    setShowEditDialog(true);
  };

  const openEditDialog = (record: HealthRecord) => {
    setEditingRecord({
      ...record,
      isCreate: false,
    });
    setShowEditDialog(true);
  };

  const saveRecord = async () => {
    try {
      const updateData: any = {
        healthStatus: editingRecord.healthStatus,
      };

      if (editingRecord.healthStatus === 'abnormal') {
        if (!editingRecord.symptoms || !editingRecord.disposition) {
          toast({
            variant: 'destructive',
            title: '验证失败',
            description: '异常记录必须填写症状和处置状况',
          });
          return;
        }
        updateData.symptoms = editingRecord.symptoms;
        updateData.disposition = editingRecord.disposition;
      } else if (editingRecord.healthStatus === 'leave') {
        updateData.disposition = '事假';
        updateData.symptoms = null;
      } else {
        updateData.disposition = '正常';
        updateData.symptoms = null;
      }

      let response;
      if (editingRecord.isCreate) {
        response = await apiPost('/api/health-records', {
          studentId: editingRecord.studentId,
          date: editingRecord.date,
          checkType: editingRecord.checkType,
          healthStatus: editingRecord.healthStatus,
          symptoms: updateData.symptoms,
          disposition: updateData.disposition,
        });
      } else {
        response = await apiPut(`/api/health-records/${editingRecord.id}`, updateData);
      }

      const result = await response.json();

      if (result.success) {
        toast({
          title: '保存成功',
          description: '记录已保存',
        });
        setShowEditDialog(false);
        loadStudentsAndRecords();
      } else {
        toast({
          variant: 'destructive',
          title: '保存失败',
          description: result.error,
        });
      }
    } catch (error) {
      console.error('Failed to save record:', error);
      toast({
        variant: 'destructive',
        title: '保存失败',
        description: '请稍后重试',
      });
    }
  };

  // 创建测试记录
  const createTestRecords = async () => {
    console.log('🔧 开始创建测试记录...');
    
    if (!confirm('确定要为所有学生创建测试记录吗？这将覆盖现有记录。')) {
      console.log('🔧 用户取消了操作');
      return;
    }

    console.log('🔧 用户确认创建测试记录');
    setCreatingTestRecords(true);

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      console.log('🔧 日期:', dateStr);
      console.log('🔧 发送API请求到: /api/debug/create-test-records');
      
      const response = await apiPost('/api/debug/create-test-records', { date: dateStr });
      console.log('🔧 API响应状态:', response.status);
      
      const result = await response.json();
      console.log('🔧 API响应数据:', result);

      if (result.success) {
        toast({
          title: '测试记录创建成功',
          description: result.message,
        });
        console.log('🔧 测试记录创建成功:', result);
        // 重新加载数据
        loadStudentsAndRecords();
        // 刷新调试信息
        if (showDebugDialog) {
          loadDebugData();
        }
      } else {
        toast({
          variant: 'destructive',
          title: '创建测试记录失败',
          description: result.error,
        });
        console.error('🔧 创建测试记录失败:', result.error);
      }
    } catch (error) {
      console.error('🔧 Failed to create test records:', error);
      toast({
        variant: 'destructive',
        title: '创建测试记录失败',
        description: '请稍后重试',
      });
    } finally {
      setCreatingTestRecords(false);
      console.log('🔧 创建测试记录流程结束');
    }
  };

  // 调试函数：查看数据库记录
  const loadDebugData = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const response = await apiGet(`/api/debug/health-records?date=${dateStr}`);
      const result = await response.json();

      if (result.success) {
        setDebugData(result);
        setShowDebugDialog(true);
      } else {
        toast({
          variant: 'destructive',
          title: '获取调试信息失败',
          description: result.error,
        });
      }
    } catch (error) {
      console.error('Failed to load debug data:', error);
      toast({
        variant: 'destructive',
        title: '获取调试信息失败',
        description: '请稍后重试',
      });
    }
  };

  // 批量填充为正常
  const bulkFillNormal = async (checkType: 'morning' | 'noon' | 'evening') => {
    if (!confirm(`确定要将所有学生设置为正常吗？此操作将覆盖现有记录。`)) {
      return;
    }

    setBulkFilling(true);

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');

      const response = await apiPost('/api/health-records/bulk-fill', {
        classId: selectedClass === 'all' ? 'all' : selectedClass,
        date: dateStr,
        checkType: checkType,
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: '批量填充成功',
          description: `${result.message}`,
        });
        loadStudentsAndRecords();
      } else {
        toast({
          variant: 'destructive',
          title: '批量填充失败',
          description: result.error || '请稍后重试',
        });
      }
    } catch (error) {
      console.error('Bulk fill error:', error);
      toast({
        variant: 'destructive',
        title: '批量填充失败',
        description: '请稍后重试',
      });
    } finally {
      setBulkFilling(false);
    }
  };

  const exportRecords = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const response = await fetch(`/api/health-records/export?date=${dateStr}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('导出失败');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `晨午晚检记录_${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: '导出成功',
        description: '文件已下载',
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: '请稍后重试',
      });
    }
  };

  const statusConfig = {
    normal: { label: '正常', className: 'bg-green-100 text-green-800' },
    abnormal: { label: '异常', className: 'bg-red-100 text-red-800' },
    leave: { label: '事假', className: 'bg-blue-100 text-blue-800' },
  };

  const getHealthStatusBadge = (status: string) => {
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.normal;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    );
  };

  const getRecordCell = (record: HealthRecord | undefined, checkType: 'morning' | 'noon' | 'evening', studentId: string) => {
    if (!record) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-sm">未检测</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => openCreateDialog(studentId, checkType)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      );
    }

    const isAbnormal = record.healthStatus !== 'normal';

    return (
      <div className={`flex items-center gap-2 ${isAbnormal ? 'bg-yellow-50 p-2 rounded' : ''}`}>
        {getHealthStatusBadge(record.healthStatus)}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => openEditDialog(record)}
        >
          <Edit className="h-3 w-3" />
        </Button>
      </div>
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
                  <SelectItem value="all">全部班级</SelectItem>
                  {classes.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 学生姓名搜索 */}
            <div className="space-y-2 md:col-span-2 lg:col-span-2">
              <Label>学生姓名</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="搜索学生姓名"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                />
                <Button onClick={loadStudentsAndRecords} variant="outline">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* 批量填充按钮 - 仅校医可见 */}
            {user?.role === 'doctor' ? (
              <div className="space-y-2">
                <Label>批量填充</Label>
                <div className="flex gap-2">
                  <Button
                    onClick={() => bulkFillNormal('morning')}
                    disabled={bulkFilling || loading}
                    variant="outline"
                    size="sm"
                  >
                    {bulkFilling ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        填充中...
                      </>
                    ) : (
                      '晨检填充'
                    )}
                  </Button>
                  <Button
                    onClick={() => bulkFillNormal('noon')}
                    disabled={bulkFilling || loading}
                    variant="outline"
                    size="sm"
                  >
                    {bulkFilling ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        填充中...
                      </>
                    ) : (
                      '午检填充'
                    )}
                  </Button>
                  <Button
                    onClick={() => bulkFillNormal('evening')}
                    disabled={bulkFilling || loading}
                    variant="outline"
                    size="sm"
                  >
                    {bulkFilling ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        填充中...
                      </>
                    ) : (
                      '晚检填充'
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>批量填充</Label>
                <div className="text-sm text-muted-foreground">
                  仅校医可用
                </div>
              </div>
            )}

            {/* 导出按钮 */}
            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <div className="flex gap-2">
                <Button onClick={exportRecords} variant="default" className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  导出
                </Button>
                <Button onClick={loadDebugData} variant="outline" className="flex-1">
                  调试
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 学生记录列表 */}
      <Card>
        <CardHeader>
          <CardTitle>检测记录列表</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无学生记录
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">班级</th>
                    <th className="text-left py-3 px-4 font-medium">学生姓名</th>
                    <th className="text-left py-3 px-4 font-medium">晨检</th>
                    <th className="text-left py-3 px-4 font-medium">午检</th>
                    <th className="text-left py-3 px-4 font-medium">晚检</th>
                    <th className="text-left py-3 px-4 font-medium">监护人</th>
                    <th className="text-left py-3 px-4 font-medium">监护人电话</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const hasAbnormalRecord =
                      (student.morningRecord && student.morningRecord.healthStatus !== 'normal') ||
                      (student.noonRecord && student.noonRecord.healthStatus !== 'normal') ||
                      (student.eveningRecord && student.eveningRecord.healthStatus !== 'normal');

                    return (
                      <tr
                        key={student.id}
                        className={`border-b hover:bg-muted/50 ${
                          hasAbnormalRecord ? 'bg-yellow-50 hover:bg-yellow-100' : ''
                        }`}
                      >
                        <td className="py-3 px-4">{student.className}</td>
                        <td className="py-3 px-4 font-medium">{student.name}</td>
                        <td className="py-3 px-4">{getRecordCell(student.morningRecord, 'morning', student.id)}</td>
                        <td className="py-3 px-4">{getRecordCell(student.noonRecord, 'noon', student.id)}</td>
                        <td className="py-3 px-4">{getRecordCell(student.eveningRecord, 'evening', student.id)}</td>
                        <td className="py-3 px-4">{student.guardianName}</td>
                        <td className="py-3 px-4">{student.guardianPhone1}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 编辑对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRecord?.isCreate ? '添加检测记录' : '编辑检测记录'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>健康状态</Label>
              <Select
                value={editingRecord?.healthStatus}
                onValueChange={(value) => setEditingRecord({ ...editingRecord, healthStatus: value })}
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

            {editingRecord?.healthStatus === 'abnormal' && (
              <>
                <div className="space-y-2">
                  <Label>症状 *</Label>
                  <Textarea
                    placeholder="请输入症状"
                    value={editingRecord?.symptoms || ''}
                    onChange={(e) => setEditingRecord({ ...editingRecord, symptoms: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>处置状况 *</Label>
                  <Textarea
                    placeholder="请输入处置状况"
                    value={editingRecord?.disposition || ''}
                    onChange={(e) => setEditingRecord({ ...editingRecord, disposition: e.target.value })}
                  />
                </div>
              </>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                取消
              </Button>
              <Button onClick={saveRecord}>
                <Save className="h-4 w-4 mr-2" />
                保存
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 调试对话框 */}
      <Dialog open={showDebugDialog} onOpenChange={setShowDebugDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-center">
              <DialogTitle>数据库记录调试信息</DialogTitle>
              <Button
                onClick={createTestRecords}
                variant="default"
                size="sm"
                disabled={creatingTestRecords}
              >
                {creatingTestRecords && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                创建测试记录
              </Button>
            </div>
          </DialogHeader>
          <div className="space-y-4">
            {debugData && (
              <>
                <div className="space-y-2">
                  <h3 className="font-semibold">统计信息</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>总记录数: {debugData.stats.totalRecords}</div>
                    <div>过滤后记录数: {debugData.stats.filteredRecords}</div>
                    <div>有记录的学生数: {debugData.stats.studentsWithRecords}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>晨检: {debugData.stats.recordsByCheckType.morning}</div>
                    <div>午检: {debugData.stats.recordsByCheckType.noon}</div>
                    <div>晚检: {debugData.stats.recordsByCheckType.evening}</div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>正常: {debugData.stats.recordsByStatus.normal}</div>
                    <div>异常: {debugData.stats.recordsByStatus.abnormal}</div>
                    <div>事假: {debugData.stats.recordsByStatus.leave}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>自动填充: {debugData.stats.recordsByAutoFill.auto}</div>
                    <div>手动填充: {debugData.stats.recordsByAutoFill.manual}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="font-semibold">记录列表（按学生分组）</h3>
                  <div className="border rounded-md p-4 max-h-96 overflow-y-auto">
                    {debugData.recordsByStudent.map((item: any) => (
                      <div key={item.studentId} className="mb-4 pb-4 border-b last:border-0">
                        <div className="font-semibold mb-2">
                          {item.studentName} (ID: {item.studentId})
                        </div>
                        <div className="space-y-1 text-sm">
                          {item.records.map((record: any) => (
                            <div key={record.id} className="flex gap-2 items-center bg-gray-50 p-2 rounded">
                              <span className="font-mono text-xs bg-blue-100 px-2 py-1 rounded">
                                {record.checkType}
                              </span>
                              <span className={`font-medium ${
                                record.healthStatus === 'normal' ? 'text-green-600' :
                                record.healthStatus === 'abnormal' ? 'text-red-600' :
                                'text-blue-600'
                              }`}>
                                {record.healthStatus === 'normal' ? '正常' :
                                 record.healthStatus === 'abnormal' ? '异常' :
                                 '事假'}
                              </span>
                              <span className="text-xs text-gray-500">
                                {record.recordDateStr} ({record.isAutoFill ? '自动' : '手动'})
                              </span>
                            </div>
                          ))}
                          {item.records.length === 0 && (
                            <div className="text-gray-500 text-sm">无记录</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
