[![Agent Workflow Lab · 打开在线实验台](cover.svg)](https://tonyyang3311-lab.github.io/agent-workflow-lab/)

# AI 工作流实验台

**[打开实验台 ↗](https://tonyyang3311-lab.github.io/agent-workflow-lab/)　·　[查看模型实测](MODEL.md)　·　[阅读工程笔记](NOTES.md)　·　[运行测试](test.cjs)**

一个导出节点卡住了，应该删掉哪条依赖？一次灰度发布的失败率只有 0.6%，为什么仍要暂停？在浏览器里改动输入，观察判断如何变化，再用同一组数据跑代码。

## 从一个问题开始

| 交互实验 | 动手试一下 | 核对结果 |
| :--- | :--- | :--- |
| [01　工作流检查 ↗](https://tonyyang3311-lab.github.io/agent-workflow-lab/#inspect) | 选择「修复回路」 | 可执行节点由 1 个变成 4 个。导出也恢复了 |
| [02　会议纪要 ↗](https://tonyyang3311-lab.github.io/agent-workflow-lab/#minutes) | 把第一句的「建议」改成「决定」 | 决定从 1 条变成 2 条，待办仍是 1 条 |
| [03　灰度评审 ↗](https://tonyyang3311-lab.github.io/agent-workflow-lab/#release) | 把 P95 从 310 ms 降到 220 ms | 失败率仍是 0.6%，结论变成可进入下一批 |

所有输入均为模拟数据。浏览器在本地执行规则，支持离线使用。网页不上传输入，也没有发布权限。

## 工具先判断，模型再解释

[查看三次本地推理记录 ↗](https://tonyyang3311-lab.github.io/agent-workflow-lab/#review)　/　[运行同一组样本](MODEL.md)

三个实验共用 [工具注册表](tools.js)。在灰度实验中，[本地调用器](review.cjs) 把指标、阈值和工具结论传给 Qwen3 4B，只保留返回的解释。模型超时或返回空内容时，原始规则结果仍然可用。线上页面展示已记录的三次输出，点击「载入实验台复算」可复核相应输入。

## 从代码看工程取舍

| 主题 | 实现 | 可以验证的细节 |
| :--- | :--- | :--- |
| 工作流与重构 | [JavaScript](tools.js) · [笔记](NOTES.md) | 识别循环成员、缺失引用，以及受阻的下游节点 |
| 本地模型 | [Node.js](review.cjs) · [实测](MODEL.md) | 模型解释与判断分开保存，网络异常时保留证据 |
| 并发记账 | [Java](Ledger.java) | 8 个线程提交 1,000 次相同通知，只入账 1 次，另一次异额请求被标记为冲突 |
| 调用链分析 | [Go](trace.go) | 合并重叠时段，算出 600 ms 的请求中有 140 ms 未被子调用覆盖 |

## 本地复现

直接打开 `index.html` 即可使用全部网页功能。也可在仓库根目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`，访问 <http://127.0.0.1:8080>。

```sh
node --test test.cjs     # 18 项回归测试，包含模拟模型故障
node review.cjs slow     # 不启动模型也能检查规则输出
java Ledger.java         # 校验入账次数、冲突与余额
go run trace.go          # 覆盖重叠、越界、嵌套与空区间
```

各命令可独立运行。推荐 Node.js 22、JDK 11+ 和 Go 1.21+。Java 示例只验证单进程互斥。Go 示例计算未覆盖的墙钟时间，其中可能包含等待。

---

[实验界面](index.html)　/　[交互逻辑](studio.js)　/　[回归用例](test.cjs)　/　[作者主页](https://github.com/tonyyang3311-lab)
