# Echo 动作清单

2026-12-30 · M0.3 源码盘点。覆盖桌面仓 `6b75fdae1`、组织服务仓 `271747c` 及本轮工作区改动。下表说明代码中可达的入口，线上开关、真实模型和设备状态待验。

**已直达**表示当前对话有专用工具或指令，仍受会话权限控制。**需派发**表示由目标任务执行。**需原生交互**表示用户要在桌面、系统或手机完成操作。**尚未接入**表示没找到对应的助理工具，即使产品界面已有这个功能。

## 个人助理

桌面侧栏 Echo 与已绑定微信的助理会话共用下表。微信切到具体任务后，普通消息交给该任务，发送「返回助理」可切回。下表的 `kind` 均指 `assistant_task_action` 的动作参数。

| 用户意图 | 接入状态与调用入口 | 确认条件与可核验回执 |
|---|---|---|
| 查项目、比较进度、待办或阻塞 | 已直达 · `ProjectQuery`、`assistant_tasks(projects=true)`，统计加 `projectStats=true` | 依据项目 ID 和个人或团队范围核对同名项。返回项目、可派发标记、各状态数量及 `incomplete`。部分项目无法复核时只报已核对范围 |
| 查任务、归档、工作区及进展 | 已直达 · `assistant_tasks` | 按当前身份筛选，凭真实会话 ID 查看标题、状态和可用摘录。微信也可用「任务」「工作区」「切换 #编号」「状态」 |
| 改名、置顶、归档、恢复、移入本机项目 | 已直达 · `rename / pin / archive / restore / linkProject` | 核对目标会话、归档状态及项目。按宿主回执重新读取任务列表。移入仅适用于可关联的本机项目 |
| 暂停或停止任务 | 已直达 · `pause / stop` | 锁定原活动回合，回合已变则拒绝。收到宿主回执后查任务终态 |
| 关注任务或工作区文件，设置每日汇总 | 已直达 · `watch / unwatch / watchFile / unwatchFile / schedule / unschedule` | 文件限定在目标工作区。用 `assistant_tasks` 的 `watches`、`schedules` 回读登记项。汇总按本机时间，实际通知另核投递状态 |
| 设置称呼、风格、长期指令或主动沟通，记住或忘记事实 | 已直达 · `assistant_preferences`、`remember / forget` | 持久修改需明确意图。回读偏好或 `assistant_tasks(memories=true)`。作用域为个人助理 |
| 查天气或公开网页 | 已直达 · `weather_forecast / search_web` | 以工具实际返回的来源、天气或搜索结果为准。联网失败需说明 |
| 制作文件、改 Word、核验文档 | 已直达 · `office_create / office_revise_docx / office_document_read / office_document_update / office_verify` | 限获准附件与会话目录。可生成 DOCX、PDF、XLSX、PPTX、MD、TXT、CSV、JSON。改可编辑稿核对修订号，另存副本核对输出路径，内容通过核验结果确认 |
| 算指标、核发票、生成朗读音频 | 已直达 · `office_calculate / office_check_invoice_amounts / assistant_audio` | 核对计算值、差额与匹配结果。语音需本机可用音色，返回 WAV 文件 ID、名称和大小 |
| 找交付物、发给本人绑定微信 | 已直达 · `assistant_files / assistant_file_action` | 按会话和文件 ID 核验。微信「/文件 相对路径」还需任务交接或工作区读取授权。入队后依据发送结果判定成功或失败，收件人是否已读另计 |
| 新建或继续本人任务，交给项目处理 | 需派发 · `new / continue` | 指定项目先查本轮目录和 `canDispatch`。团队项目中只建本人任务。带附件时先返回 `pending`，桌面勾选，微信回复「确认助理 确认号 1,2」或「拒绝助理 确认号」。原渠道确认后复核文件和目标，核对任务编号、附件数及后续执行结果 |
| 改代码、跑命令、操作网页或电脑、调用专用技能和连接器 | 需派发 · 目标任务的 `agent_send` 与 Runtime 工具 | 受工作区、工具策略、设备授权和审批约束。按工具结果、变更、测试或交付物验收。提交请求只证明已受理 |

## 项目 Echo

