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
import { Users, Plus, Edit, Trash2, Save, Shield, User, Search } from 'lucide-react';

export default function AdminUsersPage() {
  const user = useAppStore((state) => state.user);
  const [users, setUsers] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'teacher',
    classId: '',
    phone: '',
    isActive: true,
  });

  useEffect(() => {
    loadUsers();
    loadClasses();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== 'all') {
        params.append('role', roleFilter);
      }
      
      const response = await apiGet(`/api/users?${params}`);
      const data = await response.json();
      
      if (data.success) {
        let filteredUsers = data.data;
        
        // 搜索过滤
        if (searchKeyword) {
          filteredUsers = filteredUsers.filter((u: any) =>
            u.name.includes(searchKeyword) ||
            u.username.includes(searchKeyword) ||
            u.phone?.includes(searchKeyword)
          );
        }
        
        setUsers(filteredUsers);
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      toast({
        variant: 'destructive',
        title: '加载失败',
        description: '请稍后重试',
      });
    } finally {
      setLoading(false);
    }
  };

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

  const handleAdd = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'teacher',
      classId: '',
      phone: '',
      isActive: true,
    });
    setShowDialog(true);
  };

  const handleEdit = (userData: any) => {
    setEditingUser(userData);
    setFormData({
      username: userData.username,
      password: '', // 不返回密码，编辑时不填写则不修改
      name: userData.name,
      role: userData.role,
      classId: userData.classId || '',
      phone: userData.phone || '',
      isActive: userData.isActive,
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定要删除用户"${name}"吗？此操作不可撤销！`)) {
      return;
    }

    try {
      const response = await apiDelete(`/api/users?id=${id}`);
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: '删除成功',
        });
        await loadUsers();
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
    if (!formData.username || !formData.name || !formData.role) {
      toast({
        variant: 'destructive',
        title: '请填写所有必填字段',
      });
      return;
    }

    // 创建用户时需要密码
    if (!editingUser && !formData.password) {
      toast({
        variant: 'destructive',
        title: '请设置密码',
      });
      return;
    }

    // 如果是班主任，需要选择班级
    if (formData.role === 'teacher' && !formData.classId) {
      toast({
        variant: 'destructive',
        title: '班主任必须选择班级',
      });
      return;
    }

    try {
      if (editingUser) {
        // 更新用户
        const response = await apiPut('/api/users', {
          id: editingUser.id,
          ...formData,
        });
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '更新成功',
          });
          setShowDialog(false);
          await loadUsers();
        } else {
          toast({
            variant: 'destructive',
            title: '更新失败',
            description: data.error,
          });
        }
      } else {
        // 创建用户
        const response = await apiPost('/api/users', formData);
        const data = await response.json();
        
        if (data.success) {
          toast({
            title: '添加成功',
          });
          setShowDialog(false);
          await loadUsers();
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

  const getRoleBadge = (role: string) => {
    if (role === 'doctor') {
      return <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">校医</span>;
    }
    return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">班主任</span>;
  };

  const getStatusBadge = (isActive: boolean) => {
    if (isActive) {
      return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">启用</span>;
    }
    return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">禁用</span>;
  };

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId);
    return cls?.name || classId;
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
            <Users className="w-5 h-5" />
            用户管理
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* 搜索和筛选 */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索用户名、姓名、手机号..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="选择角色" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">所有角色</SelectItem>
                <SelectItem value="doctor">校医</SelectItem>
                <SelectItem value="teacher">班主任</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={loadUsers} variant="outline">
              搜索
            </Button>
          </div>

          {/* 操作按钮 */}
          <div className="mb-6">
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
              <DialogTrigger asChild>
                <Button onClick={handleAdd}>
                  <Plus className="h-4 w-4 mr-2" />
                  添加用户
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{editingUser ? '编辑用户' : '添加用户'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label htmlFor="username">用户名 *</Label>
                    <Input
                      id="username"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      disabled={!!editingUser} // 编辑时不允许修改用户名
                      placeholder="输入用户名"
                    />
                  </div>
                  <div>
                    <Label htmlFor="password">密码 {!editingUser && '*'}</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder={editingUser ? '留空则不修改密码' : '输入密码'}
                    />
                  </div>
                  <div>
                    <Label htmlFor="name">姓名 *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="输入姓名"
                    />
                  </div>
                  <div>
                    <Label htmlFor="role">角色 *</Label>
                    <Select
                      value={formData.role}
                      onValueChange={(value) => setFormData({ ...formData, role: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="选择角色" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="doctor">校医</SelectItem>
                        <SelectItem value="teacher">班主任</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {formData.role === 'teacher' && (
                    <div>
                      <Label htmlFor="classId">班级 *</Label>
                      <Select
                        value={formData.classId}
                        onValueChange={(value) => setFormData({ ...formData, classId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="选择班级" />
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
                  )}
                  <div>
                    <Label htmlFor="phone">手机号</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="输入手机号"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="h-4 w-4"
                    />
                    <Label htmlFor="isActive" className="cursor-pointer">
                      启用账号
                    </Label>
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

          {/* 用户列表 */}
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>用户名</TableHead>
                  <TableHead>姓名</TableHead>
                  <TableHead>角色</TableHead>
                  <TableHead>班级</TableHead>
                  <TableHead>手机号</TableHead>
                  <TableHead>状态</TableHead>
                  <TableHead className="text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      暂无用户数据
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((userData) => (
                    <TableRow key={userData.id}>
                      <TableCell className="font-medium">{userData.username}</TableCell>
                      <TableCell>{userData.name}</TableCell>
                      <TableCell>{getRoleBadge(userData.role)}</TableCell>
                      <TableCell>
                        {userData.role === 'teacher' && userData.classId ? (
                          getClassName(userData.classId)
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{userData.phone || '-'}</TableCell>
                      <TableCell>{getStatusBadge(userData.isActive)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(userData)}
                            title="编辑"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(userData.id, userData.name)}
                            title="删除"
                            disabled={
                              userData.id === user?.id || // 不能删除自己
                              (userData.role === 'doctor' && userData.id !== user?.id) // 不能删除其他校医
                            }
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
