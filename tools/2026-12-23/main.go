// Scroll desktop launcher: serves the embedded Scroll reader on a fixed local
// port and opens it in the default browser. One build per Scroll (name/port set
// with -ldflags -X).
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"runtime"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed app
var appFS embed.FS

var (
	Name = "Plato Scroll"
	Port = "18518"
)

var lastHit atomic.Int64

func openBrowser(url string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
	case "darwin":
		cmd = exec.Command("open", url)
	default:
		cmd = exec.Command("xdg-open", url)
	}
	_ = cmd.Start()
}

var types = map[string]string{
	".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
	".css": "text/css; charset=utf-8", ".png": "image/png", ".webp": "image/webp", ".gz": "application/gzip", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
	".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".mp3": "audio/mpeg", ".woff2": "font/woff2",
}

func handler(sub fs.FS) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		lastHit.Store(time.Now().Unix())
		p := strings.TrimPrefix(path.Clean(r.URL.Path), "/")
		if p == "hv-ping" {
			w.Header().Set("Cache-Control", "no-store")
			fmt.Fprint(w, "plato-scroll 5.26s (326)")
			return
		}
		if p == "" || p == "." {
			p = "index.html"
		}
		data, err := fs.ReadFile(sub, p+".gz")
		gz := err == nil
		if !gz {
			data, err = fs.ReadFile(sub, p)
		}
		if err != nil {
			http.NotFound(w, r)
			return
		}
		if t, ok := types[path.Ext(p)]; ok {
			w.Header().Set("Content-Type", t)
		}
		w.Header().Set("Cache-Control", "no-cache")
		if gz {
			if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
				w.Header().Set("Content-Encoding", "gzip")
			} else {
				data = gunzip(data)
			}
		}
		w.Write(data)
	}
}

func main() {
	Name = strings.ReplaceAll(Name, "_", " ")
	url := "http://127.0.0.1:" + Port + "/"
	// Already running? Just open another window.
	c := http.Client{Timeout: 800 * time.Millisecond}
	if resp, err := c.Get(url + "hv-ping"); err == nil {
		resp.Body.Close()
		openBrowser(url)
		return
	}
	ln, err := net.Listen("tcp", "127.0.0.1:"+Port)
	if err != nil {
		fmt.Fprintln(os.Stderr, Name+": cannot listen on port "+Port+":", err)
		openBrowser(url)
		return
	}
	sub, _ := fs.Sub(appFS, "app")
	lastHit.Store(time.Now().Unix())
	go func() {
		time.Sleep(300 * time.Millisecond)
		openBrowser(url)
	}()
	// Quit after 3 idle hours; the reader keeps working offline in the browser.
	go func() {
		for {
			time.Sleep(time.Minute)
			if time.Now().Unix()-lastHit.Load() > 3*3600 {
				os.Exit(0)
			}
		}
	}()
	fmt.Println(Name + " is serving at " + url)
	http.Serve(ln, handler(sub))
}
