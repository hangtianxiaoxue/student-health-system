'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/components/ui/use-toast';
import { useAppStore } from '@/store/app';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';
import { Building2, Plus, Edit, Trash2, Save, Users, Search, AlertCircle } from 'lucide-react';

export default function AdminClassesPage() {
  const user = useAppStore((state) => state.user);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    id: '',
    name: '',
    grade: '',
  });

  // 年级选项
  const gradeOptions = [
    '一年级',
    '二年级',
    '三年级',
    '四年级',
    '五年级',
    '六年级',
    '七年级',
    '八年级',
    '九年级',
    '高一',
    '高二',
    '高三',
  ];

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    setLoading(true);
    try {
      const response = await apiGet('/api/classes');
      const data = await response.json();
      
      if (data.success) {
        let filteredClasses = data.data;
        
        // 年级过滤
        if (gradeFilter !== 'all') {
          filteredClasses = filteredClasses.filter((c: any) => c.grade === gradeFilter);
        }
        
        // 搜索过滤
        if (searchKeyword) {
          filteredClasses = filteredClasses.filter((c: any) =>
            c.name.includes(searchKeyword) ||
            c.id.includes(searchKeyword)
          );
        }
        
        setClasses(filteredClasses);
      }
    } catch (error) {
      console.error('Failed to load classes:', error);
      toast({
        variant: 'destructive',
        title: '加载失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStudentCount = async (classId: string) => {
    try {
      const response = await apiGet(`/api/students?classId=${classId}`);
      const data = await response.json();
      return data.success ? data.data.length : 0;
    } catch (error) {
      return 0;
    }
  };

  const handleAdd = () => {
    setEditingClass(null);
    setFormData({
      id: '',
      name: '',
      grade: '',
    });
    setShowDialog(true);
  };

  const handleEdit = (classData: any) => {
    setEditingClass(classData);
    setFormData({
      id: classData.id,
      name: classData.name,
      grade: classData.grade || '',
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string, name: string) => {
    // 先检查班级是否有学生
    const studentCount = await getStudentCount(id);
    
    if (studentCount > 0) {
      toast({
        variant: 'destructive',
        title: '无法删除',
        description: `该班级还有 ${studentCount} 名学生，请先删除所有学生后再删除班级`,
      });
      return;
    }

    if (!confirm(`确定要删除班级"${name}"吗？此操作不可撤销！`)) {
      return;
    }

    try {
      const response = await apiDelete(`/api/classes?id=${id}`);
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '删除成功',
        });
        await loadClasses();
      } else {
        toast({
          variant: 'destructive',
          title: '删除失败',
          description: data.error,
        });
      }
    } catch (error) {
      console.error('Delete failed:', error);
      toast({
        variant: 'destructive',
        title: '删除失败',
        description: '请稍后重试',
      });
    }
  };

  const handleSave = async () => {
    // 验证必填字段
    if (!formData.id || !formData.name) {
      toast({
        variant: 'destructive',
        title: '请填写所有必填字段',
      });
      return;
    }

    try {
      if (editingClass) {
        // 更新班级
        const response = await apiPut('/api/classes', {
          id: editingClass.id,
          ...formData,
        });
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '更新成功',
          });
          setShowDialog(false);
          await loadClasses();
        } else {
          toast({
            variant: 'destructive',
            title: '更新失败',
            description: data.error,
          });
        }
      } else {
        // 创建班级
        const response = await apiPost('/api/classes', formData);
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '添加成功',
          });
          setShowDialog(false);
          await loadClasses();
        } else {
          toast({
            variant: 'destructive',
            title: '添加失败',
            description: data.error,
          });
        }
      }
    } catch (error) {
      console.error('Save failed:', error);
      toast({
        variant: 'destructive',
        title: '操作失败',
        description: '请稍后重试',
      });
    }
  };

  // 只有校医可以访问此页面
  if (user?.role !== 'doctor') {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">权限不足，只有校医可以访问此页面</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            班级管理
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* 搜索和筛选 */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索班级名称、班级ID..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={gradeFilter} onValueChange={setGradeFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="选择年级" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有年级</SelectItem>
                {gradeOptions.map((grade) => (
                  <SelectItem key={grade} value={grade}>
                    {grade}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={loadClasses} variant="outline">
              搜索
            </Button>
          </div>

          {/* 操作按钮 */}
          <div className="mb-6">
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
              <DialogTrigger asChild>
                <Button onClick={handleAdd}>
                  <Plus className="h-4 w-4 mr-2" />
                  添加班级
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{editingClass ? '编辑班级' : '添加班级'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="id">班级ID *</Label>
                    <Input
                      id="id"
                      value={formData.id}
                      onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                      disabled={!!editingClass} // 编辑时不允许修改ID
                      placeholder="例如：class_1_1"
                    />
                    {!editingClass && (
                      <p className="text-xs text-muted-foreground mt-1">
                        建议使用格式：class_年级_班号，例如：class_1_1
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="name">班级名称 *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="例如：一年级1班"
                    />
                  </div>
                  <div>
                    <Label htmlFor="grade">年级</Label>
                    <Select
                      value={formData.grade}
                      onValueChange={(value) => setFormData({ ...formData, grade: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择年级" />
                      </SelectTrigger>
                      <SelectContent>
                        {gradeOptions.map((grade) => (
                          <SelectItem key={grade} value={grade}>
                            {grade}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowDialog(false)}>
                    取消
                  </Button>
                  <Button onClick={handleSave}>
                    <Save className="h-4 w-4 mr-2" />
                    保存
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* 班级列表 */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>班级ID</TableHead>
                  <TableHead>班级名称</TableHead>
                  <TableHead>年级</TableHead>
                  <TableHead>学生数</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : classes.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      暂无班级数据
                    </TableCell>
                  </TableRow>
                ) : (
                  classes.map((classData) => (
                    <TableRow key={classData.id}>
                      <TableCell className="font-medium">{classData.id}</TableCell>
                      <TableCell>{classData.name}</TableCell>
                      <TableCell>{classData.grade || '-'}</TableCell>
                      <TableCell>
                        <StudentCountBadge classId={classData.id} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(classData)}
                            title="编辑"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(classData.id, classData.name)}
                            title="删除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// 显示学生数量的组件
function StudentCountBadge({ classId }: { classId: string }) {
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const response = await fetch(`/api/students?classId=${classId}`);
        const data = await response.json();
        if (data.success) {
          setCount(data.data.length);
        }
      } catch (error) {
        console.error('Failed to fetch student count:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchCount();
  }, [classId]);

  if (loading) {
    return <span className="text-muted-foreground text-xs">加载中...</span>;
  }

  if (count === null) {
    return <span className="text-muted-foreground text-xs">-</span>;
  }

  return (
    <div className="flex items-center gap-1">
      <Users className="h-3 w-3 text-muted-foreground" />
      <span className="text-sm font-medium">{count}</span>
    </div>
  );
}
