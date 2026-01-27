'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Power, Download } from 'lucide-react';
import { classManager, healthRecordManager } from '@/storage/database';
import * as XLSX from 'xlsx';
import { useToast } from '@/components/ui/use-toast';

interface AutoExportRule {
  id: number;
  ruleName: string;
  year: number;
  classIds: string[];
  exportType: 'daily' | 'weekly' | 'monthly';
  exportFormat: 'xlsx' | 'pdf';
  enabled: boolean;
  createdAt: string;
}

export default function AutoExportPage() {
  const [rules, setRules] = useState<AutoExportRule[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    ruleName: '',
    year: new Date().getFullYear(),
    classIds: [] as string[],
    exportType: 'daily' as const,
    exportFormat: 'xlsx' as const,
  });
  const [classes, setClasses] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadRules();
    loadClasses();
  }, []);

  const loadRules = async () => {
    try {
      const response = await fetch('/api/auto-export/rules');
      const data = await response.json();
      if (data.success) {
        setRules(data.data);
      }
    } catch (error) {
      console.error('Failed to load rules:', error);
    }
  };

  const loadClasses = async () => {
    try {
      const allClasses = await classManager.getClasses();
      setClasses(allClasses.map(c => c.name));
    } catch (error) {
      console.error('Failed to load classes:', error);
    }
  };

  const handleSubmit = async () => {
    if (!formData.ruleName) {
      toast({
        variant: 'destructive',
        title: '请填写规则名称',
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auto-export/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '创建失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      setRules([...rules, data.data]);
      setIsDialogOpen(false);
      setFormData({
        ruleName: '',
        year: new Date().getFullYear(),
        classIds: [],
        exportType: 'daily',
        exportFormat: 'xlsx',
      });
      toast({
        title: '创建成功',
      });
    } catch (error) {
      console.error('Failed to create rule:', error);
      toast({
        variant: 'destructive',
        title: '创建失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该规则吗？')) {
      return;
    }

    try {
      const response = await fetch(`/api/auto-export/rules/${id}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '删除失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      setRules(rules.filter(r => r.id !== id));
      toast({
        title: '删除成功',
      });
    } catch (error) {
      console.error('Failed to delete rule:', error);
      toast({
        variant: 'destructive',
        title: '删除失败',
        description: '请稍后重试',
      });
    }
  };

  const handleToggleStatus = async (id: number, enabled: boolean) => {
    try {
      const response = await fetch(`/api/auto-export/rules/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !enabled }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        toast({
          variant: 'destructive',
          title: '更新失败',
          description: data.error || '请稍后重试',
        });
        return;
      }

      setRules(rules.map(r => r.id === id ? data.data : r));
      toast({
        title: '更新成功',
      });
    } catch (error) {
      console.error('Failed to update rule status:', error);
      toast({
        variant: 'destructive',
        title: '更新失败',
        description: '请稍后重试',
      });
    }
  };

  const handleManualExport = async (rule: AutoExportRule) => {
    setIsLoading(true);
    try {
      const allRecords = await healthRecordManager.getRecords();
      const filteredRecords = allRecords.filter(record => {
        if (rule.classIds.length === 0) return true;
        return rule.classIds.includes(record.classId);
      });

      const exportData = filteredRecords.map(record => ({
        日期: record.checkDate,
        时段: record.checkType === 'morning' ? '晨检' : record.checkType === 'noon' ? '午检' : '晚检',
        班级: record.classId,
        学生姓名: record.studentName,
        健康状态: record.healthStatus === 'normal' ? '正常' : record.healthStatus,
        备注: record.notes || '',
        记录人: record.recordedBy,
        记录时间: record.createdAt,
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '检查记录');
      XLSX.writeFile(workbook, `${rule.ruleName}_${new Date().toISOString().split('T')[0]}.xlsx`);

      toast({
        title: '导出成功',
        description: `已导出 ${filteredRecords.length} 条记录`,
      });
    } catch (error) {
      console.error('Failed to export:', error);
      toast({
        variant: 'destructive',
        title: '导出失败',
        description: '请稍后重试',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>自动导出规则管理</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  新建规则
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>创建自动导出规则</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="ruleName">规则名称 *</Label>
                    <Input
                      id="ruleName"
                      value={formData.ruleName}
                      onChange={(e) => setFormData({ ...formData, ruleName: e.target.value })}
                      placeholder="例如：每日导出一年级数据"
                    />
                  </div>
                  <div>
                    <Label htmlFor="year">年份 *</Label>
                    <Select 
                      value={formData.year.toString()}
                      onValueChange={(value) => setFormData({ ...formData, year: parseInt(value) })}
                    >
                      <SelectTrigger id="year">
                        <SelectValue placeholder="选择年份" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={String(new Date().getFullYear() - 1)}>
                          {new Date().getFullYear() - 1}
                        </SelectItem>
                        <SelectItem value={String(new Date().getFullYear())}>
                          {new Date().getFullYear()}
                        </SelectItem>
                        <SelectItem value={String(new Date().getFullYear() + 1)}>
                          {new Date().getFullYear() + 1}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>选择班级（可多选）</Label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {classes.map((cls) => (
                        <div key={cls} className="flex items-center space-x-2">
                          <Switch
                            id={`class-${cls}`}
                            checked={formData.classIds.includes(cls)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setFormData({ ...formData, classIds: [...formData.classIds, cls] });
                              } else {
                                setFormData({ ...formData, classIds: formData.classIds.filter(c => c !== cls) });
                              }
                            }}
                          />
                          <Label htmlFor={`class-${cls}`}>{cls}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="exportType">导出频率</Label>
                    <Select 
                      value={formData.exportType}
                      onValueChange={(value) => setFormData({ ...formData, exportType: value as 'daily' | 'weekly' | 'monthly' })}
                    >
                      <SelectTrigger id="exportType">
                        <SelectValue placeholder="选择频率" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">每日</SelectItem>
                        <SelectItem value="weekly">每周</SelectItem>
                        <SelectItem value="monthly">每月</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="exportFormat">导出格式</Label>
                    <Select 
                      value={formData.exportFormat}
                      onValueChange={(value) => setFormData({ ...formData, exportFormat: value as 'xlsx' | 'pdf' })}
                    >
                      <SelectTrigger id="exportFormat">
                        <SelectValue placeholder="选择格式" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="xlsx">Excel</SelectItem>
                        <SelectItem value="pdf">PDF</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleSubmit} disabled={isLoading} className="w-full">
                    {isLoading ? '创建中...' : '创建规则'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {rules.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              暂无自动导出规则，点击上方按钮创建
            </div>
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => (
                <div key={rule.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <h3 className="font-medium">{rule.ruleName}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs ${
                        rule.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {rule.enabled ? '已启用' : '已停用'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleManualExport(rule)}
                        disabled={isLoading}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        立即导出
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleToggleStatus(rule.id, rule.enabled)}
                      >
                        <Power className={`h-4 w-4 ${rule.enabled ? 'text-green-600' : 'text-gray-400'}`} />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(rule.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <p>{rule.year}年 | {rule.exportType === 'daily' ? '每日' : rule.exportType === 'weekly' ? '每周' : '每月'} | {rule.exportFormat.toUpperCase()}</p>
                    <p>班级：{rule.classIds.length > 0 ? rule.classIds.join(', ') : '全部班级'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
