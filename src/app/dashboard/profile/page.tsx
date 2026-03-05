'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { useAppStore } from '@/store/app';
import { apiGet, apiPut } from '@/lib/api';
import { User, Lock, Shield, Save, Camera } from 'lucide-react';

export default function ProfilePage() {
  const user = useAppStore((state) => state.user);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // 个人信息表单
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
  });

  // 密码修改表单
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const handleProfileSave = async () => {
    if (!profileData.name) {
      toast({
        variant: 'destructive',
        title: '请填写姓名',
      });
      return;
    }

    setSaving(true);
    try {
      const response = await apiPut('/api/users', {
        id: user?.id,
        ...profileData,
      });
      const data = await response.json();

      if (data.success) {
        toast({
          title: '保存成功',
        });
        // 更新本地用户信息
        const updatedUser = { ...user, ...data.data };
        useAppStore.getState().setUser(updatedUser);
      } else {
        toast({
          variant: 'destructive',
          title: '保存失败',
          description: data.error,
        });
      }
    } catch (error) {
      console.error('Save profile failed:', error);
      toast({
        variant: 'destructive',
        title: '保存失败',
        description: '请稍后重试',
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSave = async () => {
    // 验证密码
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast({
        variant: 'destructive',
        title: '请填写所有密码字段',
      });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast({
        variant: 'destructive',
        title: '新密码长度不能少于6位',
      });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        variant: 'destructive',
        title: '两次输入的密码不一致',
      });
      return;
    }

    setSaving(true);
    try {
      // 先验证当前密码
      const verifyResponse = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ password: passwordData.currentPassword }),
      });

      const verifyData = await verifyResponse.json();

      if (!verifyData.success) {
        toast({
          variant: 'destructive',
          title: '当前密码错误',
        });
        setSaving(false);
        return;
      }

      // 更新密码
      const response = await apiPut('/api/users', {
        id: user?.id,
        password: passwordData.newPassword,
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: '密码修改成功',
          description: '请使用新密码重新登录',
        });
        // 清空密码表单
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        toast({
          variant: 'destructive',
          title: '密码修改失败',
          description: data.error,
        });
      }
    } catch (error) {
      console.error('Change password failed:', error);
      toast({
        variant: 'destructive',
        title: '密码修改失败',
        description: '请稍后重试',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">加载中...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            个人信息
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="profile">基本信息</TabsTrigger>
              <TabsTrigger value="password">修改密码</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="space-y-6">
              {/* 用户信息卡片 */}
              <div className="space-y-4">
                <div className="flex items-center space-x-4 pb-4 border-b">
                  <div className="flex-1 space-y-1">
                    <h3 className="text-lg font-semibold">{user.name}</h3>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Shield className="h-4 w-4" />
                        <span>{user.role === 'doctor' ? '校医' : '班主任'}</span>
                      </div>
                      {user.role === 'teacher' && user.classId && (
                        <span>| 管理班级：{user.classId}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4">
                  <div>
                    <Label>用户名</Label>
                    <Input value={user.username} disabled className="bg-muted" />
                    <p className="text-xs text-muted-foreground mt-1">用户名不可修改</p>
                  </div>

                  <div>
                    <Label htmlFor="name">姓名 *</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                      placeholder="请输入姓名"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">手机号</Label>
                    <Input
                      id="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                      placeholder="请输入手机号"
                    />
                  </div>

                  <div>
                    <Label>角色</Label>
                    <Input
                      value={user.role === 'doctor' ? '校医' : '班主任'}
                      disabled
                      className="bg-muted"
                    />
                    <p className="text-xs text-muted-foreground mt-1">角色由系统管理员分配</p>
                  </div>

                  {user.role === 'teacher' && (
                    <div>
                      <Label>管理班级</Label>
                      <Input
                        value={user.classId || '未分配班级'}
                        disabled
                        className="bg-muted"
                      />
                      <p className="text-xs text-muted-foreground mt-1">班级由系统管理员分配</p>
                    </div>
                  )}

                  <div className="flex justify-end pt-4">
                    <Button onClick={handleProfileSave} disabled={saving}>
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? '保存中...' : '保存'}
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="password" className="space-y-6">
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <h4 className="font-semibold text-amber-900 mb-2 flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    安全提示
                  </h4>
                  <ul className="text-sm text-amber-800 space-y-1">
                    <li>• 密码长度不能少于6位</li>
                    <li>• 建议使用字母、数字和符号的组合</li>
                    <li>• 修改密码后需要重新登录</li>
                  </ul>
                </div>

                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="currentPassword">当前密码 *</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      placeholder="请输入当前密码"
                    />
                  </div>

                  <div>
                    <Label htmlFor="newPassword">新密码 *</Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      placeholder="请输入新密码（至少6位）"
                    />
                  </div>

                  <div>
                    <Label htmlFor="confirmPassword">确认新密码 *</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      placeholder="请再次输入新密码"
                    />
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button onClick={handlePasswordSave} disabled={saving}>
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? '修改中...' : '修改密码'}
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* 账号信息 */}
      <Card>
        <CardHeader>
          <CardTitle>账号信息</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 text-sm">
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">用户ID</span>
              <span className="font-mono">{user.id}</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">用户名</span>
              <span>{user.username}</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">角色</span>
              <span>{user.role === 'doctor' ? '校医' : '班主任'}</span>
            </div>
            <div className="flex justify-between py-2 border-b">
              <span className="text-muted-foreground">创建时间</span>
              <span>{user.createdAt ? new Date(user.createdAt).toLocaleString('zh-CN') : '未知'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">账号状态</span>
              <span className="text-green-600 font-medium">正常</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
