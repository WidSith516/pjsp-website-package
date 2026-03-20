# ECS 与 RDS 联通、Wiki 网站访问全流程与检查项

本文档说明：从 RDS MySQL 初始化、后端部署、Nginx 配置到通过浏览器访问 Wiki 的完整步骤，以及每步的检查方法。  
环境约定：ECS 公网 IP `182.92.170.212`，域名 `projectspace.top`，RDS 内网地址 `rm-2ze20j0cid34g728f.mysql.rds.aliyuncs.com`，数据库 `pjsp_db`，用户 `dms_user_b3d3f4e`。

---

## 一、RDS MySQL 8.0 初始化（空库 → 表结构 + 示例数据）

### 1.1 连接 RDS

- **方式 A：阿里云 DMS**  
  登录阿里云控制台 → 数据管理 DMS → 选择实例 `rm-2ze20j0cid34g728f` → 登录数据库 → 选择库 `pjsp_db`（若没有则先建库：`CREATE DATABASE pjsp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`）。

- **方式 B：ECS 上安装 mysql 客户端**  
  ```bash
  apt install -y mysql-client
  mysql -h rm-2ze20j0cid34g728f.mysql.rds.aliyuncs.com -P 3306 -u dms_user_b3d3f4e -p pjsp_db
  ```
  输入 RDS 密码后进入 MySQL 命令行。

### 1.2 执行建表脚本

将项目中的 **MySQL 8.0 初始化脚本** 在 `pjsp_db` 中执行：

- 脚本路径：`pjsp-backend/docs/mysql8-init.sql`  
- 内容包含：`users`、`wiki_pages`、`page_clues`、`collected_clues` 四张表及示例 Wiki 页面、示例线索。

在 DMS 中可复制脚本内容执行；在 mysql 客户端中可：

```bash
# 在 ECS 上，若后端代码在 /srv/pjsp-backend
mysql -h rm-2ze20j0cid34g728f.mysql.rds.aliyuncs.com -P 3306 -u dms_user_b3d3f4e -p pjsp_db < /srv/pjsp-backend/docs/mysql8-init.sql
```

### 1.3 检查项

- 执行无报错。
- `USE pjsp_db; SHOW TABLES;` 能看到 `users`、`wiki_pages`、`page_clues`、`collected_clues`。
- `SELECT COUNT(*) FROM wiki_pages;` 至少有 5 条示例数据。

---

## 二、ECS 上部署 FastAPI 后端并连接 RDS

### 2.1 上传后端代码到 ECS

将本地的 `pjsp-backend` 目录打包上传到 ECS，例如放到 `/srv/pjsp-backend`（与前端同级目录即可）。  
若前端在 `/srv/pjsp-website-package`，可：

```bash
# 本地 PowerShell
scp -r C:\Users\widsirh\Downloads\pjsp-website-package\pjsp-website-package\pjsp-backend root@182.92.170.212:/srv/
```

### 2.2 安装 Python 依赖（含 aiomysql）

在 ECS 上：

```bash
cd /srv/pjsp-backend
apt install -y python3-venv python3-pip
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

`requirements.txt` 中需包含 `aiomysql`，以便使用 `mysql+aiomysql://` 连接 MySQL。

### 2.3 配置环境变量

在 `/srv/pjsp-backend` 下创建 `.env` 文件（**不要提交到代码库**），内容示例：

```env
# 将 <DB_PASSWORD> 替换为 RDS 账号 dms_user_b3d3f4e 的真实密码
DATABASE_URL=mysql+aiomysql://dms_user_b3d3f4e:<DB_PASSWORD>@rm-2ze20j0cid34g728f.mysql.rds.aliyuncs.com:3306/pjsp_db

# 允许前端域名与本地调试
ALLOWED_ORIGINS=https://projectspace.top,http://projectspace.top,http://182.92.170.212,http://localhost:5173

# 生产环境请改为随机字符串
SECRET_KEY=your-secret-key-change-in-production
```

注意：RDS 与 ECS 在同一 VPC 时，上述主机名会走内网，无需开 RDS 公网。

### 2.4 启动后端服务（前台测试）

```bash
cd /srv/pjsp-backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

保持终端不关，在**另一个 SSH 会话**或本机执行检查。

### 2.5 检查项

- **健康检查**  
  ```bash
  curl -s http://127.0.0.1:8000/api/health
  ```  
  应返回：`{"status":"ok"}`。

- **Wiki 列表（依赖 RDS）**  
  ```bash
  curl -s http://127.0.0.1:8000/api/wiki/pages
  ```  
  应返回 JSON 数组，包含示例 Wiki 页面。

- **登录接口（依赖 users 表）**  
  先在 MySQL 中插入一个测试用户（密码明文，仅测试用）：  
  ```sql
  INSERT INTO users (id, phone, password_hash, display_name, user_level, is_active)
  VALUES (UUID(), '13800138000', 'test123456', '测试用户', 1, 1);
  ```  
  然后：  
  ```bash
  curl -s -X POST http://127.0.0.1:8000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"phone":"13800138000","password":"test123456"}'
  ```  
  应返回用户信息 JSON。

通过后可按 Ctrl+C 停止 uvicorn，改用 systemd 常驻（见下文）。

---

## 三、使用 systemd 常驻运行后端

### 3.1 创建服务文件

```bash
cat > /etc/systemd/system/pjsp-backend.service << 'EOF'
[Unit]
Description=PJSP FastAPI Backend
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/srv/pjsp-backend
Environment="PATH=/srv/pjsp-backend/venv/bin"
ExecStart=/srv/pjsp-backend/venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
```

### 3.2 启动并开机自启

```bash
systemctl daemon-reload
systemctl enable pjsp-backend
systemctl start pjsp-backend
systemctl status pjsp-backend
```

### 3.3 检查项

- `systemctl status pjsp-backend` 为 `active (running)`。
- 再次执行：`curl -s http://127.0.0.1:8000/api/health` 与 `curl -s http://127.0.0.1:8000/api/wiki/pages` 结果同 2.5。

