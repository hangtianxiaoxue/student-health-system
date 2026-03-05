@echo off
REM 局域网服务器自动发现脚本 (Windows版本)
REM 用于在学校局域网中自动查找健康追踪系统服务器

setlocal enabledelayedexpansion

set SERVER_PORT=5000
set TIMEOUT=1
set SCAN_RANGE=254

echo ======================================
echo 健康追踪系统 - 服务器发现工具
echo ======================================
echo.

REM 获取本机IP和网段
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set LOCAL_IP=%%a
    set LOCAL_IP=!LOCAL_IP: =!
    goto :found_ip
)

:found_ip
if "%LOCAL_IP%"=="" (
    echo [错误] 无法获取本机IP地址
    pause
    exit /b 1
)

REM 提取网段
for /f "tokens=1,2,3 delims=." %%a in ("%LOCAL_IP%") do (
    set LOCAL_IP_PREFIX=%%a.%%b.%%c
)

echo [信息] 本机IP: %LOCAL_IP%
echo [信息] 扫描网段: %LOCAL_IP_PREFIX%.1-%LOCAL_IP_PREFIX%.254
echo [信息] 目标端口: %SERVER_PORT%
echo.
echo [信息] 正在扫描服务器，请稍候...
echo.

REM 扫描局域网
set FOUND_COUNT=0
set FOUND_IP=

for /L %%i in (1,1,%SCAN_RANGE%) do (
    set CURRENT_IP=%LOCAL_IP_PREFIX%.%%i
    
    REM 使用PowerShell检查端口
    powershell -Command "try { $tcp = New-Object System.Net.Sockets.TcpClient('%CURRENT_IP%', %SERVER_PORT%); if ($tcp.Connected) { Write-Host '[发现] 找到服务器: %CURRENT_IP%'; $tcp.Close(); exit 0 } } catch {}" >nul 2>&1
    
    REM 检查端口是否开放
    if !errorlevel! equ 0 (
        set FOUND_COUNT=1
        set FOUND_IP=%CURRENT_IP%
        
        REM 获取服务器信息
        powershell -Command "try { $response = Invoke-WebRequest -Uri 'http://%CURRENT_IP%:%SERVER_PORT%/api/_health/init' -TimeoutSec 2 -UseBasicParsing; $json = $response.Content ^| ConvertFrom-Json; if ($json.success) { Write-Host '  服务器状态: ' $json.message } } catch {}" >nul 2>&1
    )
    
    REM 每50个IP显示进度
    set /a mod=%%i %% 50
    if !mod! equ 0 (
        echo.
    )
)

echo.

REM 显示结果
if %FOUND_COUNT% equ 0 (
    echo ======================================
    echo [错误] 未找到运行中的服务器
    echo ======================================
    echo.
    echo 可能的原因：
    echo 1. 服务器未启动
    echo 2. 服务器不在此网段
    echo 3. 防火墙阻止了连接
    echo 4. 服务器端口不是5000
    echo.
    echo 建议操作：
    echo 1. 检查服务器是否运行
    echo 2. 确认服务器IP地址
    echo 3. 检查防火墙设置
    pause
    exit /b 1
) else (
    echo.
    echo ======================================
    echo [成功] 找到服务器: %FOUND_IP%
    echo ======================================
    echo.
    echo 使用以下URL访问系统：
    echo http://%FOUND_IP%:5000
    echo.
    
    REM 保存发现的IP
    echo %FOUND_IP% > %USERPROFILE%\health-server-ip.txt
    echo 已保存服务器IP到: %USERPROFILE%\health-server-ip.txt
    echo.
    
    REM 询问是否打开浏览器
    set /p OPEN_BROWSER="是否打开浏览器访问系统？(y/n): "
    if /i "%OPEN_BROWSER%"=="y" (
        echo [信息] 正在打开浏览器...
        start chrome.exe http://%FOUND_IP%:5000 2>nul || start firefox.exe http://%FOUND_IP%:5000 2>nul || start msedge.exe http://%FOUND_IP%:5000 2>nul || start "" http://%FOUND_IP%:5000
    )
    
    echo.
    echo ======================================
    echo 配置建议
    echo ======================================
    echo.
    echo 1. 如果服务器IP稳定，在客户端配置中使用：
    echo    http://%FOUND_IP%:5000
    echo.
    echo 2. 如果IP会变化，推荐以下方案：
    echo    - 方案A: 配置hosts文件 ^(推荐^)
    echo    - 方案B: 使用mDNS/Bonjour
    echo    - 方案C: 使用主机名
    echo.
    echo 详细配置方法请参考: DYNAMIC_IP_SOLUTION.md
    echo.
)

pause
