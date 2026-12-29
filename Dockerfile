# 构建阶段：静态站点产物与目标架构无关，统一在宿主机原生架构构建以避免 QEMU 仿真开销。
FROM --platform=$BUILDPLATFORM node:26-trixie-slim AS builder

ENV CI=true

# 安装 git（供 VitePress 读取提交历史生成文章最后更新时间）。
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && git config --global --add safe.directory /app

# 直接安装与 package.json 中 packageManager 一致的 pnpm，避免依赖已从新版 Node 移除的 corepack。
RUN npm install -g --allow-scripts=pnpm pnpm@12.31.0

WORKDIR /app

# 优先安装依赖以充分利用层缓存。
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile

# 复制项目源码与完整 .git 目录并构建静态站点。
COPY . .
RUN pnpm run docs:build

# 最终运行阶段
FROM nginx:1.30-alpine-slim AS final

# 构建期同步升级 Alpine 基础系统及已安装运行依赖，--no-cache 避免在镜像层中残留 apk 索引。
RUN apk --no-cache upgrade

COPY nginx.conf /etc/nginx/nginx.conf
# 上游 nginx.conf 会 include /etc/nginx/conf.d/*.conf，本配置不 include，因此无需删除官方默认站点。
COPY --from=builder /app/.vitepress/dist /srv/www/

# 容器以非 root 用户运行，绑定 80 依赖 Docker/Podman 默认把
# net.ipv4.ip_unprivileged_port_start 置 0（否则非特权用户无法绑定 1024 以下端口）。
EXPOSE 80
USER nginx

# 探活走本机回环，避免将容器端口暴露策略纳入健康判定。
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1

# -e 显式重定向启动期错误日志至 /dev/null：非 root 用户无法写编译期默认的
# /var/log/nginx/error.log，同时禁用容器内 Nginx 日志输出。
ENTRYPOINT ["nginx", "-e", "/dev/null", "-g", "daemon off;"]
