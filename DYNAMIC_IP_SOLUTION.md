# 局域网动态IP解决方案

## 问题背景

在学校局域网中，服务器通常会使用DHCP自动分配IP，导致IP地址可能定期变化。这会导致客户端无法稳定访问系统。

---

## 快速解决方案

### 方案1：使用自动发现脚本（最简单）

适合场景：每次打开前运行一次

**Windows**：
```bash
# 双击运行
scripts\find-server.bat
```

**Linux/Mac**：
```bash
chmod +x scripts/find-server.sh
./scripts/find-server.sh
```

**工作原理**：
- 自动扫描局域网中所有设备
- 检测5000端口开放的服务器
- 自动打开浏览器访问
- 保存发现的IP地址供下次使用

---

### 方案2：配置hosts文件（推荐）

适合场景：IP偶尔变化，手动更新即可

#### Windows（一键配置）

```bash
# 右键以管理员身份运行
scripts\setup-hosts.bat
```

按照提示操作：
1. 输入服务器当前IP（如：192.168.1.100）
2. 选择或输入自定义域名（如：health-server.local）
3. 脚本自动配置hosts文件
4. 桌面生成快捷启动脚本

使用域名访问：`http://health-server.local:5000`

当IP变化时，重新运行脚本更新配置即可。

#### Linux/Mac（手动配置）

```bash
# 1. 编辑hosts文件
sudo nano /etc/hosts

# 2. 添加以下行（替换为实际IP）
192.168.1.100    health-server.local

# 3. 保存并退出
# 4. 使用域名访问
# http://health-server.local:5000
```

---

### 方案3：使用mDNS/Bonjour（自动化）

适合场景：支持自动发现的局域网，无需手动配置

#### 前提条件

- Windows 10/11：安装Bonjour（随iTunes安装）
- macOS：已内置
- Linux：安装avahi-daemon

#### 配置步骤

**Linux（服务器端）**：
```bash
# 安装avahi-daemon
sudo apt install avahi-daemon

# 启动服务
sudo systemctl start avahi-daemon
sudo systemctl enable avahi-daemon

# 配置mDNS
# /etc/avahi/services/health-tracking.service
<?xml version="1.0" standalone='no'?><!--*-nxml-*-->
<!DOCTYPE service-group SYSTEM "avahi-service.dtd">
<service-group>
  <name replace-wildcards="yes">Health Tracking System</name>
  <service>
    <type>_http._tcp</type>
    <port>5000</port>
  </service>
</service-group>
```

**客户端访问**：
- Windows: `http://服务器主机名.local:5000`
- macOS: `http://服务器主机名.local:5000`
- Linux: `http://服务器主机名.local:5000`

---

### 方案4：配置静态IP（永久解决）

适合场景：可以配置路由器，推荐长期使用

#### 配置路由器

1. 登录路由器管理界面
2. 找到"DHCP服务器"或"地址分配"设置
3. 为服务器MAC地址分配固定IP
4. 保存并重启DHCP服务

#### 配置服务器

**Linux**：
```bash
# 编辑网络配置
sudo nano /etc/network/interfaces

# 添加静态IP配置
auto eth0
iface eth0 inet static
    address 192.168.1.100
    netmask 255.255.255.0
    gateway 192.168.1.1
    dns-nameservers 8.8.8.8
```

**Windows**：
1. 控制面板 → 网络和共享中心
2. 更改适配器设置
3. 右键网络连接 → 属性
4. IPv4 → 属性
5. 选择"使用下面的IP地址"
6. 输入固定IP、子网掩码、网关

---

## 推荐组合方案

### 学校环境（推荐）

**方案2 + 方案4**：
1. 优先配置静态IP（方案4）
2. 配置hosts文件作为备用（方案2）
3. 使用桌面快捷脚本快速访问

### 家庭环境

**方案1**：
- 使用发现脚本，简单快捷
- 无需复杂配置

---

## 电脑开机自动打开网页

### 使用固定IP

**Windows**：
1. 创建快捷方式，目标为：
   ```
   chrome.exe http://192.168.1.100:5000
   ```
2. 移动到启动文件夹：
   - 按 `Win+R`，输入 `shell:startup`
   - 粘贴快捷方式

### 使用hosts域名

**Windows**：
使用setup-hosts.bat生成的快捷脚本：
```bash
# 脚本位置
%USERPROFILE%\Desktop\open-health-system.bat

# 移动到启动文件夹
move open-health-system.bat %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\
```

---

## 故障排查

### 问题1：发现脚本找不到服务器

**原因**：
- 服务器未启动
- 防火墙阻止
- 不在同一网段

**解决**：
```bash
# 检查服务是否运行
curl -I http://localhost:5000

# 检查端口监听
ss -tuln | grep 5000  # Linux
netstat -an | findstr 5000  # Windows

# 检查防火墙
sudo ufw status  # Linux
# Windows防火墙设置 → 允许端口5000
```

### 问题2：hosts配置后仍无法访问

**解决**：
```bash
# 清除DNS缓存
ipconfig /flushdns  # Windows
sudo systemd-resolve --flush-caches  # Linux
sudo dscacheutil -flushcache  # macOS

# 验证域名解析
ping health-server.local
```

### 问题3：mDNS无法发现

**解决**：
```bash
# 检查avahi服务
sudo systemctl status avahi-daemon  # Linux

# Windows检查Bonjour服务
services.msc → 查找Bonjour服务
```

---

## 总结

| 方案 | 难度 | 自动化 | 适用场景 |
|------|------|--------|----------|
| 发现脚本 | ⭐ | ❌ | 简单快速使用 |
| hosts文件 | ⭐⭐ | ❌ | IP偶尔变化 |
| mDNS | ⭐⭐⭐ | ✅ | 支持发现的局域网 |
| 静态IP | ⭐⭐ | ❌ | 可配置路由器 |

**推荐**：学校环境使用"静态IP + hosts文件"，家庭环境使用"发现脚本"。
