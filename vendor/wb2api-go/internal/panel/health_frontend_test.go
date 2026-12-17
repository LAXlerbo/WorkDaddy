package panel

import (
	"net/http/httptest"
	"os"
	"os/exec"
	"strings"
	"testing"

	"github.com/linguo2625469/workbuddy2api-panel/internal/pool"
)

// 账号健康检查按钮的接线守卫（2026-12-17）。
//
// 后端 POST /panel/api/accounts/{uid}/health 一直可用，但面板前端从没接入：
// 「接口在、按钮没有」这类缺口编译与既有前端测试都发现不了，只有人肉点开
// 账号页才知道。本文件钉住：
//  1. 账号行渲染出 data-a="health" 的「体检」按钮（带转义后的 uid），
//     点它委派到 openHealth(u) 而不是空转；
//  2. 弹层骨架元素齐备；「含真实对话」默认勾选、取消时请求 ?chat=0；
//  3. 行渲染与摘要文案（通过/失败/耗时/错误转义/只读标注/空列表兜底）真跑；
//  4. 端点契约：未带密钥 401、账号不存在 404，不出现 500 或 200 假绿。

func TestPanelHealthFrontendWired(t *testing.T) {
	html := panelIndexHTML(t)
	js := panelAppJS(t)

	for _, want := range []string{
		`id="healthVeil"`, `id="healthWho"`, `id="healthState"`,
		`id="healthTable"`, `id="healthBody"`, `id="healthChat"`,
		`id="btnHealthRetry"`, `id="btnHealthClose"`,
	} {
		if !strings.Contains(html, want) {
			t.Errorf("index.html 缺少健康检查弹层元素 %s", want)
		}
	}
	// 「含真实对话」默认勾选：三步齐全才是权威口径；取消后走只读探测。
	for _, line := range strings.Split(html, "\n") {
		if strings.Contains(line, `id="healthChat"`) && !strings.Contains(line, "checked") {
			t.Errorf(`id="healthChat" 默认未勾选（三步齐全才是权威口径）：%s`, strings.TrimSpace(line))
		}
	}

	renderStart := strings.Index(js, "function renderAccounts(list)")
	if renderStart < 0 {
		t.Fatal("app.js 找不到 renderAccounts")
	}
	renderEnd := strings.Index(js[renderStart+10:], "\nfunction ")
	if renderEnd < 0 {
		t.Fatal("app.js 找不到 renderAccounts 结束锚点")
	}
	render := js[renderStart : renderStart+10+renderEnd]
	healthBtnLine := ""
	for _, line := range strings.Split(render, "\n") {
		if strings.Contains(line, `data-a="health"`) {
			healthBtnLine = line
			break
		}
	}
	if healthBtnLine == "" {
		t.Error(`renderAccounts 未渲染 data-a="health" 按钮（账号行没有体检入口）`)
	} else if !strings.Contains(healthBtnLine, `data-u="`) || !strings.Contains(healthBtnLine, "esc(s.uid)") {
		t.Errorf("体检按钮缺少转义后的 data-u 账号参数：%s", strings.TrimSpace(healthBtnLine))
	}

	clickStart := strings.Index(js, "$('accBody').addEventListener('click'")
	if clickStart < 0 {
		t.Fatal("app.js 找不到 #accBody 点击委派")
	}
	click := js[clickStart:]
	if end := strings.Index(click, "$('btnCheckinAll')"); end > 0 {
		click = click[:end]
	}
	if !strings.Contains(click, "a === 'health'") || !strings.Contains(click, "openHealth(u)") {
		t.Error("#accBody 点击委派没有处理 data-a=health → openHealth(u)")
	}

	for _, fn := range []string{
		"function openHealth(uid)", "function closeHealth()", "async function loadHealth()",
		"function healthRowsHtml(steps)", "function healthSummaryText(d, chatRequested)",
		"function healthStepLabel(name)",
	} {
		if !strings.Contains(js, fn) {
			t.Errorf("app.js 缺少 %s", fn)
		}
	}

	// 请求端点：POST accounts/{uid}/health；取消勾选带 ?chat=0（只读，不消耗积分）。
	loadStart := strings.Index(js, "async function loadHealth()")
	if loadStart < 0 {
		t.Fatal("找不到 loadHealth")
	}
	loadEnd := strings.Index(js[loadStart+10:], "\n$('btnHealthClose')")
	if loadEnd < 0 {
		t.Fatal("找不到 loadHealth 结束锚点")
	}
	load := js[loadStart : loadStart+10+loadEnd]
	for _, want := range []string{"'/health'", "'?chat=0'", "healthChat", "{ method: 'POST' }", "healthRowsHtml(", "healthSummaryText("} {
		if !strings.Contains(load, want) {
			t.Errorf("loadHealth 缺少 %s", want)
		}
	}

	// 步骤详情含上游错误原文，渲染前必须转义（至少步骤名、耗时、详情三处 esc）。
	rowsStart := strings.Index(js, "function healthRowsHtml(steps)")
	if rowsStart < 0 {
		t.Fatal("找不到 healthRowsHtml")
	}
	rowsEnd := strings.Index(js[rowsStart+10:], "\nfunction healthSummaryText")
	if rowsEnd < 0 {
		t.Fatal("找不到 healthRowsHtml 结束锚点")
	}
	rows := js[rowsStart : rowsStart+10+rowsEnd]
	if strings.Count(rows, "esc(") < 3 {
		t.Error("healthRowsHtml 必须转义步骤名、耗时与详情（详情可能来自上游错误文本）")
	}
}

