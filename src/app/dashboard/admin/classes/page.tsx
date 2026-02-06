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
import { Building2, Plus, Edit, Trash2, Save, Users, Search, AlertCircle, UserPlus, Eye, X } from 'lucide-react';

export default function AdminClassesPage() {
  const user = useAppStore((state) => state.user);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  
  // 学生管理相关状态
  const [showStudentDialog, setShowStudentDialog] = useState(false);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [showStudentForm, setShowStudentForm] = useState(false);
  
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    grade: '',
  });
  
  const [studentForm, setStudentForm] = useState({
    id: '',
    name: '',
    studentId: '',
    gender: '',
    guardianName: '',
    guardianPhone1: '',
    guardianPhone2: '',
    address: '',
  });
  
  const { toast } = useToast();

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

  // 学生管理相关函数
  const handleViewStudents = (classData: any) => {
    setSelectedClass(classData);
    setShowStudentDialog(true);
    loadStudents(classData.id);
  };

  const loadStudents = async (classId: string) => {
    setStudentsLoading(true);
    try {
      const response = await apiGet(`/api/students?classId=${classId}`);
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
      setStudentsLoading(false);
    }
  };

  const handleAddStudent = () => {
    setEditingStudent(null);
    setStudentForm({
      id: '',
      name: '',
      studentId: '',
      gender: '',
      guardianName: '',
      guardianPhone1: '',
      guardianPhone2: '',
      address: '',
    });
    setShowStudentForm(true);
  };

  const handleEditStudent = (student: any) => {
    setEditingStudent(student);
    setStudentForm({
      id: student.id,
      name: student.name,
      studentId: student.studentId || '',
      gender: student.gender || '',
      guardianName: student.guardianName || '',
      guardianPhone1: student.guardianPhone1 || '',
      guardianPhone2: student.guardianPhone2 || '',
      address: student.address || '',
    });
    setShowStudentForm(true);
  };

  const handleDeleteStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`确定要删除学生"${studentName}"吗？此操作不可撤销！`)) {
      return;
    }

    try {
      const response = await apiDelete(`/api/students?id=${studentId}`);
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '删除成功',
        });
        await loadStudents(selectedClass.id);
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

  const handleSaveStudent = async () => {
    // 验证必填字段
    if (!studentForm.name) {
      toast({
        variant: 'destructive',
        title: '请填写学生姓名',
      });
      return;
    }

    if (!studentForm.guardianName) {
      toast({
        variant: 'destructive',
        title: '请填写监护人姓名',
      });
      return;
    }

    if (!studentForm.guardianPhone1) {
      toast({
        variant: 'destructive',
        title: '请填写监护人电话',
      });
      return;
    }

    // 验证电话号码格式（11位数字）
    const phoneRegex = /^\d{11}$/;
    if (!phoneRegex.test(studentForm.guardianPhone1)) {
      toast({
        variant: 'destructive',
        title: '监护人电话必须是11位数字',
      });
      return;
    }

    if (studentForm.guardianPhone2 && !phoneRegex.test(studentForm.guardianPhone2)) {
      toast({
        variant: 'destructive',
        title: '备用电话必须是11位数字',
      });
      return;
    }

    if (!studentForm.address) {
      toast({
        variant: 'destructive',
        title: '请填写家庭住址',
      });
      return;
    }

    try {
      const studentData = {
        id: studentForm.id,
        name: studentForm.name,
        studentId: studentForm.studentId,
        gender: studentForm.gender,
        guardianName: studentForm.guardianName,
        guardianPhone1: studentForm.guardianPhone1,
        guardianPhone2: studentForm.guardianPhone2,
        address: studentForm.address,
        classId: selectedClass.id,
        className: selectedClass.name,
      };

      if (editingStudent) {
        // 更新学生
        const response = await apiPut('/api/students', {
          id: editingStudent.id,
          ...studentData,
        });
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '更新成功',
          });
          setShowStudentForm(false);
          await loadStudents(selectedClass.id);
        } else {
          toast({
            variant: 'destructive',
            title: '更新失败',
            description: data.error,
          });
        }
      } else {
        // 创建学生
        const response = await apiPost('/api/students', studentData);
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '添加成功',
          });
          setShowStudentForm(false);
          await loadStudents(selectedClass.id);
        } else {
          toast({
            variant: 'destructive',
            title: '添加失败',
            description: data.error,
          });
        }
      }
    } catch (error) {
      console.error('Save student failed:', error);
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
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewStudents(classData)}
                            title="查看学生"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            学生
                          </Button>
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

      {/* 学生管理对话框 */}
      <Dialog open={showStudentDialog} onOpenChange={setShowStudentDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              {selectedClass?.name} - 学生管理 ({students.length}人)
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-auto">
            {/* 学生操作栏 */}
            <div className="flex justify-between items-center mb-4 flex-shrink-0">
              <div className="text-sm text-muted-foreground">
                班级ID: {selectedClass?.id}
              </div>
              <Button onClick={handleAddStudent} size="sm">
                <UserPlus className="h-4 w-4 mr-2" />
                添加学生
              </Button>
            </div>

            {/* 学生表单 */}
            {showStudentForm && (
              <Card className="mb-4 flex-shrink-0">
                <CardHeader className="py-3">
                  <CardTitle className="text-base">
                    {editingStudent ? '编辑学生' : '添加学生'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="py-3">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="studentName">姓名 *</Label>
                        <Input
                          id="studentName"
                          value={studentForm.name}
                          onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                          placeholder="请输入学生姓名"
                        />
                      </div>
                      <div>
                        <Label htmlFor="studentId">学号</Label>
                        <Input
                          id="studentId"
                          value={studentForm.studentId}
                          onChange={(e) => setStudentForm({ ...studentForm, studentId: e.target.value })}
                          placeholder="请输入学号"
                        />
                      </div>
                      <div>
                        <Label htmlFor="gender">性别</Label>
                        <Select
                          value={studentForm.gender}
                          onValueChange={(value) => setStudentForm({ ...studentForm, gender: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="选择性别" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="未填写">未知</SelectItem>
                            <SelectItem value="男">男</SelectItem>
                            <SelectItem value="女">女</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="guardianName">监护人姓名 *</Label>
                        <Input
                          id="guardianName"
                          value={studentForm.guardianName}
                          onChange={(e) => setStudentForm({ ...studentForm, guardianName: e.target.value })}
                          placeholder="请输入监护人姓名"
                        />
                      </div>
                      <div>
                        <Label htmlFor="guardianPhone1">监护人电话 *</Label>
                        <Input
                          id="guardianPhone1"
                          value={studentForm.guardianPhone1}
                          onChange={(e) => setStudentForm({ ...studentForm, guardianPhone1: e.target.value })}
                          placeholder="请输入11位电话号码"
                          maxLength={11}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="guardianPhone2">备用电话（可选）</Label>
                        <Input
                          id="guardianPhone2"
                          value={studentForm.guardianPhone2}
                          onChange={(e) => setStudentForm({ ...studentForm, guardianPhone2: e.target.value })}
                          placeholder="请输入备用电话号码"
                          maxLength={11}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="address">家庭住址 *</Label>
                      <Input
                        id="address"
                        value={studentForm.address}
                        onChange={(e) => setStudentForm({ ...studentForm, address: e.target.value })}
                        placeholder="请输入家庭住址"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setShowStudentForm(false)}>
                      <X className="h-4 w-4 mr-1" />
                      取消
                    </Button>
                    <Button onClick={handleSaveStudent}>
                      <Save className="h-4 w-4 mr-1" />
                      保存
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 学生列表 */}
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>姓名</TableHead>
                    <TableHead>学号</TableHead>
                    <TableHead>性别</TableHead>
                    <TableHead>监护人</TableHead>
                    <TableHead>监护人电话</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentsLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8">
                        加载中...
                      </TableCell>
                    </TableRow>
                  ) : students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        暂无学生数据
                      </TableCell>
                    </TableRow>
                  ) : (
                    students.map((student) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.name}</TableCell>
                        <TableCell>{student.studentId || '-'}</TableCell>
                        <TableCell>{student.gender || '-'}</TableCell>
                        <TableCell>{student.guardianName || '-'}</TableCell>
                        <TableCell>{student.guardianPhone1 || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditStudent(student)}
                              title="编辑"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteStudent(student.id, student.name)}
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
          </div>
        </DialogContent>
      </Dialog>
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
