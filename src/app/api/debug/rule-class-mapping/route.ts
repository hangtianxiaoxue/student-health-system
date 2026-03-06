import { NextRequest, NextResponse } from 'next/server';
import { autoFillRuleManager, studentManager, classManager } from '@/storage/database';
import { getSession } from '@/lib/session';

/**
 * 调试接口 - 检查规则班级映射和实际学生数据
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

    if (!ruleId) {
      return NextResponse.json(
        { success: false, error: '缺少ruleId参数' },
        { status: 400 }
      );
    }

    // 获取规则
    const rule = await autoFillRuleManager.getAutoFillRuleById(ruleId);
    if (!rule) {
      return NextResponse.json(
        { success: false, error: '规则不存在' },
        { status: 404 }
      );
    }

    // 获取所有班级
    const allClasses = await classManager.getAllClasses();

    // 获取所有学生
    const allStudents = await studentManager.getStudents({ limit: 1000000 });

    // 解析规则的classIds
    const ruleClassIds = rule.classIds as string[];
    console.log(`[DEBUG] Rule ${ruleId} classIds:`, ruleClassIds);
    console.log(`[DEBUG] Rule ${ruleId} classIds type:`, typeof rule.classIds);
    console.log(`[DEBUG] Rule ${ruleId} classIds isArray:`, Array.isArray(rule.classIds));

    // 检查每个规则班级的实际学生数量
    const classDetails = [];
    for (const classId of ruleClassIds) {
      console.log(`[DEBUG] Checking classId:`, classId, 'type:', typeof classId);

      const studentsInClass = allStudents.filter(s => {
        console.log(`[DEBUG] Student ${s.id} classId:`, s.classId, 'type:', typeof s.classId, '==', classId, '?', s.classId === classId);
        return s.classId === classId;
      });

      const classInfo = allClasses.find(c => c.id === classId);

      classDetails.push({
        classId: classId,
        className: classInfo?.name || '未知班级',
        studentCount: studentsInClass.length,
        students: studentsInClass.slice(0, 3).map(s => ({
          id: s.id,
          name: s.name,
          classId: s.classId,
          classIdType: typeof s.classId,
        })),
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        ruleId: rule.id,
        ruleName: rule.name,
        ruleClassIds: ruleClassIds,
        ruleClassIdsType: typeof rule.classIds,
        ruleClassIdsIsArray: Array.isArray(rule.classIds),
        classDetails,
        totalStudents: classDetails.reduce((sum, c) => sum + c.studentCount, 0),
      },
    });
  } catch (error) {
    console.error('Debug rule class mapping error:', error);
    return NextResponse.json(
      { success: false, error: '调试失败：' + (error as Error).message },
      { status: 500 }
    );
  }
}
