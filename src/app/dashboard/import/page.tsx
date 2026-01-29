'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { apiPost, apiGet } from '@/lib/api';
import { useAppStore } from '@/store/app';

export default function ImportPage() {
  const router = useRouter();
  const user = useAppStore((state) => state.user);
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message: string;
    count?: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 检查用户是否已登录
  useEffect(() => {
    if (!user) {
      router.replace('/login');
    }
  }, [user, router]);

  // 如果用户未登录，不渲染内容
  if (!user) {
    return null;
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // 验证文件类型
      if (
        !selectedFile.name.endsWith('.xlsx') &&
        !selectedFile.name.endsWith('.xls')
      ) {
        setImportResult({
          success: false,
          message: '请选择 Excel 文件（.xlsx 或 .xls）',
        });
        return;
      }
      setFile(selectedFile);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    if (!file) {
      setImportResult({
        success: false,
        message: '请先选择文件',
      });
      return;
    }

    setImporting(true);
    try {
      console.log('Starting import, file:', file.name, 'size:', file.size);
      
      const formData = new FormData();
      formData.append('file', file);

      const response = await apiPost('/api/import/students', formData, true);
      
      console.log('Import response status:', response.status);
      console.log('Import response headers:', Object.fromEntries(response.headers.entries()));

      const data = await response.json();
      console.log('Import response data:', data);

      if (!response.ok || !data.success) {
        // 构建详细的错误消息
        let errorMessage = data.error || '导入失败';
        
        // 如果有详细错误信息，添加到错误消息中
        if (data.details && Array.isArray(data.details) && data.details.length > 0) {
          errorMessage += '\n\n详细错误：\n' + data.details.join('\n');
        }
        
        setImportResult({
          success: false,
          message: errorMessage,
        });
        return;
      }

      setImportResult({
        success: true,
        message: `导入成功，已导入 ${data.importedCount} 条数据${data.createdClasses ? `，创建了 ${data.createdClasses} 个班级` : ''}`,
        count: data.importedCount,
      });
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Import failed:', error);
      const errorMessage = (error as Error).message || '导入失败，请稍后重试';
      console.error('Error message:', errorMessage);
      
      // 如果是网络错误，提供更详细的提示
      if (errorMessage.includes('Failed to fetch')) {
        setImportResult({
          success: false,
          message: '网络错误，请检查网络连接或刷新页面后重试',
        });
      } else {
        setImportResult({
          success: false,
          message: errorMessage,
        });
      }
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await apiGet('/api/template/import');

      if (!response.ok) {
        let errorMessage = '下载模板失败';
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          // 如果无法解析错误信息，使用默认消息
          errorMessage = `下载模板失败 (${response.status})`;
        }
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '学生信息导入模板.xlsx';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download template error:', error);
      setImportResult({
        success: false,
        message: (error as Error).message || '下载模板失败，请稍后重试',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 导入说明 */}
      <Card>
        <CardHeader>
          <CardTitle>数据导入</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h4 className="font-semibold text-blue-900 mb-2">导入说明</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• 支持 Excel 格式（.xlsx 或 .xls）</li>
              <li>• 请先下载模板，按照模板格式填写数据</li>
              <li>• 系统会自动根据班级信息进行归类</li>
              <li>• 必填列：班级、姓名、性别</li>
              <li>• 监护人电话为11位数字，留空可忽略</li>
              <li>• 系统会自动创建不存在的班级</li>
              <li>• 同一班级的班主任信息需保持一致</li>
            </ul>
          </div>

          <Button onClick={handleDownloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            下载导入模板
          </Button>
        </CardContent>
      </Card>

      {/* 文件上传 */}
      <Card>
        <CardHeader>
          <CardTitle>上传文件</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              file ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-2">
                {file ? file.name : '点击或拖拽文件到此处上传'}
              </p>
              <p className="text-xs text-muted-foreground">
                支持 .xlsx、.xls 格式
              </p>
            </label>
          </div>

          {file && (
            <div className="flex items-center justify-between p-3 bg-muted rounded-md">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFile(null);
                  setImportResult(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
              >
                取消
              </Button>
            </div>
          )}

          <Button
            onClick={handleImport}
            disabled={!file || importing}
            className="w-full"
          >
            {importing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                导入中...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                开始导入
              </>
            )}
          </Button>

          {importResult && (
            <div
              className={`p-4 rounded-md border ${
                importResult.success
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {importResult.success ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p
                    className={`font-medium ${
                      importResult.success ? 'text-green-900' : 'text-red-900'
                    }`}
                  >
                    {importResult.success ? '操作成功' : '操作失败'}
                  </p>
                  <p
                    className={`text-sm mt-1 whitespace-pre-wrap ${
                      importResult.success ? 'text-green-700' : 'text-red-700'
                    }`}
                  >
                    {importResult.message}
                  </p>
                  {importResult.success && importResult.count && (
                    <p className="text-sm text-green-700 mt-1">
                      成功导入 {importResult.count} 条学生记录
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 导入历史 */}
      <Card>
        <CardHeader>
          <CardTitle>导入历史</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>暂无导入历史</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
