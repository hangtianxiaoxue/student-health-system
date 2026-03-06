import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 调试接口 - 查看规则的日期配置
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getSession();

    if (!user || user.role !== 'doctor') {
      return NextResponse.json(
        { success: false, error: '权限不足' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const ruleId = searchParams.get('ruleId');
    const checkDate = searchParams.get('checkDate'); // 检查某个日期是否在规则中

    if (ruleId) {
      // 查看特定规则
      const rule = await autoFillRuleManager.getAutoFillRuleById(ruleId);
      if (!rule) {
        return NextResponse.json(
          { success: false, error: '规则不存在' },
          { status: 404 }
        );
      }

      const dates = (rule.dates as string[]).map(d => {
        const date = new Date(d);
        return date.toISOString().split('T')[0];
      });

      const datesSorted = dates.sort();

      let isDateIncluded = null;
      if (checkDate) {
        isDateIncluded = dates.includes(checkDate);
      }

      return NextResponse.json({
        success: true,
        data: {
          ruleId: rule.id,
          ruleName: rule.name,
          year: rule.year,
          totalDates: dates.length,
          firstDate: datesSorted[0],
          lastDate: datesSorted[datesSorted.length - 1],
          dates: datesSorted,
          checkDate: checkDate ? {
            date: checkDate,
            included: isDateIncluded,
          } : null,
        },
      });
    } else {
      // 查看所有规则的日期范围
      const allRules = await autoFillRuleManager.getAutoFillRules();
      const rulesSummary = allRules.map(rule => {
        const dates = (rule.dates as string[]).map(d => {
          const date = new Date(d);
          return date.toISOString().split('T')[0];
        }).sort();

        let isDateIncluded = null;
        if (checkDate) {
          isDateIncluded = dates.includes(checkDate);
        }

        return {
          ruleId: rule.id,
          ruleName: rule.name,
          year: rule.year,
          status: rule.status,
          totalDates: dates.length,
          firstDate: dates[0],
          lastDate: dates[dates.length - 1],
          checkDateIncluded: isDateIncluded,
        };
      });

      return NextResponse.json({
        success: true,
        data: {
          checkDate: checkDate || null,
          rules: rulesSummary,
        },
      });
    }
  } catch (error) {
    console.error('Debug rule dates error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
