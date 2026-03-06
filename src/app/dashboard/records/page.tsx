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
  const { toast } = useToast();

  // 调试：打印用户信息
  useEffect(() => {
    console.log('[晨午晚检] 当前用户信息:', user);
    console.log('[晨午晚检] 用户角色:', user?.role);
    console.log('[晨午晚检] 是否校医:', user?.role === 'doctor');
  }, [user]);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (classes.length > 0) {
      loadStudentsAndRecords();
    }
  }, [selectedDate, selectedClass, searchName, classes]);

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadClasses();
        loadStudentsAndRecords();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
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

  const loadStudentsAndRecords = async () => {
    console.log('[数据加载] 开始加载数据...');
    console.log('[数据加载] 参数:', {
      selectedDate: format(selectedDate, 'yyyy-MM-dd'),
      selectedClass,
      searchName,
    });

    setLoading(true);
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      
      // 获取学生列表
      const studentParams = new URLSearchParams({
        ...(selectedClass !== 'all' && { classId: selectedClass }),
        ...(searchName && { name: searchName }),
      });
      
      console.log('[数据加载] 学生查询参数:', studentParams.toString());
      console.log('[数据加载] 记录查询日期:', dateStr);
      
      const [studentsRes, recordsRes] = await Promise.all([
        apiGet(`/api/students?${studentParams}`),
        apiGet(`/api/health-records?date=${dateStr}`),
      ]);

      const studentsData = await studentsRes.json();
      const recordsData = await recordsRes.json();

      console.log('[数据加载] 学生响应:', studentsData);
      console.log('[数据加载] 记录响应:', recordsData);

      if (!studentsData.success) {
        throw new Error('获取学生列表失败');
      }

      // 构建学生记录映射
      const recordsByStudent = new Map<string, Map<'morning' | 'noon' | 'evening', HealthRecord>>();
      if (recordsData.success) {
        console.log('[数据加载] 构建记录映射，记录数:', recordsData.data.length);
        recordsData.data.forEach((record: HealthRecord) => {
          if (!recordsByStudent.has(record.studentId)) {
            recordsByStudent.set(record.studentId, new Map());
          }
          recordsByStudent.get(record.studentId)!.set(record.checkType, record);
          console.log('[数据加载] 学生记录:', {
            studentId: record.studentId,
            checkType: record.checkType,
            healthStatus: record.healthStatus,
          });
        });
      } else {
        console.error('[数据加载] 记录查询失败:', recordsData);
      }

      // 组合学生和记录数据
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

      console.log('[数据加载] 组合后的学生数:', studentsWithRecords.length);

      // 排序：有异常记录的学生排在前面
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

      console.log('[数据加载] 更新状态...');
      setStudents(studentsWithRecords);
      console.log('[数据加载] 数据加载完成');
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
        // 异常时，症状和处置状况都是必填的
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
        // 事假时，只需要设置处置状况，清除症状
        updateData.disposition = '事假';
        updateData.symptoms = null;
      } else if (editingRecord.healthStatus === 'normal' && editingRecord.notes) {
        // 正常时，可以保存备注到 disposition，清除症状
        updateData.disposition = editingRecord.notes;
        updateData.symptoms = null;
      } else if (editingRecord.healthStatus === 'normal') {
        // 正常且没有备注时，设置默认处置，清除症状
        updateData.disposition = '正常';
        updateData.symptoms = null;
      }

      let response;
      if (editingRecord.isCreate) {
        // 创建新记录
        response = await apiPost('/api/health-records', {
          studentId: editingRecord.studentId,
          date: editingRecord.date,
          checkType: editingRecord.checkType,
          healthStatus: editingRecord.healthStatus,
          symptoms: updateData.symptoms,
          disposition: updateData.disposition,
        });
      } else {
        // 更新现有记录
        response = await apiPut(`/api/health-records/${editingRecord.id}`, updateData);
      }

      const result = await response.json();

      if (result.success) {
        toast({
          title: '保存成功',
        });
        setShowEditDialog(false);
        setEditingRecord(null);
        await loadStudentsAndRecords();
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

  // 快速设置为正常
  const quickSetNormal = async (studentId: string, checkType: 'morning' | 'noon' | 'evening') => {
    try {
      const response = await apiPost('/api/health-records', {
        studentId,
        date: format(selectedDate, 'yyyy-MM-dd'),
        checkType,
        healthStatus: 'normal',
        disposition: '正常',
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: '设置成功',
          description: '已设置为正常',
        });
        await loadStudentsAndRecords();
      } else {
        // 如果是重复记录错误，更新现有记录
        if (result.error && result.error.includes('已存在')) {
          // 尝试查找并更新现有记录
          await loadStudentsAndRecords();
          toast({
            title: '更新成功',
            description: '已更新为正常',
          });
        } else {
          toast({
            variant: 'destructive',
            title: '设置失败',
            description: result.error || '请稍后重试',
          });
        }
      }
    } catch (error) {
      console.error('Quick set normal failed:', error);
      toast({
        variant: 'destructive',
        title: '设置失败',
        description: '请稍后重试',
      });
    }
  };

  // 批量填充为正常
  // 批量填充为正常
  const bulkFillNormal = async (checkType: 'morning' | 'noon' | 'evening' | 'all') => {
    console.log('[批量填充] 开始执行，checkType:', checkType);

    // 立即显示反馈
    toast({
      title: '正在处理...',
      description: '批量填充中，请稍候',
    });

    setBulkFilling(true);

    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const checkTypes = checkType === 'all' ? ['morning', 'noon', 'evening'] : [checkType];

      console.log('[批量填充] 开始执行', { checkType, dateStr, selectedClass });

      let totalSuccess = 0;
      let totalUpdated = 0;
      let totalSkipped = 0;

      for (const type of checkTypes) {
        console.log(`[批量填充] 正在处理 ${type}...`);
        
        // 添加超时处理
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('请求超时，请稍后重试')), 30000); // 30秒超时
        });

        const apiPromise = apiPost('/api/health-records/bulk-fill', {
          classId: selectedClass === 'all' ? 'all' : selectedClass,
          date: dateStr,
          checkType: type,
        });

        // 使用 Promise.race 实现超时
        const response = await Promise.race([apiPromise, timeoutPromise]) as Response;

        console.log(`[批量填充] ${type} 响应状态:`, response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`[批量填充] HTTP错误 ${response.status}:`, errorText);
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        const result = await response.json();
        console.log(`[批量填充] ${type} 结果:`, result);

        if (result.success) {
          totalSuccess += result.successCount || 0;
          totalUpdated += result.updatedCount || 0;
          totalSkipped += result.skippedCount || 0;
        } else {
          console.error(`[批量填充] ${type} 失败:`, result);
          toast({
            variant: 'destructive',
            title: '批量填充失败',
            description: result.error || '请稍后重试',
          });
          setBulkFilling(false);
          return;
        }
      }

      console.log('[批量填充] 完成', { totalSuccess, totalUpdated, totalSkipped });

      toast({
        title: '批量填充成功',
        description: `成功 ${totalSuccess} 条，更新 ${totalUpdated} 条${totalSkipped > 0 ? `，跳过 ${totalSkipped} 条` : ''}`,
      });

      console.log('[批量填充] 开始刷新数据...');
      // 强制刷新数据
      await loadStudentsAndRecords();
      console.log('[批量填充] 数据刷新完成');
      
      toast({
        title: '数据已更新',
        description: '晨午晚检记录已刷新',
      });
    } catch (error) {
      console.error('[批量填充] 异常:', error);
      toast({
        variant: 'destructive',
        title: '批量填充失败',
        description: error instanceof Error ? error.message : '请稍后重试',
      });
    } finally {
      console.log('[批量填充] 结束，重置加载状态');
      setBulkFilling(false);
    }
  };

  // 导出记录
  const exportRecords = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const classIdParam = selectedClass === 'all' ? '' : `classId=${selectedClass}`;
      const url = `/api/health-records/export?date=${dateStr}${classIdParam ? `&${classIdParam}` : ''}`;
      
      // 使用fetch获取文件，确保正确携带cookies
      const response = await apiGet(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Export failed:', response.status, errorText);
        throw new Error(`导出请求失败: ${response.status}`);
      }

      // 获取blob数据，明确指定MIME类型
      const blob = await response.blob();
      
      // 确保blob类型正确
      const xlsxBlob = new Blob([blob], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      
      // 创建下载链接
      const downloadUrl = window.URL.createObjectURL(xlsxBlob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `晨午晚检记录_${dateStr}.xlsx`;
      
      // 添加到DOM，触发下载，然后移除
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 释放URL对象（延迟释放，确保下载完成）
      setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 100);

      toast({
        title: '导出成功',
        description: '正在下载EXCEL文件...',
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: (error as Error).message || '请稍后重试',
      });
    }
  };

  const getHealthStatusBadge = (status?: string) => {
    if (!status) return null;
    
    const statusConfig: Record<string, any> = {
      normal: { label: '正常', className: 'bg-green-100 text-green-800 border border-green-200' },
      abnormal: { label: '异常', className: 'bg-red-100 text-red-800 border border-red-200' },
      leave: { label: '事假', className: 'bg-yellow-100 text-yellow-800 border border-yellow-200' },
    };
    
    const config = statusConfig[status] || statusConfig.normal;
    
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
      {/* 调试信息 */}
      {process.env.NODE_ENV === 'development' && (
        <Card className="border-yellow-500 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-sm text-yellow-800">调试信息</CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1 text-yellow-900">
            <div>用户ID: {user?.id || '无'}</div>
            <div>用户名: {user?.username || '无'}</div>
            <div>角色: {user?.role || '无'}</div>
            <div>班级ID: {user?.classId || '无'}</div>
            <div>是否校医: {String(user?.role === 'doctor')}</div>
            <div>是否班主任: {String(user?.role === 'teacher')}</div>
            <div className="pt-2 border-t border-yellow-300 mt-2">
              <div className="font-semibold">诊断工具：</div>
              <div className="mt-1">
                <a href="/debug/diagnosis" target="_blank" className="text-blue-600 hover:underline">
                  打开检测记录诊断工具
                </a>
              </div>
              <div className="text-yellow-700 mt-1">
                如果检测记录显示"未检测"，请使用诊断工具检查数据库中是否有记录
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 提示信息 */}
      {students.length > 0 && students.every(s => !s.morningRecord && !s.noonRecord && !s.eveningRecord) && (
        <Card className="border-blue-500 bg-blue-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-2 text-sm text-blue-900">
              <CheckCircle2 className="h-4 w-4" />
              <span>当前日期没有检测记录，点击"晨检填充"、"午检填充"或"晚检填充"按钮批量填充数据</span>
            </div>
          </CardContent>
        </Card>
      )}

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

            {/* 刷新按钮 */}
            <div className="space-y-2">
              <Label>刷新数据</Label>
              <Button
                onClick={() => {
                  toast({
                    title: '正在刷新...',
                    description: '请稍候',
                  });
                  loadStudentsAndRecords().then(() => {
                    toast({
                      title: '刷新成功',
                      description: '数据已更新',
                    });
                  });
                }}
                disabled={loading}
                variant="outline"
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    刷新中...
                  </>
                ) : (
                  <>
                    <Loader2 className="h-4 w-4 mr-2" />
                    手动刷新
                  </>
                )}
              </Button>
            </div>

            {/* 班级选择 */}
            <div className="space-y-2">
              <Label>选择班级</Label>
              <Select value={selectedClass} onValueChange={setSelectedClass}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {user?.role === 'doctor' && (
                    <SelectItem value="all">全部班级</SelectItem>
                  )}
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
                  {user ? `当前角色：${user.role === 'teacher' ? '班主任' : user.role}（仅校医可用）` : '未登录'}
                </div>
              </div>
            )}

            {/* 导出按钮 */}
            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <Button onClick={exportRecords} className="w-full">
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
          {loading ? (
            <div className="flex justify-center py-8">
              <p className="text-muted-foreground">加载中...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">暂无学生数据</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">班级</th>
                    <th className="text-left p-3 font-medium">学生姓名</th>
                    <th className="text-left p-3 font-medium">晨检记录</th>
                    <th className="text-left p-3 font-medium">午检记录</th>
                    <th className="text-left p-3 font-medium">晚检记录</th>
                    <th className="text-left p-3 font-medium">监护人</th>
                    <th className="text-left p-3 font-medium">监护人电话</th>
                    <th className="text-left p-3 font-medium">班主任姓名</th>
                    <th className="text-left p-3 font-medium">班主任电话</th>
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
                        <td className="p-3">{student.className}</td>
                        <td className="p-3 font-medium">{student.name}</td>
                        <td className="p-3">
                          {getRecordCell(student.morningRecord, 'morning', student.id)}
                        </td>
                        <td className="p-3">
                          {getRecordCell(student.noonRecord, 'noon', student.id)}
                        </td>
                        <td className="p-3">
                          {getRecordCell(student.eveningRecord, 'evening', student.id)}
                        </td>
                        <td className="p-3">{student.guardianName}</td>
                        <td className="p-3">{student.guardianPhone1}</td>
                        <td className="p-3">{student.headTeacherName}</td>
                        <td className="p-3">{student.headTeacherPhone}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 编辑/创建对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingRecord?.isCreate ? '创建检查记录' : '编辑健康记录'}</DialogTitle>
          </DialogHeader>
          {editingRecord && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>检查日期</Label>
                  <Input value={editingRecord.date || editingRecord.date} disabled />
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
                  value={editingRecord.healthStatus || 'normal'}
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
                      value={editingRecord.symptoms || ''}
                      onChange={(e) =>
                        setEditingRecord({ ...editingRecord, symptoms: e.target.value })
                      }
                      placeholder="请输入症状描述"
                      required
                    />
                  </div>
                  <div>
                    <Label>处置状况 *</Label>
                    <Textarea
                      value={editingRecord.disposition || ''}
                      onChange={(e) =>
                        setEditingRecord({ ...editingRecord, disposition: e.target.value })
                      }
                      placeholder="请输入处置状况"
                      required
                    />
                  </div>
                </>
              )}

              {editingRecord.healthStatus === 'normal' && (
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
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
