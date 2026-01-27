'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Upload, Database, BarChart3, Trash2 } from 'lucide-react';

export default function DataManagePage() {
  const stats = [
    { label: '学生总数', value: '0', icon: Users },
    { label: '检查记录数', value: '0', icon: Database },
    { label: '自动规则数', value: '0', icon: Settings },
    { label: '存储占用', value: '0 KB', icon: HardDrive },
  ];

  return (
    <div className="space-y-6">
      {/* 统计信息 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                </div>
                <stat.icon className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 数据备份 */}
      <Card>
        <CardHeader>
          <CardTitle>数据备份</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button>
            <Download className="h-4 w-4 mr-2" />
            导出所有数据
          </Button>
          <Button variant="outline">
            <Upload className="h-4 w-4 mr-2" />
            恢复数据
          </Button>
        </CardContent>
      </Card>

      {/* 数据清理 */}
      <Card>
        <CardHeader>
          <CardTitle>数据清理</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="outline">
            <Database className="h-4 w-4 mr-2" />
            清空所有数据
          </Button>
          <Button variant="outline">
            <Trash2 className="h-4 w-4 mr-2" />
            清理历史记录（1年前）
          </Button>
          <Button variant="outline">
            <BarChart3 className="h-4 w-4 mr-2" />
            导出统计报表
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

import { Users, Settings, HardDrive } from 'lucide-react';