| 入口与意图 | 接入状态与实际路径 | 确认条件与可核验回执 |
|---|---|---|
| 本机项目讨论，提问或请专家分析 | 已直达 · `project_conversation_send`、`project_conversation_snapshot` | 仅当前本机项目。按消息、决定、任务及支持的资料文字回答。核对回复和有效引用。群文件视觉、公开搜索尚未接入本机讨论 |
| 团队群，问项目事实、一般建议或分析附件 | 已直达 · 组织服务 `POST /conversation`，新增分析需服务声明能力且明确 @Echo | 仅选中本条上传或本人直接回复的有效文件。普通分享、旧客户端不触发群文件分析。核对原消息下的回复、来源、页码和未读提示。视觉或 OCR 取决于组织配置。公开搜索尚未接入 |
| 讨论形成分工，交给团队执行 | 需原生交互后派发 · 本机 `project_conversation_plan_tasks`，团队 `/assignments/plan`、`/assignments` | 草案待用户核对，确认后核查任务 ID。团队任务另核接手、运行 ID 和状态。群临时文件直接移交执行尚未接入 |
| 送审、退回、验收、发布 | 需原生交互 · 项目任务页的 `deliveries / reviews / publish` | 按角色和修订核验交付版本、审核决定及发布后的资料记录。验收与发布各有回执 |

项目内的本人会话走私人任务路径。团队群不能借发言者身份检索其他项目或私人会话，也没有个人助理的全局工具。跨项目查询留在个人入口。

## 仍需从产品界面完成的操作

以下命令供定位宿主实现。当前个人助理没有通用 Tauri 命令调用入口。

| 模块与意图 | 接入状态与产品入口 | 应核对的业务结果 |
|---|---|---|
| 建项目、改名、管理成员角色、决定、项目设置和共享任务 | 尚未接入 · 项目页 `projects_save / org_project_request` | 本机项目快照或授权团队快照中的 ID、角色、状态和修订 |
| 增删资料、查知识库、发布或替换版本 | 尚未接入 · 项目资料与知识库 `project_assets_import / org_library_query / org_new_document_version` | 当前范围内的资料 ID、版本、发布及索引状态 |
| 启停录音、转写、生成纪要、导出 | 需原生交互 · 会议页 `meeting_capture_start / meeting_capture_stop / meeting_process / meeting_export` | 先授予设备权限，再核对录制状态、会议记录、处理结果和导出文件 |
| 完整自动化、任务提醒与通知渠道 | 尚未接入 · 自动化及通知页 `automations_save / automations_set_status / automations_run / notify_channel_test` | 查启停状态、运行记录和 `automation_run_result`。每日任务汇总只覆盖上表场景 |
| 项目记忆治理、专家与技能管理 | 尚未接入 · 项目及设置页 `project_conversation_clear_expert_memory / agents_save / skills_toggle` | 核对对应项目、专家、记忆范围或技能启用状态 |
| 配置模型、连接器、安全策略、浏览器与系统控制 | 需原生交互 · 模型、安全、连接器页 `providers_test_model_connection / mcp_auth_status / permission_save / automation_request_computer_permissions` | 用户输入凭据或授权，核对连接测试、有效权限及设备状态 |
| 组织登录、微信绑定与解绑、备份恢复、应用更新 | 需原生交互 · 账号、Echo、数据管理与关于页 `org_session / weixin_status / backup_restore / app_update_install` | 核对当前账号、扫码后连接与激活状态、恢复校验及重启后版本 |
| 通用设置、快捷键、模型用量、删除历史任务 | 尚未接入 · 设置与任务页 `desktop_preferences_save / agent_session_usage / agent_delete_session` | 重读配置、用量记录及任务目录。删除遵循产品确认流程 |

## 核对依据与待验

- 工具与宿主入口见 [助理注册和执行](../src-tauri/src/assistant.rs)、[集成工具目录](../src-tauri/src/harness/agent_runtime.rs)、[Office](../src-tauri/src/office_mcp.rs)、[微信](../src-tauri/src/weixin.rs)、[宿主命令](../src-tauri/src/lib.rs)及[设置导航](../src/components/SettingsPanel.tsx)。
- 项目和交办的自动化用例见 [项目查询](../src-tauri/src/assistant/project_query.rs)、[附件交接](../src-tauri/src/assistant/handoff.rs)、[桌面确认](../src/components/__tests__/AssistantHandoff.test.tsx)、[群聊](../src/components/__tests__/ProjectConversation.test.tsx)与[团队任务](../src/components/__tests__/ProjectTaskWorkflow.test.tsx)。服务端对应 `test/project-conversation.test.ts`、`test/project-document-analysis.test.ts`。
- 本清单按源码核对。仍需专用账号和设备实测微信收发、换号或撤权后的拒绝、模型降级、组织执行与审核发布。未逐项完成所有界面的端到端验收。
