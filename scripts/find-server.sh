#!/bin/bash
# 局域网服务器自动发现脚本
# 用于在学校局域网中自动查找健康追踪系统服务器

SERVER_PORT=5000
TIMEOUT=1
SCAN_RANGE=254

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "======================================"
echo "健康追踪系统 - 服务器发现工具"
echo "======================================"
echo ""

# 获取本机IP和网段
LOCAL_IP=$(hostname -I | awk '{print $1}')
if [ -z "$LOCAL_IP" ]; then
    echo -e "${RED}错误: 无法获取本机IP地址${NC}"
    exit 1
fi

LOCAL_IP_PREFIX=$(echo $LOCAL_IP | cut -d'.' -f1-3)

echo -e "${YELLOW}本机IP: ${LOCAL_IP}${NC}"
echo -e "${YELLOW}扫描网段: ${LOCAL_IP_PREFIX}.1-${LOCAL_IP_PREFIX}.254${NC}"
echo -e "${YELLOW}目标端口: ${SERVER_PORT}${NC}"
echo ""
echo -e "${YELLOW}正在扫描服务器，请稍候...${NC}"
echo ""

# 扫描局域网
FOUND_IP=""
FOUND_COUNT=0

for i in $(seq 1 $SCAN_RANGE); do
    SERVER_IP="${LOCAL_IP_PREFIX}.${i}"
    
    # 使用nc检查端口（更快）
    if timeout $TIMEOUT bash -c "echo > /dev/tcp/${SERVER_IP}/${SERVER_PORT}" 2>/dev/null; then
        FOUND_IP=$SERVER_IP
        FOUND_COUNT=$((FOUND_COUNT + 1))
        echo -e "${GREEN}✓ 找到服务器: ${SERVER_IP}${NC}"
        
        # 尝试获取服务器信息
        if command -v curl >/dev/null 2>&1; then
            SERVER_INFO=$(curl -s --connect-timeout 1 "http://${SERVER_IP}:5000/api/_health/init" 2>/dev/null | grep -o '"message":"[^"]*"' | cut -d'"' -f4)
            if [ -n "$SERVER_INFO" ]; then
                echo -e "  服务器状态: ${GREEN}${SERVER_INFO}${NC}"
            fi
        fi
    fi
    
    # 每50个IP显示进度
    if [ $((i % 50)) -eq 0 ]; then
        echo -n "."
    fi
done

echo ""

# 显示结果
if [ $FOUND_COUNT -eq 0 ]; then
    echo -e "${RED}======================================"
    echo "未找到运行中的服务器"
    echo "======================================${NC}"
    echo ""
    echo "可能的原因："
    echo "1. 服务器未启动"
    echo "2. 服务器不在此网段"
    echo "3. 防火墙阻止了连接"
    echo "4. 服务器端口不是5000"
    echo ""
    echo "建议操作："
    echo "1. 检查服务器是否运行：curl http://localhost:5000"
    echo "2. 确认服务器IP地址：hostname -I"
    echo "3. 检查防火墙设置"
    exit 1
elif [ $FOUND_COUNT -eq 1 ]; then
    echo ""
    echo -e "${GREEN}======================================"
    echo "✓ 找到1台服务器: ${FOUND_IP}"
    echo "======================================${NC}"
    echo ""
    echo "使用以下URL访问系统："
    echo -e "${GREEN}http://${FOUND_IP}:5000${NC}"
    echo ""
    
    # 保存发现的IP
    echo "$FOUND_IP" > /tmp/health-server-ip.txt
    echo "已保存服务器IP到: /tmp/health-server-ip.txt"
    echo ""
    
    # 询问是否打开浏览器
    if command -v xdg-open >/dev/null 2>&1; then
        read -p "是否打开浏览器访问系统？(y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            xdg-open "http://${FOUND_IP}:5000" 2>/dev/null
            echo -e "${GREEN}正在打开浏览器...${NC}"
        fi
    else
        echo "请手动在浏览器中访问: http://${FOUND_IP}:5000"
    fi
else
    echo ""
    echo -e "${YELLOW}======================================"
    echo "找到多台服务器，请选择："
    echo "======================================${NC}"
    echo ""
    
    # 这里可以添加选择逻辑
    echo -e "${YELLOW}注意: 找到${FOUND_COUNT}台服务器，请确认正确的服务器IP${NC}"
fi

# 生成配置建议
echo ""
echo "======================================"
echo "配置建议"
echo "======================================"
echo ""
echo "1. 如果服务器IP稳定，在客户端配置中使用："
echo -e "   ${GREEN}http://${FOUND_IP}:5000${NC}"
echo ""
echo "2. 如果IP会变化，推荐以下方案："
echo "   - 方案A: 配置hosts文件 (推荐)"
echo "   - 方案B: 使用mDNS/Bonjour"
echo "   - 方案C: 使用主机名"
echo ""
echo "详细配置方法请参考: DYNAMIC_IP_SOLUTION.md"
echo ""
