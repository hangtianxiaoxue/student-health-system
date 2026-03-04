'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Upload, Database, BarChart3, Trash2, Users, Settings, HardDrive, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { apiGet, apiPost, apiDelete } from '@/lib/api';
import * as XLSX from 'xlsx';

export default function DataManagePage() {
  const [stats, setStats] = useState({
    studentCount: 0,
    recordCount: 0,
    ruleCount: 0,
    storageSize: '0 KB',
  });
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadStats();
  }, []);

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadStats();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const loadStats = async () => {
    try {
      const response = await apiGet('/api/stats');
      const data = await response.json();

      if (data.success) {
        setStats({
          studentCount: data.data.studentCount,
          recordCount: data.data.recordCount,
          ruleCount: data.data.ruleCount,
          storageSize: data.data.storageSize,
        });
      } else {
        console.error('Failed to load stats:', data.error);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleExportAll = async () => {
    setIsLoading(true);
    try {
      // 获取班级信息
      const classesRes = await apiGet('/api/classes');
      const classesData = await classesRes.json();
      const classes = classesData.success ? classesData.data : [];
      const classMap = new Map(classes.map(c => [c.id, c.name]));

      // 获取学生和记录数据
      const [studentsRes, recordsRes] = await Promise.all([
        apiGet('/api/students'),
        apiGet('/api/health-records'),
      ]);

      const studentsData = await studentsRes.json();
      const recordsData = await recordsRes.json();

      const students = studentsData.success ? studentsData.data : [];
      const records = recordsData.success ? recordsData.data : [];

      // 创建工作簿
      const workbook = XLSX.utils.book_new();

      // 学生数据工作表
      const studentHeaders = [
        '学号', '姓名', '性别', '出生日期', '班级', '监护人姓名', '监护人电话1', '监护人电话2', '班主任姓名', '班主任电话'
      ];
      const studentRows = students.map(s => [
        s.studentNumber || '',
        s.name || '',
        s.gender || '',
        s.birthDate || '',
        classMap.get(s.classId) || s.classId || '',
        s.guardianName || '',
        s.guardianPhone1 || '',
        s.guardianPhone2 || '',
        s.headTeacherName || '',
        s.headTeacherPhone || ''
      ]);
      const studentData = [studentHeaders, ...studentRows];
      const studentSheet = XLSX.utils.aoa_to_sheet(studentData);
      studentSheet['!cols'] = [
        { wch: 15 }, // 学号
        { wch: 10 }, // 姓名
        { wch: 6 },  // 性别
        { wch: 12 }, // 出生日期
        { wch: 12 }, // 班级
        { wch: 12 }, // 监护人姓名
        { wch: 18 }, // 监护人电话1
        { wch: 18 }, // 监护人电话2
        { wch: 12 }, // 班主任姓名
        { wch: 14 }  // 班主任电话
      ];
      XLSX.utils.book_append_sheet(workbook, studentSheet, '学生数据');

      // 健康记录数据工作表（按晨午晚检记录页面的格式）
      const recordHeaders = [
        '班级',
        '学生姓名',
        '性别',
        '晨检状态',
        '晨检症状',
        '晨检处置',
        '午检状态',
        '午检症状',
        '午检处置',
        '晚检状态',
        '晚检症状',
        '晚检处置',
        '监护人',
        '监护人电话',
        '班主任姓名',
        '班主任电话',
      ];
      
      // 构建记录映射：studentId -> checkType -> record
      const recordsMap = new Map<string, Map<string, any>>();
      records.forEach(record => {
        if (!recordsMap.has(record.studentId)) {
          recordsMap.set(record.studentId, new Map());
        }
        recordsMap.get(record.studentId)!.set(record.checkType, record);
      });

      // 按学生分组，每个学生一行
      const studentRecordMap = new Map<string, any>();
      students.forEach(student => {
        studentRecordMap.set(student.id, {
          classId: student.classId,
          className: classMap.get(student.classId) || student.classId,
          name: student.name,
          gender: student.gender,
          guardianName: student.guardianName,
          guardianPhone1: student.guardianPhone1,
          headTeacherName: student.headTeacherName,
          headTeacherPhone: student.headTeacherPhone,
        });
      });

      // 按学生汇总记录
      const recordRows: any[] = [];
      recordsMap.forEach((checkTypeMap, studentId) => {
        const studentInfo = studentRecordMap.get(studentId);
        if (!studentInfo) return;

        const morningRecord = checkTypeMap.get('morning');
        const noonRecord = checkTypeMap.get('noon');
        const eveningRecord = checkTypeMap.get('evening');

        const getHealthStatusText = (status?: string) => {
          if (!status) return '未检测';
          return status === 'normal' ? '正常' : status === 'abnormal' ? '异常' : status === 'leave' ? '事假' : status;
        };

        recordRows.push([
          studentInfo.className,
          studentInfo.name,
          studentInfo.gender,
          getHealthStatusText(morningRecord?.healthStatus),
          morningRecord?.symptoms || '',
          morningRecord?.disposition || '',
          getHealthStatusText(noonRecord?.healthStatus),
          noonRecord?.symptoms || '',
          noonRecord?.disposition || '',
          getHealthStatusText(eveningRecord?.healthStatus),
          eveningRecord?.symptoms || '',
          eveningRecord?.disposition || '',
          studentInfo.guardianName,
          studentInfo.guardianPhone1,
          studentInfo.headTeacherName,
          studentInfo.headTeacherPhone,
        ]);
      });

      const recordData = [recordHeaders, ...recordRows];
      const recordSheet = XLSX.utils.aoa_to_sheet(recordData);
      recordSheet['!cols'] = [
        { wch: 12 }, // 班级
        { wch: 10 }, // 学生姓名
        { wch: 6 },  // 性别
        { wch: 8 },  // 晨检状态
        { wch: 20 }, // 晨检症状
        { wch: 20 }, // 晨检处置
        { wch: 8 },  // 午检状态
        { wch: 20 }, // 午检症状
        { wch: 20 }, // 午检处置
        { wch: 8 },  // 晚检状态
        { wch: 20 }, // 晚检症状
        { wch: 20 }, // 晚检处置
        { wch: 12 }, // 监护人
        { wch: 18 }, // 监护人电话
        { wch: 10 }, // 班主任姓名
        { wch: 14 }  // 班主任电话
      ];
      XLSX.utils.book_append_sheet(workbook, recordSheet, '健康记录');

      // 班级数据工作表
      const classHeaders = ['班级ID', '班级名称', '创建时间'];
      const classRows = classes.map(c => [
        c.id || '',
        c.name || '',
        c.createdAt ? new Date(c.createdAt).toISOString() : ''
      ]);
      const classData = [classHeaders, ...classRows];
      const classSheet = XLSX.utils.aoa_to_sheet(classData);
      classSheet['!cols'] = [
        { wch: 36 }, // 班级ID
        { wch: 12 }, // 班级名称
        { wch: 24 }  // 创建时间
      ];
      XLSX.utils.book_append_sheet(workbook, classSheet, '班级数据');

      // 导出信息工作表
      const infoData = [
        ['导出时间', new Date().toISOString()],
        ['学生数量', students.length],
        ['健康记录数量', records.length],
        ['班级数量', classes.length],
        ['', ''],
        ['说明', '此文件包含系统的所有数据，包括学生、健康记录和班级信息'],
        ['学生数据', '包含所有学生的基本信息'],
        ['健康记录', '包含所有学生的健康检查记录'],
        ['班级数据', '包含所有班级的信息']
      ];
      const infoSheet = XLSX.utils.aoa_to_sheet(infoData);
      XLSX.utils.book_append_sheet(workbook, infoSheet, '导出信息');

      // 生成buffer
      const buffer = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'buffer',
      }) as Buffer;

      // 创建blob并下载
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `健康系统数据备份_${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: '导出成功',
        description: `已导出 ${students.length} 名学生、${records.length} 条健康记录和 ${classes.length} 个班级的数据`,
      });
    } catch (error) {
      console.error('Export failed:', error);
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: error instanceof Error ? error.message : '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('确定要清空所有数据吗？此操作不可撤销！')) {
      return;
    }

    if (!confirm('再次确认：这将删除所有学生和检查记录数据！')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiPost('/api/data/cleanup', { action: 'clearAll' });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '清理失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      toast({
        title: '清理成功',
        description: data.message + '。请刷新系统概览页面查看最新数据。',
      });
      
      // 显示详细的清理统计
      if (data.stats) {
        console.log('Cleanup stats:', data.stats);
        const { deletedRecordsCount, deletedStudentsCount, deletedClassesCount, deletedUsersCount } = data.stats;
        alert(`清理完成！\n删除健康记录：${deletedRecordsCount} 条\n删除学生：${deletedStudentsCount} 人\n删除班级：${deletedClassesCount} 个\n删除用户：${deletedUsersCount} 人`);
      }
      
      await loadStats();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: '清理失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('确定要清理1年前的历史记录吗？此操作不可撤销。')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await apiPost('/api/data/cleanup', { action: 'clearHistory' });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '清理失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      toast({
        title: '清理成功',
        description: data.message,
      });
      await loadStats();
    } catch (error) {
      toast({
        variant: 'destructive',
        title: '清理失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 页面标题和刷新按钮 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">数据管理</h1>
        <Button onClick={loadStats} variant="outline" size="sm">
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
          刷新
        </Button>
      </div>

      {/* 统计信息 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">学生总数</p>
                <p className="text-2xl font-bold mt-1">{stats.studentCount}</p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">检查记录数</p>
                <p className="text-2xl font-bold mt-1">{stats.recordCount}</p>
              </div>
              <Database className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">自动规则数</p>
                <p className="text-2xl font-bold mt-1">{stats.ruleCount}</p>
              </div>
              <Settings className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">存储占用</p>
                <p className="text-2xl font-bold mt-1">{stats.storageSize}</p>
              </div>
              <HardDrive className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 数据备份 */}
      <Card>
        <CardHeader>
          <CardTitle>数据备份</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={handleExportAll} disabled={isLoading}>
            <Download className="h-4 w-4 mr-2" />
            导出所有数据
          </Button>
          <Button variant="outline" disabled>
            <Upload className="h-4 w-4 mr-2" />
            恢复数据（开发中）
          </Button>
        </CardContent>
      </Card>

      {/* 数据清理 */}
      <Card>
        <CardHeader>
          <CardTitle>数据清理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="outline"
            onClick={handleClearAll}
            disabled={isLoading}
          >
            <Database className="h-4 w-4 mr-2" />
            清空所有数据
          </Button>
          <Button
            variant="outline"
            onClick={handleClearHistory}
            disabled={isLoading}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            清理历史记录（1年前）
          </Button>
          <Button variant="outline" disabled>
            <BarChart3 className="h-4 w-4 mr-2" />
            导出统计报表（开发中）
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
