//go:build windows

package main

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// 启动失败提示需保留错误类别和日志位置，不引导用户提权。
func TestStartupFailureMessagesPreserveFailureCategory(t *testing.T) {
	for _, item := range []struct {
		code int
		text string
	}{
		{2, "客户端路径"}, {21, "另一安装目录"}, {22, "异常退出"},
		{23, "后台服务启动超时"}, {24, "安装文件"}, {25, "本地端口"},
		{14, "启动失败"}, {3, "调试端口"}, {exitFailure, "异常"}, {exitElevated, "兼容模式"},
		{exitAccessDenied, "权限"}, {exitIdentityMismatch, "身份"},
		{exitPreserveLifecycle, "保留"}, {99, "启动失败"},
	} {
		message := startupFailureMessage(item.code, `C:\Users\p\AppData\Roaming\WorkDaddy\native-launcher.log`)
		if !strings.Contains(message, item.text) || !strings.Contains(message, "native-launcher.log") {
			t.Fatalf("code %d lost category or log location: %s", item.code, message)
		}
		if strings.Contains(message, "管理员身份重试") || strings.Contains(message, "只保留一个") {
			t.Fatal("startup guidance must not request privilege escalation")
		}
	}
}

func TestFindMainWindowByPIDFailClosed(t *testing.T) {
	if h := findMainWindowByPID(99999999); h != 0 {
		t.Fatalf("bogus pid got window %v", h)
	}
	if h := findMainWindowByPID(uint32(os.Getpid())); h != 0 {
		t.Fatalf("self pid got window %v", h)
	}
}

func TestCloseMainWindowByPIDFailClosed(t *testing.T) {
	if closeMainWindowByPID(99999999) {
		t.Fatal("bogus pid must not receive WM_CLOSE")
	}
}

func TestGracefulCloseWorkBuddyProcessesFailClosed(t *testing.T) {
	if code := gracefulCloseWorkBuddyProcesses(`C:\nonexistent\WorkBuddy.exe`, nil); code != exitAccessDenied {
		t.Fatalf("empty matches expected exitAccessDenied, got %d", code)
	}
	matches := []processRecord{{PID: 99999999, Name: "WorkBuddy-app.exe", Path: `C:\nonexistent\WorkBuddy-app.exe`}}
	if code := gracefulCloseWorkBuddyProcesses(`C:\nonexistent\WorkBuddy-app.exe`, matches); code != exitAccessDenied {
		t.Fatalf("unmatched live window expected exitAccessDenied, got %d", code)
	}
}

func TestProcessNameDiffersRequiresPositiveMismatch(t *testing.T) {
	for _, test := range []struct {
		name string
		want bool
	}{
		{"svchost.exe", true},
		{"System", true},
		{"node.exe", false},
		{"NODE.EXE", false},
		{"", false},
	} {
		if got := processNameDiffers(test.name, `C:\WorkDaddy\scripts\runtime\node\node.exe`); got != test.want {
			t.Errorf("name %q: unrelated=%v, want %v", test.name, got, test.want)
		}
	}
	if processNameDiffers("node.exe", "") {
		t.Fatal("missing expected identity must stay fail-closed")
	}
}

func TestExactInspectionRejectsWrongPath(t *testing.T) {
	expectedPath := filepath.Join(t.TempDir(), filepath.Base(os.Args[0]))
	active, code, err := inspectExactProcess(os.Getpid(), expectedPath, "test")
	if active || code != exitIdentityMismatch || err == nil {
		t.Fatalf("wrong executable path accepted: active=%v code=%d err=%v", active, code, err)
	}
}
