'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2, Power, CalendarIcon, X, CheckCircle2, Play, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface AutoFillRule {
  id?: string;
  name: string;
  year: number;
  classIds: string[];
  morningTime: string;
  noonTime: string;
  eveningTime: string;
  dates: Date[];
  status: 'active' | 'inactive';
}

export default function AutoFillPage() {
  const [rules, setRules] = useState<AutoFillRule[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newRule, setNewRule] = useState<AutoFillRule>({
    name: '',
    year: new Date().getFullYear(),
    classIds: [],
    morningTime: '08:00',
    noonTime: '12:00',
    eveningTime: '16:30',
    dates: [],
    status: 'active',
  });
  const [classes, setClasses] = useState<Array<{ id: string; name: string; studentCount?: number }>>([]);
  const [triggering, setTriggering] = useState(false);
  const [ruleStudentCounts, setRuleStudentCounts] = useState<Record<string, number>>({});
  const [loadingStudentCounts, setLoadingStudentCounts] = useState(false);
  const [triggerDate, setTriggerDate] = useState<Date>(new Date());  // 触发填充的日期

  // 获取规则的日期范围
  const getRuleDateRange = (dates: Date[]) => {
    if (!dates || dates.length === 0) return { start: '-', end: '-', count: 0 };
    const sortedDates = dates.map(d => new Date(d)).sort((a, b) => a.getTime() - b.getTime());
    return {
      start: format(sortedDates[0], 'yyyy-MM-dd'),
      end: format(sortedDates[sortedDates.length - 1], 'yyyy-MM-dd'),
      count: dates.length,
    };
  };

  // 检查触发日期是否在规则日期范围内
  const isDateInRule = (dates: Date[], targetDate: Date) => {
    const dateStr = format(targetDate, 'yyyy-MM-dd');
    return dates.some(d => format(d, 'yyyy-MM-dd') === dateStr);
  };

  useEffect(() => {
    loadRules();
    loadClasses();
  }, []);

  // 加载规则的学生数量
  useEffect(() => {
    const loadRuleStudentCounts = async () => {
      if (rules.length === 0) {
        setRuleStudentCounts({});
        return;
      }

      setLoadingStudentCounts(true);

      try {
        const counts: Record<string, number> = {};

        // 并行加载所有规则的学生数量
        const promises = rules.map(async (rule) => {
          if (!rule.id || rule.classIds.length === 0) {
            return { ruleId: rule.id, count: 0 };
          }

          try {
            // 并行加载所有班级的学生数量
            const classPromises = rule.classIds.map(async (classId) => {
              const response = await fetch(`/api/students?classId=${classId}&skipPermissionCheck=true`);
              const data = await response.json();
              return data.success ? data.data.length : 0;
            });

            const classCounts = await Promise.all(classPromises);
            const total = classCounts.reduce((sum, count) => sum + count, 0);

            return { ruleId: rule.id, count: total };
          } catch (error) {
            console.error(`Failed to load student count for rule ${rule.id}:`, error);
            return { ruleId: rule.id, count: 0 };
          }
        });

        const results = await Promise.all(promises);

        // 更新状态
        results.forEach(({ ruleId, count }) => {
          if (ruleId) {
            counts[ruleId] = count;
          }
        });

        setRuleStudentCounts(counts);
      } catch (error) {
        console.error('Failed to load rule student counts:', error);
      } finally {
        setLoadingStudentCounts(false);
      }
    };

    loadRuleStudentCounts();
  }, [rules]);

  const loadClasses = async () => {
    try {
      const response = await fetch('/api/classes');
      const data = await response.json();
      if (data.success) {
        // 获取每个班级的学生数量
        const classesWithCount = await Promise.all(
          data.data.map(async (cls: { id: string; name: string }) => {
            try {
              const studentResponse = await fetch(`/api/students?classId=${cls.id}&skipPermissionCheck=true`);
              const studentData = await studentResponse.json();
              return {
                ...cls,
                studentCount: studentData.success ? studentData.data.length : 0,
              };
            } catch (error) {
              return {
                ...cls,
                studentCount: 0,
              };
            }
          })
        );
        setClasses(classesWithCount);
      }
    } catch (error) {
      console.error('Load classes error:', error);
    }
  };

  const handleCreateRule = async () => {
    if (!newRule.name || newRule.classIds.length === 0 || newRule.dates.length === 0) {
      toast.error('请填写完整的规则信息');
      return;
    }

    try {
      const response = await fetch('/api/auto-fill/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newRule.name,
          year: newRule.year,
          classIds: newRule.classIds,
          morningTime: newRule.morningTime,
          noonTime: newRule.noonTime,
          eveningTime: newRule.eveningTime,
          dates: newRule.dates,
          status: newRule.status,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('规则创建成功');
        setShowCreateDialog(false);
        setNewRule({
          name: '',
          year: new Date().getFullYear(),
          classIds: [],
          morningTime: '08:00',
          noonTime: '12:00',
          eveningTime: '16:30',
          dates: [],
          status: 'active',
        });
        // 重新加载规则
        loadRules();
      } else {
        toast.error(data.error || '创建失败');
      }
    } catch (error) {
      console.error('Create rule error:', error);
      toast.error('创建失败，请稍后重试');
    }
  };

  const handleToggleStatus = async (ruleId: string, currentStatus: string) => {
    try {
      const response = await fetch(`/api/auto-fill/rules/${ruleId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: currentStatus === 'active' ? 'inactive' : 'active',
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('规则状态已更新');
        loadRules();
      } else {
        toast.error(data.error || '更新失败');
      }
    } catch (error) {
      console.error('Toggle status error:', error);
      toast.error('更新失败，请稍后重试');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!confirm('确定要删除此规则吗？')) {
      return;
    }

    try {
      const response = await fetch(`/api/auto-fill/rules/${ruleId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success('规则已删除');
        loadRules();
      } else {
        toast.error(data.error || '删除失败');
      }
    } catch (error) {
      console.error('Delete rule error:', error);
      toast.error('删除失败，请稍后重试');
    }
  };

  const loadRules = async () => {
    try {
      const response = await fetch('/api/auto-fill/rules');
      const data = await response.json();
      if (data.success) {
        setRules(data.data || []);
      } else {
        setRules([]);
      }
    } catch (error) {
      console.error('Load rules error:', error);
      setRules([]);
    }
  };

  const handleTriggerFill = async (ruleId: string, checkType: 'morning' | 'noon' | 'evening') => {
    if (!confirm(`确定要立即执行自动填充吗？\n\n日期：${format(triggerDate, 'yyyy-MM-dd')}\n类型：${checkType}`)) {
      return;
    }

    setTriggering(true);
    try {
      const dateStr = format(triggerDate, 'yyyy-MM-dd');

      const response = await fetch('/api/auto-fill/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ruleId,
          checkType,
          date: dateStr,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`触发完成：${data.message}`);

        // 检查是否有错误结果
        if (data.results && data.results.length > 0) {
          data.results.forEach((result: any) => {
            if (result.error === '日期不匹配') {
              // 日期不匹配错误
              const dateRange = result.ruleDates && result.ruleDates.length > 0
                ? `${result.ruleDates[0]} 至 ${result.ruleDates[result.ruleDates.length - 1]}`
                : '未配置';
              toast.error(`规则 "${result.ruleName}": 日期不匹配`, {
                description: `规则日期范围：${dateRange}，目标日期：${result.targetDate}`,
                duration: 8000,
              });
            } else if (result.studentCount === 0) {
              // 没有学生
              toast.error(`规则 "${result.ruleName}": ${result.message}`, {
                description: result.hint || '',
                duration: 8000,
              });
            } else if (result.total > 0 && (result.success > 0 || result.updated > 0)) {
              // 正常执行，显示成功信息
              toast.success(`规则 "${result.ruleName}": ${result.message}`);
            }
          });
        }

        // 检查是否没有数据被处理
        if (data.totalProcessed === 0) {
          toast.warning('没有数据被填充', {
            description: '可能原因：规则日期不匹配、班级没有学生或规则未启用',
            duration: 6000,
          });
        }
      } else {
        toast.error(data.error || '触发失败');
      }
    } catch (error) {
      console.error('Trigger fill error:', error);
      toast.error('触发失败，请稍后重试');
    } finally {
      setTriggering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 说明卡片 */}
      <Card>
        <CardContent className="p-6 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">定时任务说明</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 系统会自动根据规则配置的时间（晨检/午检/晚检）执行自动填充</li>
            <li>• 定时任务在系统概览页面加载时自动启动</li>
            <li>• 每分钟检查一次是否有规则需要执行（时间误差±5分钟内）</li>
            <li>• 可以点击每个时间旁的播放按钮手动触发填充</li>
            <li>• 自动填充只会覆盖之前自动填充的记录，不会覆盖手动填写的记录</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>自动填充规则</CardTitle>
        </CardHeader>
        <CardContent>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                创建新规则
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>创建自动填充规则</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {/* 规则名称 */}
                <div className="space-y-2">
                  <Label>规则名称 *</Label>
                  <Input
                    value={newRule.name}
                    onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                    placeholder="例如：2024年春季学期自动填充"
                  />
                </div>

                {/* 年份 */}
                <div className="space-y-2">
                  <Label>年份 *</Label>
                  <Input
                    type="number"
                    value={newRule.year}
                    onChange={(e) => setNewRule({ ...newRule, year: parseInt(e.target.value) })}
                  />
                </div>

                {/* 选择班级 */}
                <div className="space-y-2">
                  <Label>选择班级 *</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                    {classes.map((cls) => (
                      <div key={cls.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`class-${cls.id}`}
                          checked={newRule.classIds.includes(cls.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setNewRule({
                                ...newRule,
                                classIds: [...newRule.classIds, cls.id],
                              });
                            } else {
                              setNewRule({
                                ...newRule,
                                classIds: newRule.classIds.filter(id => id !== cls.id),
                              });
                            }
                          }}
                          disabled={cls.studentCount === 0}
                        />
                        <Label htmlFor={`class-${cls.id}`} className="text-sm flex-1">
                          <div className="flex justify-between items-center">
                            <span className={cls.studentCount === 0 ? 'text-muted-foreground' : ''}>
                              {cls.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {cls.studentCount !== undefined ? `${cls.studentCount}人` : '-'}
                            </span>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setNewRule({ ...newRule, classIds: classes.map((c) => c.id) })}
                    >
                      全选
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setNewRule({ ...newRule, classIds: [] })}
                    >
                      清空
                    </Button>
                  </div>
                </div>

                {/* 填充时段 */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>晨检时段</Label>
                    <Input
                      type="time"
                      value={newRule.morningTime}
                      onChange={(e) => setNewRule({ ...newRule, morningTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>午检时段</Label>
                    <Input
                      type="time"
                      value={newRule.noonTime}
                      onChange={(e) => setNewRule({ ...newRule, noonTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>晚检时段</Label>
                    <Input
                      type="time"
                      value={newRule.eveningTime}
                      onChange={(e) => setNewRule({ ...newRule, eveningTime: e.target.value })}
                    />
                  </div>
                </div>

                {/* 选择日期 */}
                <div className="space-y-2">
                  <Label>选择日期 ({newRule.dates.length} 天已选) *</Label>
                  <div className="flex gap-2 mb-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm">
                          <CalendarIcon className="h-4 w-4 mr-2" />
                          添加日期
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="multiple"
                          selected={newRule.dates}
                          onSelect={(dates) => {
                            if (dates) {
                              setNewRule({ ...newRule, dates: dates as Date[] });
                            }
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const year = newRule.year;
                        const startDate = new Date(year, 0, 1);
                        const endDate = new Date(year, 11, 31);
                        const allDates: Date[] = [];
                        const current = new Date(startDate);
                        while (current <= endDate) {
                          const dayOfWeek = current.getDay();
                          if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                            allDates.push(new Date(current));
                          }
                          current.setDate(current.getDate() + 1);
                        }
                        setNewRule({ ...newRule, dates: allDates });
                      }}
                    >
                      选择所有工作日
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const year = newRule.year;
                        const month = new Date().getMonth();
                        const startDate = new Date(year, month, 1);
                        const endDate = new Date(year, month + 1, 0);
                        const allDates: Date[] = [];
                        const current = new Date(startDate);
                        while (current <= endDate) {
                          allDates.push(new Date(current));
                          current.setDate(current.getDate() + 1);
                        }
                        setNewRule({ ...newRule, dates: allDates });
                      }}
                    >
                      选择当月
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setNewRule({ ...newRule, dates: [] })}
                    >
                      清除选择
                    </Button>
                  </div>
                  {newRule.dates.length > 0 && (
                    <div className="max-h-40 overflow-y-auto border rounded-md p-2">
                      <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-1">
                        {newRule.dates.map((date, index) => (
                          <div
                            key={index}
                            className="text-xs bg-muted rounded px-2 py-1 flex items-center justify-between"
                          >
                            <span>{format(date, 'MM-dd')}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNewRule({
                                  ...newRule,
                                  dates: newRule.dates.filter((_, i) => i !== index),
                                });
                              }}
                              className="ml-1 hover:text-red-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                    取消
                  </Button>
                  <Button onClick={handleCreateRule}>保存规则</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* 规则列表 */}
      {rules.length > 0 && (
        <Card>
          <CardContent className="p-6">
            {/* 日期选择器 */}
            <div className="mb-6 flex items-center gap-4">
              <Label className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                手动触发日期：
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    {format(triggerDate, 'yyyy-MM-dd')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={triggerDate}
                    onSelect={(date) => {
                      if (date) {
                        setTriggerDate(date);
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <p className="text-sm text-muted-foreground">
                点击下方的播放按钮将填充此日期的数据
              </p>
            </div>

            <div className="space-y-4">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-semibold">{rule.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {rule.year}年 · {rule.classIds.length}个班级 · {rule.dates.length}天 · 约 {loadingStudentCounts ? '加载中...' : (ruleStudentCounts[rule.id!] || 0)}名学生
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        日期范围：{getRuleDateRange(rule.dates).start} 至 {getRuleDateRange(rule.dates).end}
                      </p>
                      {!loadingStudentCounts && (ruleStudentCounts[rule.id!] || 0) === 0 && rule.classIds.length > 0 && (
                        <p className="text-xs text-yellow-600 mt-1">
                          ⚠️ 该规则关联的班级没有学生
                        </p>
                      )}
                      {rule.status === 'active' && !isDateInRule(rule.dates, triggerDate) && (
                        <p className="text-xs text-orange-600 mt-1">
                          ⚠️ 当前选择的日期 {format(triggerDate, 'yyyy-MM-dd')} 不在规则日期范围内
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.status === 'active'}
                        onCheckedChange={() => handleToggleStatus(rule.id!, rule.status)}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRule(rule.id!)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-muted-foreground">晨检:</span>
                        <span className="ml-2">{rule.morningTime}</span>
                      </div>
                      {rule.status === 'active' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTriggerFill(rule.id!, 'morning')}
                          disabled={triggering}
                          title={`填充 ${format(triggerDate, 'yyyy-MM-dd')} 的晨检数据`}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-muted-foreground">午检:</span>
                        <span className="ml-2">{rule.noonTime}</span>
                      </div>
                      {rule.status === 'active' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTriggerFill(rule.id!, 'noon')}
                          disabled={triggering}
                          title={`填充 ${format(triggerDate, 'yyyy-MM-dd')} 的午检数据`}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-muted-foreground">晚检:</span>
                        <span className="ml-2">{rule.eveningTime}</span>
                      </div>
                      {rule.status === 'active' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTriggerFill(rule.id!, 'evening')}
                          disabled={triggering}
                          title={`填充 ${format(triggerDate, 'yyyy-MM-dd')} 的晚检数据`}
                        >
                          <Play className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      rule.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {rule.status === 'active' ? '已启用' : '已停用'}
                    </span>
                    {rule.status === 'active' && (
                      <span className="text-xs text-muted-foreground flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        定时任务已启用
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {rules.length === 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-8 text-muted-foreground">
              <p>暂无自动填充规则</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 填充历史 */}
      <Card>
        <CardHeader>
          <CardTitle>填充历史</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>暂无填充历史</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
