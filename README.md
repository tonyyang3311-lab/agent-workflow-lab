# Agent Workflow Lab

[打开在线实验台](https://tonyyang3311-lab.github.io/agent-workflow-lab/) · [重构笔记](NOTES.md) · [工具实现](tools.js) · [回归用例](test.cjs)

三个可嵌入 Agent 的工具，共用调用入口和结构化输出。页面只使用浏览器中的确定性规则，输入保留在当前页面内存中。演示使用合成数据，无需登录、安装依赖或提供 API 密钥。

| 实验 | 怎么试 | 观察结果 |
| --- | --- | --- |
| [工作流检查](https://tonyyang3311-lab.github.io/agent-workflow-lab/#inspect) | 将“回路阻塞了导出”改成“修复回路” | 可执行节点从 1 个变成 4 个，导出节点解除阻塞 |
| [会议纪要](https://tonyyang3311-lab.github.io/agent-workflow-lab/#minutes) | 把第一句的“建议”改成“决定” | 决定从 1 条变成 2 条，保留行号和原文 |
| [灰度评审](https://tonyyang3311-lab.github.io/agent-workflow-lab/#release) | 保持 2,000 个样本和 12 次失败，将 P95 从 310 调到 220 ms | 暂停放量变为可进入下一批。再把样本量降至 500，观察采样提示 |

## 运行与验证

下载代码后直接打开 `index.html`，或在仓库目录运行 `python3 -m http.server 8080 --bind 127.0.0.1`。页面不依赖外部字体、脚本和推理服务。

```sh
node --test test.cjs
java Ledger.java
go run trace.go
```

三个命令彼此独立。建议使用 Node.js 22、JDK 11 或更高版本、Go 1.21 或更高版本。

- [Java 并发回调](Ledger.java) 用 8 个线程提交同一笔模拟入账 1,000 次，再提交一笔金额冲突的通知。期望只记账 1 次。此示例只保证单进程内的互斥，不承诺跨实例一致性。
- [Go 调用链分析](trace.go) 验证重叠、嵌套、越界及空子区间。首组父请求长 600 ms，扣除并集后剩余 140 ms。
- [14 个 Node.js 测试](test.cjs) 覆盖环路、缺失引用、会议语义、阈值边界和未知工具。

这些独立示例只用于演示工程设计与取舍，不连接实际业务系统。
