"""
Mock Hermes API Server - 本地测试用
模拟 Hermes API Server 的 OpenAI 兼容接口
"""
import json
import time
import os
import hashlib
from http.server import HTTPServer, BaseHTTPRequestHandler

API_SERVER_KEY = os.getenv("API_SERVER_KEY", "hermes-secret-key-change-me")
PORT = int(os.getenv("PORT", "8642"))


class MockHermesHandler(BaseHTTPRequestHandler):
    """模拟 Hermes API Server 的请求处理"""

    def _check_auth(self):
        """验证 Bearer Token"""
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer ") or auth[7:] != API_SERVER_KEY:
            self._send_json(401, {"error": "Unauthorized", "message": "Invalid API key"})
            return False
        return True

    def _send_json(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))

    def _read_body(self):
        length = int(self.headers.get("Content-Length", 0))
        return json.loads(self.rfile.read(length)) if length else {}

    def _extract_instruction(self, messages):
        """从 messages 中提取分析指令"""
        for msg in messages:
            if msg.get("role") == "user":
                return msg.get("content", "")
        return ""

    def _generate_mock_report(self, instruction):
        """生成模拟分析报告"""
        # 提取股票信息
        has_us = "美股" in instruction
        market = "美股" if has_us else "A股"

        # 尝试提取股票名称和代码
        stock_name = "未识别"
        stock_code = "未识别"

        import re
        name_match = re.search(r"的(.+?)[，,]", instruction)
        if name_match:
            stock_name = name_match.group(1).strip()

        code_match = re.search(r"股票代码是(.+?)[。，,]", instruction)
        if code_match:
            stock_code = code_match.group(1).strip()

        report_id = hashlib.md5(f"{stock_code}{time.time()}".encode()).hexdigest()[:8]

        return {
            "id": f"chatcmpl-{report_id}",
            "object": "chat.completion",
            "created": int(time.time()),
            "model": "hermes-agent",
            "choices": [
                {
                    "index": 0,
                    "message": {
                        "role": "assistant",
                        "content": f"""📊 **{market}分析报告**

**股票名称**: {stock_name}
**股票代码**: {stock_code}
**分析时间**: {time.strftime('%Y-%m-%d %H:%M:%S')}

---

### 一、基本面分析

1. **公司概况**: 该公司运营状况良好，主营业务稳定增长。
2. **财务数据**: 最新季度营收同比增长约15%，净利润率保持在合理水平。
3. **行业地位**: 在所属行业中处于领先地位，市场份额持续扩大。

### 二、技术面分析

1. **趋势判断**: 当前处于震荡上行通道，短期均线多头排列。
2. **关键支撑/阻力**: 
   - 支撑位: 近期低点附近
   - 阻力位: 前期高点附近
3. **成交量**: 近期成交量温和放大，资金关注度提升。

### 三、市场情绪

1. **机构评级**: 多数机构给予"买入"或"增持"评级。
2. **新闻舆情**: 近期正面消息偏多，市场关注度较高。

### 四、风险提示

1. 宏观经济波动风险
2. 行业政策变化风险
3. 公司经营不确定性风险

---

> ⚠️ 以上分析仅供参考，不构成投资建议。投资有风险，入市需谨慎。
> 📧 分析报告已发送至您的注册邮箱。

[模拟 Hermes 分析完成 - 报告编号: {report_id}]
"""
                    },
                    "finish_reason": "stop"
                }
            ],
            "usage": {
                "prompt_tokens": 150,
                "completion_tokens": 500,
                "total_tokens": 650
            }
        }

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path == "/v1/chat/completions":
            if not self._check_auth():
                return
            body = self._read_body()
            messages = body.get("messages", [])
            instruction = self._extract_instruction(messages)

            print(f"\n[Mock Hermes] 收到分析请求:")
            print(f"  Instruction: {instruction[:100]}...")
            print(f"  处理中...")

            # 模拟分析耗时（2-5 秒）
            delay = 2 + (hash(instruction) % 3)
            time.sleep(delay)

            report = self._generate_mock_report(instruction)
            print(f"  分析完成! 耗时: {delay}s, 报告ID: {report['id']}\n")

            self._send_json(200, report)
        else:
            self._send_json(404, {"error": "Not found"})

    def do_GET(self):
        if self.path == "/v1/models":
            if not self._check_auth():
                return
            self._send_json(200, {
                "object": "list",
                "data": [
                    {"id": "hermes-agent", "object": "model", "owned_by": "hermes"}
                ]
            })
        elif self.path == "/health":
            self._send_json(200, {"status": "ok", "service": "mock-hermes"})
        else:
            self._send_json(404, {"error": "Not found"})


def main():
    server = HTTPServer(("0.0.0.0", PORT), MockHermesHandler)
    print(f"\n{'='*50}")
    print(f"  Mock Hermes API Server 已启动")
    print(f"  监听端口: {PORT}")
    print(f"  API Key:  {API_SERVER_KEY}")
    print(f"  健康检查: http://localhost:{PORT}/health")
    print(f"{'='*50}\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nMock Hermes 已停止")
        server.shutdown()


if __name__ == "__main__":
    main()
