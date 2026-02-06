'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAppStore } from '@/store/app';
import { Users, Plus, CheckCircle2, AlertCircle, Loader2, Edit } from 'lucide-react';
import { apiGet, apiPost } from '@/lib/api';

interface Teacher {
  name: string;
  phone: string;
  className: string;
  classId: string;
}

export default function AdminTeachersPage() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [result, setResult] = useState<{ created: number; failed: number; results: any[]; errors: string[] } | null>(null);
  
  // 编辑相关状态
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editClassId, setEditClassId] = useState('');
  const [saving, setSaving] = useState(false);
  const [allClasses, setAllClasses] = useState<Array<{ id: string; name: string }>>([]);

  // 检查用户是否已登录
  useEffect(() => {
    if (!user) {
      router.replace('/login');
    } else if (user.role !== 'doctor') {
      router.replace('/dashboard');
    }
  }, [user, router]);

  // 如果用户未登录或不是校医，不渲染内容
  if (!user || user.role !== 'doctor') {
    return null;
  }

  const extractTeachers = async () => {
    setLoading(true);
    setResult(null);
    try {
      const response = await apiGet('/api/admin/extract-teachers');
      const data = await response.json();

      if (data.success) {
        if (data.data.length === 0) {
          alert('未找到班主任信息！请确保学生数据中包含班主任姓名和电话。');
        }

        // 按年级排序：从低年级到高年级
        const sortedTeachers = data.data.sort((a: Teacher, b: Teacher) => {
          // 提取年级数字
          const getGradeNumber = (className: string): number => {
            // 匹配 "一年级"、"二年级"、"三年级" 等
            const gradeMap: Record<string, number> = {
              '一年级': 1,
              '二年级': 2,
              '三年级': 3,
              '四年级': 4,
              '五年级': 5,
              '六年级': 6,
              '七年级': 7,
              '八年级': 8,
              '九年级': 9,
              '高一': 10,
              '高二': 11,
              '高三': 12,
            };

            for (const [gradeName, gradeNum] of Object.entries(gradeMap)) {
              if (className.includes(gradeName)) {
                return gradeNum;
              }
            }

            // 如果匹配不到，尝试从班级名称中提取数字（例如 "1班"）
            const match = className.match(/(\d+)班/);
            return match ? parseInt(match[1]) : 0;
          };

          const gradeA = getGradeNumber(a.className);
          const gradeB = getGradeNumber(b.className);

          // 先按年级排序
          if (gradeA !== gradeB) {
            return gradeA - gradeB;
          }

          // 年级相同则按班号排序
          const getClassNumber = (className: string): number => {
            const match = className.match(/(\d+)班$/);
            return match ? parseInt(match[1]) : 0;
          };

          const classNumA = getClassNumber(a.className);
          const classNumB = getClassNumber(b.className);
          return classNumA - classNumB;
        });

        setTeachers(sortedTeachers);
      } else {
        alert('提取失败：' + (data.error || '请稍后重试'));
      }
    } catch (error) {
      console.error('Extract teachers error:', error);
      alert('提取失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const createTeachers = async () => {
    if (teachers.length === 0) {
      alert('请先提取班主任信息');
      return;
    }

    setCreating(true);
    setResult(null);
    try {
      const response = await apiPost('/api/admin/create-teachers', { teachers });
      const data = await response.json();
      
      if (data.success) {
        setResult(data);
        alert(`成功创建 ${data.created} 个班主任账号，失败 ${data.failed} 个`);
      } else {
        alert('创建失败：' + (data.error || '请稍后重试'));
      }
    } catch (error) {
      console.error('Create teachers error:', error);
      alert('创建失败，请稍后重试');
    } finally {
      setCreating(false);
    }
  };

  const fixClassIds = async () => {
    if (!confirm('确定要修复学生班级ID吗？此操作将把所有学生的班级名称转换为正确的班级ID。')) {
      return;
    }

    setFixing(true);
    try {
      const response = await apiPost('/api/admin/fix-class-ids');
      const data = await response.json();
      
      if (data.success) {
        alert(`修复完成！共修复 ${data.fixedCount} 条学生数据`);
        if (data.errors && data.errors.length > 0) {
          console.error('修复错误:', data.errors);
        }
      } else {
        alert('修复失败：' + (data.error || '请稍后重试'));
      }
    } catch (error) {
      console.error('Fix class IDs error:', error);
      alert('修复失败，请稍后重试');
    } finally {
      setFixing(false);
    }
  };

  const openEditDialog = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setEditName(teacher.name);
    setEditPhone(teacher.phone);
    setEditClassId(teacher.classId);
    setEditDialogOpen(true);
  };

  // 加载班级列表
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const response = await fetch('/api/classes');
        const data = await response.json();
        if (data.success) {
          setAllClasses(data.data || []);
        }
      } catch (error) {
        console.error('Load classes error:', error);
      }
    };
    loadClasses();
  }, []);

  const saveTeacher = async () => {
    if (!editingTeacher) return;

    if (!editName.trim() || !editPhone.trim() || !editClassId) {
      alert('请填写完整信息');
      return;
    }

    setSaving(true);
    try {
      // 查找选择的班级
      const targetClass = allClasses.find(c => c.id === editClassId);

      if (!targetClass) {
        alert('班级不存在');
        setSaving(false);
        return;
      }

      const response = await apiPost('/api/admin/update-teacher', {
        oldName: editingTeacher.name,
        oldPhone: editingTeacher.phone,
        oldClassId: editingTeacher.classId,
        newInfo: {
          name: editName.trim(),
          phone: editPhone.trim(),
          className: targetClass.name,
          classId: targetClass.id,
        },
      });
      const data = await response.json();

      if (data.success) {
        alert('修改成功');
        setEditDialogOpen(false);
        // 重新加载班主任信息
        await extractTeachers();
      } else {
        alert('修改失败：' + (data.error || '请稍后重试'));
      }
    } catch (error) {
      console.error('Update teacher error:', error);
      alert('修改失败，请稍后重试');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            班主任账号管理
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="font-semibold text-blue-900 mb-2">操作说明</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>1. 点击"提取班主任信息"从已导入的学生数据中提取所有班主任信息</li>
                <li>2. 查看提取的班主任列表，确认信息无误</li>
                <li>3. 点击"批量创建班主任账号"自动创建所有班主任账号</li>
                <li>4. 班主任登录账号为姓名，密码为手机号后六位</li>
              </ul>
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button onClick={extractTeachers} disabled={loading || creating || fixing}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    提取中...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    提取班主任信息
                  </>
                )}
              </Button>
              <Button 
                onClick={createTeachers} 
                disabled={teachers.length === 0 || creating || fixing}
                title={teachers.length === 0 ? '请先提取班主任信息' : ''}
                variant="default"
              >
                {creating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    创建中...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    批量创建班主任账号 ({teachers.length})
                  </>
                )}
              </Button>
              <Button 
                onClick={fixClassIds} 
                disabled={fixing || loading || creating}
                variant="outline"
              >
                {fixing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    修复中...
                  </>
                ) : (
                  <>
                    修复学生班级ID
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {teachers.length === 0 && !loading && (
        <Card>
          <CardHeader>
            <CardTitle>班主任信息列表</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 text-muted-foreground space-y-2">
              <p>暂无班主任信息，请先点击"提取班主任信息"按钮</p>
              <p className="text-sm text-muted-foreground/70">
                注意：班主任信息从学生数据中提取，请确保学生数据中包含班主任姓名和电话
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {teachers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              班主任信息列表 ({teachers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-medium">序号</th>
                    <th className="text-left p-3 font-medium">姓名</th>
                    <th className="text-left p-3 font-medium">电话</th>
                    <th className="text-left p-3 font-medium">班级</th>
                    <th className="text-left p-3 font-medium">初始密码</th>
                    <th className="text-center p-3 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher, index) => (
                    <tr key={index} className="border-b hover:bg-muted/50">
                      <td className="p-3">{index + 1}</td>
                      <td className="p-3 font-medium">{teacher.name}</td>
                      <td className="p-3">{teacher.phone}</td>
                      <td className="p-3">{teacher.className}</td>
                      <td className="p-3 text-sm text-muted-foreground">
                        {teacher.phone.slice(-6)}
                      </td>
                      <td className="p-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(teacher)}
                          disabled={creating || fixing || loading}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>创建结果</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <span className="font-semibold text-green-900">成功</span>
                  </div>
                  <p className="text-2xl font-bold text-green-700 mt-2">{result.created}</p>
                </div>
                <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <span className="font-semibold text-red-900">失败</span>
                  </div>
                  <p className="text-2xl font-bold text-red-700 mt-2">{result.failed}</p>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                  <h4 className="font-semibold text-yellow-900 mb-2">错误详情</h4>
                  <ul className="text-sm text-yellow-800 space-y-1">
                    {result.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 编辑班主任对话框 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>修改班主任信息</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">姓名</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="请输入姓名"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">电话</Label>
              <Input
                id="edit-phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="请输入电话"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-class">班级</Label>
              <Select value={editClassId} onValueChange={setEditClassId}>
                <SelectTrigger id="edit-class">
                  <SelectValue placeholder="请选择班级" />
                </SelectTrigger>
                <SelectContent>
                  {allClasses.map((cls) => (
                    <SelectItem key={cls.id} value={cls.id}>
                      {cls.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} disabled={saving}>
              取消
            </Button>
            <Button onClick={saveTeacher} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  保存中...
                </>
              ) : (
                '保存'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
