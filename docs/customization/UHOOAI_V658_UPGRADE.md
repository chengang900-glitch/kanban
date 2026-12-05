# UhooAI 数据看板 v0.65.8 升级说明

本版基于 [Metabase OSS v0.65.8](https://github.com/metabase/metabase/releases/tag/v0.65.8)，上游提交为 `b59d8150e05887a72ba890f547d0086c54ac704d`。定制 JAR 的源码提交为 `6338ffb3c7c7128e81f19d6fb18ad7c83ba93d22`，运行版本为 `v0.65.8 / 6338ffb`。

## 定制迁移

- 以 v0.65.4 的定制差异进行三方迁移，保留数据看板品牌、中文默认语言和「图表」译名、安装向导、后台菜单、趋势图、进度条、AI 问数导航和中文提示词。
- 延续 Keycloak 的 OSS 单点登录与身份绑定，原 Keycloak 数据库迁移文件逐字节一致。
- 嵌入导航与安装向导的合并继续隐藏原定制去掉的入口。保留新版嵌入向导里 AI 配置和权限向导的导航行为。
- 208 个上游未修改的定制文件逐字节核对。5 处合并冲突涉及嵌入和导航测试、安装帮助组件，均已处理。
- Robot Data Engineer 是单独安装的 Beta 工具。官方 Git 发布流程需要 Pro 或 Enterprise 的 Git 同步，详见 [Metabase RDE 指南](https://www.metabase.com/product/rde/getting-started)。

## 构建与验证

使用 Java 25、Clojure CLI、Bun 1.3.14 和 uv。运行以下命令构建 OSS JAR。

```sh
bun install --frozen-lockfile
CI=true ./bin/build.sh '{:edition :oss :version "v0.65.8" :steps [:version :translations :frontend :licenses :python :uberjar]}'
```

发布包为 `kanban.jar`。在发布文件所在目录执行 `shasum -a 256 -c kanban.jar.sha256`。

TypeScript 检查通过。前端 29 个定向测试套件共 333 项通过，其中 3 个付费场景测试套件核对了定制安装向导锁定用途后仍能记录许可证状态。后端 93 项测试、446 条断言通过，涵盖 Keycloak、会话、AI 提示词、初始化 API 等。

本地独立 H2 启动验证通过，健康接口返回正常，版本为 `v0.65.8 / 6338ffb`。同时验证了默认中文、匿名采集关闭和登录背景资源。JAR 大小为 717,482,559 字节，SHA-256 为 `3acc1b412d1f6f25999930202d40b38ea44bda5c94ddd31ddda5a124fa83999a`。

## 服务器升级与恢复

本次验收范围是本地制品和 GitHub 发布。生产部署应先用生产应用库的独立副本演练升级和恢复，核对用户、图表、仪表板、权限和 Keycloak 绑定。上游变更涉及历史权限迁移兼容、变更日志及 Data apps 字段重命名，应检查实际 PostgreSQL 应用库的迁移日志。

切换前保留运行配置、旧镜像、旧 JAR 和停写后的数据库快照。如需回退，使用配套的旧版本和停写快照。上一版生产验证和恢复位置见 [UhooAI v0.65.4 升级说明](UHOOAI_V654_UPGRADE.md)。
