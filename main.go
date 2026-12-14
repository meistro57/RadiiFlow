// filename: main.go
// RadiiFlow Estimator — optional single-binary shop server.
//
// The web app lives at the repo root (index.html, css/, js/, vendor/, fonts/)
// and works on its own from any static server (see serve.py). This server adds
// what a static server can't: shared bids and one shared parts/labor library for
// every estimator on the shop LAN, stored as plain JSON files. The server itself
// is FlowCore's (tools/flowcore/flowserver); this file only says what to serve.
//
//	go run .                      -> http://localhost:8092 (next free port if 8092 is busy)
//	go build -o radiiflow .       -> one file with the app embedded; copy it anywhere
//	radiiflow -addr :9000 -data D:\RadiiFlowData
//	radiiflow -dev                -> serve the app files from disk (edit JS without rebuilding)
package main

import (
	"embed"

	"github.com/meistro57/radiiflow/tools/flowcore/flowserver"
)

// Only the app's own files are embedded / served — never main.go, data/, tools/, .git, etc.
// CHANGELOG.md is here for the header version badge's changelog dialog.
//
//go:embed index.html css js vendor fonts CHANGELOG.md
var webFS embed.FS

const version = "0.0.1" // keep in step with js/version.js (test/version.test.mjs)

func main() {
	flowserver.Run(flowserver.App{
		Name:    "RadiiFlow Estimator",
		Slug:    "radiiflow",
		Version: version,
		Port:    8092,
		FS:      webFS,
		Roots:   []string{"index.html", "CHANGELOG.md", "css", "js", "vendor", "fonts"},
	})
}