// TestAppJSHealthRowsFormatting 用 node 真跑行渲染与摘要文案。
func TestAppJSHealthRowsFormatting(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed; health rows test skipped")
	}
	script := `const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8');
const escStart = src.indexOf('function esc(');
const escEnd = src.indexOf('function ago(');
const start = src.indexOf('function healthStepLabel(');
const end = src.indexOf('function openHealth(');
if (escStart < 0 || escEnd < 0 || start < 0 || end < 0) throw new Error('health helpers not found');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src.slice(escStart, escEnd) + src.slice(start, end) +
  '\nthis.rows=healthRowsHtml; this.summary=healthSummaryText;', ctx);
const good = { healthy: true, steps: [
  { name: 'credits', ok: true, ms: 12, detail: 'total=100 remain=50' },
  { name: 'models', ok: true, ms: 34, detail: '5 个模型' },
  { name: 'chat', ok: true, ms: 850, detail: 'cn:auto' },
] };
const bad = { healthy: false, steps: [
  { name: 'credits', ok: false, ms: 5, error: '<img src=x onerror=alert(1)>' },
  { name: 'models', ok: true, ms: 10, detail: '2 个模型' },
] };
const readOnly = { healthy: true, steps: good.steps.slice(0, 2) };
const goodHtml = ctx.rows(good.steps);
const badHtml = ctx.rows(bad.steps);
process.stdout.write(JSON.stringify({
  goodSummary: ctx.summary(good, true),
  badSummary: ctx.summary(bad, true),
  readOnlySummary: ctx.summary(readOnly, false),
  goodPass: (goodHtml.match(/>通过<\/span>/g) || []).length,
  goodHasMs: goodHtml.includes('850 ms') && goodHtml.includes('cn:auto'),
  badHasFail: badHtml.includes('>失败</span>') && badHtml.includes('积分'),
  escaped: badHtml.includes('&lt;img src=x onerror=alert(1)&gt;') && !/<img/.test(badHtml),
  empty: ctx.rows([]).includes('没有检查步骤结果'),
  emptyNull: ctx.rows(null).includes('没有检查步骤结果'),
}));`
	f, err := os.CreateTemp(t.TempDir(), "health-rows-*.cjs")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := f.WriteString(script); err != nil {
		t.Fatal(err)
	}
	f.Close()
	out, err := exec.Command(node, f.Name(), "app.js").CombinedOutput()
	if err != nil {
		t.Fatalf("health rows node test failed: %v\n%s", err, out)
	}
	const want = `{"goodSummary":"健康：3 / 3 步通过","badSummary":"异常：1 / 2 步通过","readOnlySummary":"健康：2 / 2 步通过；已跳过真实对话（只读检查）","goodPass":3,"goodHasMs":true,"badHasFail":true,"escaped":true,"empty":true,"emptyNull":true}`
	if strings.TrimSpace(string(out)) != want {
		t.Fatalf("health rows=%s\nwant %s", strings.TrimSpace(string(out)), want)
	}
}

// TestPanelHealthEndpointMissingAccount 路由与账号缺失契约：
// 未带密钥 401；账号不存在 404 且 error=account not found（不是 500/200 假绿）。
func TestPanelHealthEndpointMissingAccount(t *testing.T) {
	p := New(Config{Version: "test", APIKey: "test-key", Pool: pool.New("")})

	req := httptest.NewRequest("POST", "/panel/api/accounts/nope/health", nil)
	rec := httptest.NewRecorder()
	p.ServeHTTP(rec, req)
	if rec.Code != 401 {
		t.Fatalf("未带密钥应 401，实际 %d", rec.Code)
	}

	req = httptest.NewRequest("POST", "/panel/api/accounts/nope/health", nil)
	req.Header.Set("Authorization", "Bearer test-key")
	rec = httptest.NewRecorder()
	p.ServeHTTP(rec, req)
	if rec.Code != 404 {
		t.Fatalf("不存在的账号应 404，实际 %d: %s", rec.Code, rec.Body.String())
	}
	if !strings.Contains(rec.Body.String(), "account not found") {
		t.Fatalf("404 响应缺少 account not found: %s", rec.Body.String())
	}
}
