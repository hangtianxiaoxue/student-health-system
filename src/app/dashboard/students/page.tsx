'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { useAppStore } from '@/store/app';
import { apiGet, apiPost, apiPut, apiDelete } from '@/lib/api';
import { Users, Plus, Edit, Trash2, Save, Shield } from 'lucide-react';

export default function StudentManagePage() {
  const user = useAppStore((state) => state.user);
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    gender: '男',
    guardianName: '',
    guardianPhone1: '',
    guardianPhone2: '',
    address: '',
    classId: user?.role === 'teacher' ? user?.classId || '' : '',
  });

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  // 当班级筛选器改变时，重新加载学生列表
  useEffect(() => {
    if (user?.role === 'doctor' && classes.length > 0) {
      loadStudents();
    }
  }, [formData.classId, classes]);

  // 当页面获得焦点时自动刷新（从其他页面切换回来时）
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadStudents();
        loadClasses();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, formData.classId]);

  const loadClasses = async () => {
    try {
      const response = await apiGet('/api/classes');
      const data = await response.json();
      if (data.success) {
        setClasses(data.data);
      }
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const loadStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      
      // 根据用户角色筛选
      if (user?.role === 'teacher' && user.classId) {
        params.append('classId', user.classId);
      } else if (user?.role === 'doctor' && formData.classId && formData.classId !== 'all') {
        // 校医可以筛选特定班级，"all" 表示所有班级
        params.append('classId', formData.classId);
      }

      const response = await apiGet(`/api/students?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setStudents(data.data);
      }
    } catch (error) {
      console.error('Failed to load students:', error);
      toast({
        variant: 'destructive',
        title: '加载失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingStudent(null);
    setFormData({
      name: '',
      gender: '男',
      guardianName: '',
      guardianPhone1: '',
      guardianPhone2: '',
      address: '',
      classId: user?.role === 'teacher' ? user?.classId || '' : '',
    });
    setShowDialog(true);
  };

  const handleEdit = (student: any) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      gender: student.gender,
      guardianName: student.guardianName,
      guardianPhone1: student.guardianPhone1,
      guardianPhone2: student.guardianPhone2 || '',
      address: student.address,
      classId: student.classId,
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个学生吗？此操作不可撤销！')) {
      return;
    }

    try {
      const response = await apiDelete(`/api/students?id=${id}`);
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '删除成功',
        });
        await loadStudents();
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
    if (!formData.name || !formData.guardianName || !formData.guardianPhone1 || !formData.address) {
      toast({
        variant: 'destructive',
        title: '请填写所有必填字段',
      });
      return;
    }

    // 验证电话号码格式
    if (!/^\d{11}$/.test(formData.guardianPhone1)) {
      toast({
        variant: 'destructive',
        title: '监护人电话格式错误',
        description: '请输入11位数字',
      });
      return;
    }

    try {
      if (editingStudent) {
        // 更新学生
        const response = await apiPut(`/api/students/${editingStudent.id}`, formData);
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '更新成功',
          });
          setShowDialog(false);
          await loadStudents();
        } else {
          toast({
            variant: 'destructive',
            title: '更新失败',
            description: data.error,
          });
        }
      } else {
        // 创建学生
        const response = await apiPost('/api/students', formData);
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '添加成功',
          });
          setShowDialog(false);
          await loadStudents();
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
        title: '保存失败',
        description: '请稍后重试',
      });
    }
  };

  const getClassName = (classId: string) => {
    const classData = classes.find(c => c.id === classId);
    return classData?.name || classId;
  };

  return (
    <div className="space-y-6">
      {/* 权限说明卡片 */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            {user?.role === 'doctor' ? (
              <>
                <div className="flex-shrink-0">
                  <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <Shield className="h-4 w-4 text-blue-600" />
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-blue-900">校医权限</h4>
                  <ul className="text-sm text-blue-800 mt-2 space-y-1">
                    <li>• 可以查看所有班级的学生</li>
                    <li>• 可以创建任意班级的学生</li>
                    <li>• 可以修改学生的班级</li>
                    <li>• 可以删除任意班级的学生</li>
                  </ul>
                </div>
              </>
            ) : (
              <>
                <div className="flex-shrink-0">
                  <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Users className="h-4 w-4 text-green-600" />
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-green-900">班主任权限</h4>
                  <ul className="text-sm text-green-800 mt-2 space-y-1">
                    <li>• 只能查看本班的学生</li>
                    <li>• 只能创建本班的学生</li>
                    <li>• 可以修改本班学生的信息（但不能修改班级）</li>
                    <li>• 只能删除本班的学生</li>
                  </ul>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                学生管理
                <span className="text-sm font-normal text-muted-foreground">
                  ({students.length} 人)
                </span>
              </CardTitle>
              <Button onClick={handleAdd}>
                <Plus className="h-4 w-4 mr-2" />
                添加学生
              </Button>
            </div>

            {/* 班级筛选器 */}
            {user?.role === 'doctor' && (
              <div className="flex items-center gap-2">
                <Label>班级筛选：</Label>
                <Select
                  value={formData.classId}
                  onValueChange={(value) => setFormData({ ...formData, classId: value })}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="所有班级" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">所有班级</SelectItem>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {user?.role === 'teacher' && user.classId && (
              <div className="text-sm text-muted-foreground">
                当前班级：{getClassName(user.classId)}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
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
                    <th className="text-left p-3 font-medium">姓名</th>
                    <th className="text-left p-3 font-medium">性别</th>
                    <th className="text-left p-3 font-medium hidden md:table-cell">监护人</th>
                    <th className="text-left p-3 font-medium hidden md:table-cell">电话</th>
                    <th className="text-left p-3 font-medium hidden lg:table-cell">地址</th>
                    <th className="text-center p-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-b hover:bg-muted/50">
                      <td className="p-3">{getClassName(student.classId)}</td>
                      <td className="p-3 font-medium">{student.name}</td>
                      <td className="p-3">{student.gender}</td>
                      <td className="p-3 hidden md:table-cell">{student.guardianName}</td>
                      <td className="p-3 hidden md:table-cell">{student.guardianPhone1}</td>
                      <td className="p-3 hidden lg:table-cell max-w-xs truncate">
                        {student.address}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(student)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(student.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 添加/编辑学生对话框 */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingStudent ? '编辑学生' : '添加学生'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>姓名 *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入学生姓名"
                />
              </div>
              <div>
                <Label>性别 *</Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => setFormData({ ...formData, gender: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="男">男</SelectItem>
                    <SelectItem value="女">女</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>班级 *</Label>
              {user?.role === 'doctor' ? (
                // 校医可以选择任意班级
                <Select
                  value={formData.classId}
                  onValueChange={(value) => setFormData({ ...formData, classId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择班级" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((cls) => (
                      <SelectItem key={cls.id} value={cls.id}>
                        {cls.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                // 班主任只能看到本班，且不可修改
                <Input
                  value={getClassName(formData.classId)}
                  disabled
                  className="bg-muted"
                />
              )}
              {user?.role === 'teacher' && (
                <p className="text-xs text-muted-foreground mt-1">
                  班主任只能为本班创建和修改学生
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>监护人姓名 *</Label>
                <Input
                  value={formData.guardianName}
                  onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                  placeholder="请输入监护人姓名"
                />
              </div>
              <div>
                <Label>监护人电话 *</Label>
                <Input
                  value={formData.guardianPhone1}
                  onChange={(e) => setFormData({ ...formData, guardianPhone1: e.target.value })}
                  placeholder="请输入11位电话号码"
                  maxLength={11}
                />
              </div>
            </div>

            <div>
              <Label>备用电话（可选）</Label>
              <Input
                value={formData.guardianPhone2}
                onChange={(e) => setFormData({ ...formData, guardianPhone2: e.target.value })}
                placeholder="请输入备用电话号码"
                maxLength={11}
              />
            </div>

            <div>
              <Label>家庭住址 *</Label>
              <Input
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="请输入家庭住址"
              />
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
  );
}
