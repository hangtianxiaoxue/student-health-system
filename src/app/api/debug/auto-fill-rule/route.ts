import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager, studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 调试API - 查看自动填充规则和学生数据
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

    // 获取所有规则
    const allRules = await autoFillRuleManager.getAutoFillRules();

    // 获取所有班级
    const allClasses = await classManager.getAllClasses();

    // 获取所有学生（采样100条）
    const sampleStudents = await studentManager.getStudents({ limit: 100 });

    // 获取学生的 classId 分布
    const studentClassDistribution = await studentManager.getStudents({ limit: 10000 });
    const classDistribution = new Map<string, number>();
    studentClassDistribution.forEach(student => {
      if (student.classId) {
        classDistribution.set(student.classId, (classDistribution.get(student.classId) || 0) + 1);
      }
    });

    let ruleDetails = null;
    let studentsInRule = [];

    if (ruleId) {
      const rule = await autoFillRuleManager.getAutoFillRuleById(ruleId);
      if (rule) {
        ruleDetails = {
          ...rule,
          classIds: rule.classIds,
          dates: rule.dates,
        };

        // 获取该规则关联的学生
        const classIds = rule.classIds as string[];
        for (const classId of classIds) {
          const students = await studentManager.getStudentsByClass(classId);
          studentsInRule.push({
            classId,
            className: allClasses.find(c => c.id === classId)?.name || classId,
            studentCount: students.length,
            sampleStudents: students.slice(0, 3).map(s => ({
              id: s.id,
              name: s.name,
              classId: s.classId,
            })),
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        allRules: allRules.map(r => ({
          id: r.id,
          name: r.name,
          year: r.year,
          classIds: r.classIds,
          classCount: (r.classIds as string[]).length,
          dateCount: (r.dates as string[]).length,
          status: r.status,
        })),
        allClasses: allClasses.map(c => ({
          id: c.id,
          name: c.name,
        })),
        classDistribution: Array.from(classDistribution.entries()).map(([classId, count]) => ({
          classId,
          count,
          className: allClasses.find(c => c.id === classId)?.name || classId,
        })),
        sampleStudents: sampleStudents.slice(0, 10).map(s => ({
          id: s.id,
          name: s.name,
          classId: s.classId,
        })),
        ruleDetails,
        studentsInRule,
      },
    });
  } catch (error) {
    console.error('Debug auto-fill rule error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
