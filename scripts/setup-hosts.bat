@echo off
REM Windows hosts文件配置工具
REM 用于在局域网中配置自定义域名访问服务器

setlocal enabledelayedexpansion

echo ======================================
echo Hosts文件配置工具
echo ======================================
echo.
echo 此工具将帮助您配置hosts文件，
echo 使用自定义域名访问健康追踪系统服务器。
echo.

REM 检查管理员权限
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [错误] 此脚本需要管理员权限运行
    echo.
    echo 请按以下步骤操作：
    echo 1. 右键点击此文件
    echo 2. 选择"以管理员身份运行"
    echo.
    pause
    exit /b 1
)

REM 检查服务器IP
echo [步骤 1/3] 输入服务器信息
echo.

set SERVER_IP=
set /p SERVER_IP="请输入服务器IP地址（例如：192.168.1.100）: "

if "%SERVER_IP%"=="" (
    echo [错误] IP地址不能为空
    pause
    exit /b 1
)

REM 验证IP格式
echo %SERVER_IP% | findstr /r "^[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*$" >nul
if %errorLevel% neq 0 (
    echo [错误] IP地址格式不正确
    pause
    exit /b 1
)

echo.
echo [信息] 服务器IP: %SERVER_IP%
echo.

REM 选择域名
echo [步骤 2/3] 选择或输入自定义域名
echo.
echo 常用域名选项：
echo   1. health-server.local
echo   2. health-tracking.local
echo   3. school-health.local
echo   4. 自定义域名
echo.

set DOMAIN=
set /p CHOICE="请选择（1-4）: "

if "%CHOICE%"=="1" (
    set DOMAIN=health-server.local
) else if "%CHOICE%"=="2" (
    set DOMAIN=health-tracking.local
) else if "%CHOICE%"=="3" (
    set DOMAIN=school-health.local
) else if "%CHOICE%"=="4" (
    set /p DOMAIN="请输入自定义域名（例如：my-server.local）: "
    if "%DOMAIN%"=="" (
        echo [错误] 域名不能为空
        pause
        exit /b 1
    )
) else (
    echo [错误] 无效的选择
    pause
    exit /b 1
)

echo.
echo [信息] 配置域名: %DOMAIN%
echo.

REM 配置hosts文件
echo [步骤 3/3] 配置hosts文件
echo.

set HOSTS_FILE=C:\Windows\System32\drivers\etc\hosts
set BACKUP_FILE=%HOSTS_FILE%.backup

REM 备份原文件
echo [信息] 备份hosts文件...
copy "%HOSTS_FILE%" "%BACKUP_FILE%" >nul 2>&1
if %errorLevel% equ 0 (
    echo [成功] 已备份到: %BACKUP_FILE%
) else (
    echo [警告] 备份失败，继续执行...
)

REM 检查是否已存在该域名的配置
findstr /i "%DOMAIN%" "%HOSTS_FILE%" >nul 2>&1
if %errorLevel% equ 0 (
    echo [警告] 域名 %DOMAIN% 已存在于hosts文件中
    set /p OVERWRITE="是否覆盖现有配置？(y/n): "
    if /i not "%OVERWRITE%"=="y" (
        echo [取消] 操作已取消
        pause
        exit /b 0
    )
    
    REM 删除现有配置
    findstr /v /i "%DOMAIN%" "%HOSTS_FILE%" > "%TEMP%\hosts.tmp"
    move /y "%TEMP%\hosts.tmp" "%HOSTS_FILE%" >nul
    echo [信息] 已删除现有配置
)

REM 添加新配置
echo.
echo [信息] 添加新配置到hosts文件...
echo %SERVER_IP%    %DOMAIN%>>"%HOSTS_FILE%"

if %errorLevel% equ 0 (
    echo [成功] 配置已添加
) else (
    echo [错误] 配置失败
    pause
    exit /b 1
)

REM 验证配置
echo.
echo [验证] 测试域名解析...
ping -n 1 %DOMAIN% >nul 2>&1
if %errorLevel% equ 0 (
    echo [成功] 域名解析正常
) else (
    echo [警告] 域名解析可能有问题
)

echo.
echo ======================================
echo [完成] 配置成功
echo ======================================
echo.
echo 配置信息：
echo   服务器IP: %SERVER_IP%
echo   自定义域名: %DOMAIN%
echo   访问地址: http://%DOMAIN%:5000
echo.

REM 生成启动脚本
set STARTUP_SCRIPT=%USERPROFILE%\Desktop\open-health-system.bat
echo @echo off> "%STARTUP_SCRIPT%"
echo REM 自动打开健康追踪系统>> "%STARTUP_SCRIPT%"
echo start chrome.exe http://%DOMAIN%:5000 2^>nul ^|^|^|>> "%STARTUP_SCRIPT%"
echo start firefox.exe http://%DOMAIN%:5000 2^>nul ^|^|^|>> "%STARTUP_SCRIPT%"
echo start msedge.exe http://%DOMAIN%:5000 2^>nul ^|^|^|>> "%STARTUP_SCRIPT%"
echo start "" http://%DOMAIN%:5000>> "%STARTUP_SCRIPT%"

echo [信息] 已在桌面创建快捷启动脚本: open-health-system.bat
echo.
echo 后续操作：
echo   1. 将 open-health-system.bat 移动到启动文件夹
echo      （按 Win+R，输入 shell:startup）
echo   2. 重启电脑，系统将自动打开网页
echo.
echo 注意事项：
echo   1. 如果服务器IP变化，需要重新运行此脚本
echo   2. 确保服务器正常运行且端口5000开放
echo   3. 防火墙可能会阻止访问，请检查防火墙设置
echo.

pause
