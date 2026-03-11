'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Info, RefreshCw } from 'lucide-react';

export default function AutoFillPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">自动填充</h1>
      </div>

      {/* 功能说明 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            自动填充功能已启用
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
            <Info className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-green-900 mb-2">功能说明</p>
              <ul className="space-y-2 text-sm text-green-800">
                <li>✅ 任何用户登录系统时，会自动填充当天的晨检、午检、晚检记录为"正常"</li>
                <li>✅ 自动填充不会覆盖班主任手动填写的记录</li>
                <li>✅ 系统会自动标记自动填充的记录（<code>isAutoFill</code>）</li>
                <li>✅ 班主任可以在晨午晚检页面查看和修改学生的健康状态</li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <RefreshCw className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-blue-900 mb-2">工作流程</p>
              <ol className="space-y-2 text-sm text-blue-800 list-decimal list-inside">
                <li>用户登录系统（校医或班主任）</li>
                <li>系统自动为所有学生填充今天的检测记录</li>
                <li>班主任在晨午晚检页面查看学生状态</li>
                <li>班主任可以修改学生的健康状态（正常、异常、请假）</li>
              </ol>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <Info className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-yellow-900 mb-2">注意事项</p>
              <ul className="space-y-2 text-sm text-yellow-800">
                <li>⚠️ 自动填充仅填充不存在的记录，已存在的记录不会被覆盖</li>
                <li>⚠️ 只有自动填充的记录才会被更新为"正常"，手动填写的记录保持不变</li>
                <li>⚠️ 如果需要重新填充某天的记录，需要先删除当天的记录</li>
                <li>⚠️ 建议班主任在登录后及时检查学生状态</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 历史说明 */}
      <Card>
        <CardHeader>
          <CardTitle>功能变更说明</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>原定时填充功能已取消，改为登录时自动填充。</p>
            <p>新的实现方式更简单、更可靠，不需要配置复杂的填充规则和时间。</p>
            <p>系统会在任何用户登录时自动触发填充，确保每天都有完整的检测记录。</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