---

## 四、Nginx 配置：前端静态 + /api 反代到后端

### 4.1 确认前端静态已部署

构建产物应在 Nginx 目录，例如：

```bash
ls /var/www/projectspace.top
# 应能看到 index.html、assets 等
```

若尚未部署，可：

```bash
cp -r /srv/pjsp-website-package/pjsp-website-package/dist/* /var/www/projectspace.top/
```

### 4.2 站点配置（同域 /api）

确保 Nginx 中有 `projectspace.top` 的 server 块，且将 `/api/` 反代到本机 8000 端口，例如：

```nginx
server {
    listen 80;
    server_name projectspace.top;

    root /var/www/projectspace.top;
    index index.html;
    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

配置文件路径示例：`/etc/nginx/sites-available/projectspace.top`，并已通过 `sites-enabled` 启用。

### 4.3 重载 Nginx

```bash
nginx -t
systemctl reload nginx
```

### 4.4 检查项

- `curl -s http://127.0.0.1:8000/api/health` 正常。
- `curl -s http://projectspace.top/api/health`（或 `http://182.92.170.212/api/health` 若未解析域名）返回相同结果。
- 在浏览器访问 `http://projectspace.top` 能打开前端页面（若域名未解析则用 `http://182.92.170.212`）。

---

## 五、域名解析与安全组

### 5.1 云解析 DNS

- 在阿里云控制台为 `projectspace.top` 添加 A 记录：  
  - 主机记录：`@`  
  - 记录值：`182.92.170.212`  

### 5.2 安全组

- 入方向放行：  
  - TCP 80（HTTP）  
  - 若后续启用 HTTPS，再放行 TCP 443。  

### 5.3 检查项

- `ping projectspace.top` 解析到 `182.92.170.212`。
- 浏览器访问 `http://projectspace.top` 能打开站点。

---

## 六、前端环境变量（生产 API 地址）

构建前端时需让生产环境请求当前域名下的 `/api`，避免跨域和错误地址。

在 ECS 上重新构建时（若尚未配置）：

```bash
cd /srv/pjsp-website-package/pjsp-website-package
echo "VITE_API_BASE_URL=https://projectspace.top/api" > .env.production
# 若暂未启用 HTTPS，可先用：
# echo "VITE_API_BASE_URL=http://projectspace.top/api" > .env.production
npm run build -- --legacy-peer-deps
cp -r dist/* /var/www/projectspace.top/
```

启用 HTTPS 后，将 `VITE_API_BASE_URL` 改为 `https://projectspace.top/api` 并重新构建、重新拷贝 dist。

---

## 七、Wiki 访问与功能检查清单

在浏览器中按下列项自测：

1. **打开首页**  
   访问 `http://projectspace.top`（或 `https://projectspace.top`），页面正常加载。

2. **登录**  
   使用在 2.5 中创建的测试账号（如手机号 `13800138000`、密码 `test123456`）登录，无报错且能看到登录态。

3. **Wiki 列表与详情**  
   - 进入 Wiki 相关入口（如 `/wiki-manager` 或你项目中的 Wiki 列表页），应能看到示例 Wiki 页面（来自 `wiki_pages` 表）。  
   - 点击某一页进入详情，内容与数据库一致（来自 `GET /api/wiki/pages/{page_id}`）。

4. **Wiki 增删改（若已开放管理入口）**  
   - 新建页面：应调用 `POST /api/wiki/pages`，列表中能看到新页。  
   - 编辑页面：应调用 `PUT /api/wiki/pages/{id}`，刷新后内容更新。  
   - 删除页面：应调用 `DELETE /api/wiki/pages/{id}`，列表中该页消失。

5. **注册（可选）**  
   使用新手机号注册，应调用 `POST /api/auth/register`，注册成功后能登录。

6. **网络与错误**  
   - 打开浏览器开发者工具 → Network，确认请求均发往 `projectspace.top/api/...`，无 4xx/5xx（或仅有预期的业务错误提示）。  
   - Console 无持续报错。

---

## 八、故障排查简表

| 现象 | 可能原因 | 建议检查 |
|------|----------|----------|
| `curl http://127.0.0.1:8000/api/health` 失败 | 后端未启动或端口不对 | `systemctl status pjsp-backend`、`ss -tlnp \| grep 8000` |
| `/api/wiki/pages` 返回 500 或空 | RDS 未初始化或连接失败 | 执行 1.3 检查项；查看后端日志 `journalctl -u pjsp-backend -n 50` |
| 前端能打开但接口 404 | Nginx 未把 /api 反代到 8000 | 检查 `location /api/` 与 `proxy_pass` |
| 前端请求跨域或连错地址 | 生产环境未设置 VITE_API_BASE_URL | 确认 `.env.production` 与重新构建、部署 dist |
| 登录/注册报错 | users 表无数据或密码不一致 | 在 MySQL 中查 `users` 表，确认测试账号与密码 |

按上述流程执行并完成各检查项后，ECS、RDS 与 Wiki 访问即实现全链路联通。
