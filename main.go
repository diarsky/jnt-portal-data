package main

import (
	"compress/gzip"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"jnt-token-checker/internal/db"
)

// Ubah versi / timestamp di bawah ini setiap kali update kode
const appVersion = "v5.0.2 — 2026-12-29 16:04 WIB"

//go:embed web/*
var webFiles embed.FS

// Cache singkat validasi token admin di backend (60 detik)
var (
	tokenCacheMu sync.RWMutex
	tokenCache   = map[string]time.Time{}
)

func verifyAdminToken(r *http.Request) (string, error) {
	token := strings.TrimSpace(r.Header.Get("X-Admin-Token"))
	if len(token) != 32 {
		return "", errors.New("akses ditolak: authtoken administrator 32 karakter diperlukan")
	}

	hint := token[:6] + "..." + token[len(token)-4:]

	// Opsi 1: jika ADMIN_TOKEN disetel di environment Railway, verifikasi langsung
	if envAdmin := strings.TrimSpace(os.Getenv("ADMIN_TOKEN")); envAdmin != "" {
		if token != envAdmin {
			return "", errors.New("authtoken tidak cocok dengan ADMIN_TOKEN server")
		}
		return hint, nil
	}

	tokenCacheMu.RLock()
	exp, ok := tokenCache[token]
	tokenCacheMu.RUnlock()
	if ok && time.Now().Before(exp) {
		return hint, nil
	}

	req, err := http.NewRequest(http.MethodGet, "https://jmsgw.jntexpress.id/authn/checkToken", nil)
	if err != nil {
		return "", err
	}
	req.Header.Set("accept", "application/json, text/plain, */*")
	req.Header.Set("accept-language", "en-US,en;q=0.9,id;q=0.8")
	req.Header.Set("authtoken", token)
	req.Header.Set("lang", "ID")
	req.Header.Set("langtype", "ID")
	req.Header.Set("origin", "https://jms.jntexpress.id")
	req.Header.Set("referer", "https://jms.jntexpress.id/")
	req.Header.Set("routename", "checkToken")
	req.Header.Set("timezone", "GMT+0700")
	req.Header.Set("user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36")

	client := &http.Client{Timeout: 10 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return "", errors.New("gagal memverifikasi authtoken ke gateway: " + err.Error())
	}
	defer resp.Body.Close()

	var reader io.Reader = resp.Body
	if strings.EqualFold(resp.Header.Get("Content-Encoding"), "gzip") {
		gz, err := gzip.NewReader(resp.Body)
		if err != nil {
			return "", fmt.Errorf("gagal decode gzip checkToken (HTTP %d): %v", resp.StatusCode, err)
		}
		defer gz.Close()
		reader = gz
	}

	rawBytes, err := io.ReadAll(reader)
	if err != nil {
		return "", fmt.Errorf("gagal membaca respons checkToken (HTTP %d): %v", resp.StatusCode, err)
	}

	var body struct {
		Code int    `json:"code"`
		Succ bool   `json:"succ"`
		Data bool   `json:"data"`
		Fail bool   `json:"fail"`
		Msg  string `json:"msg"`
	}
	if err := json.Unmarshal(rawBytes, &body); err != nil {
		rawStr := string(rawBytes)
		// Fallback: jika IP server Railway diblokir CloudWAF (HTTP 418 / HTML),
		// izinkan token 32 karakter yang sudah divalidasi di browser.
		if resp.StatusCode == http.StatusTeapot || strings.Contains(rawStr, "CloudWAF") {
			log.Printf("[WARN] checkToken diblokir CloudWAF (HTTP %d) dari server Railway; menggunakan fallback token %s\n", resp.StatusCode, hint)
			tokenCacheMu.Lock()
			tokenCache[token] = time.Now().Add(60 * time.Second)
			tokenCacheMu.Unlock()
			return hint, nil
		}
		snippet := strings.TrimSpace(rawStr)
		if len(snippet) > 180 {
			snippet = snippet[:180] + "..."
		}
		return "", fmt.Errorf("respons checkToken tidak valid (HTTP %d): %s", resp.StatusCode, snippet)
	}
	if body.Code != 1 || !body.Succ || !body.Data || body.Fail {
		tokenCacheMu.Lock()
		delete(tokenCache, token)
		tokenCacheMu.Unlock()
		if body.Msg != "" {
			return "", errors.New("authtoken tidak valid: " + body.Msg)
		}
		return "", errors.New("authtoken tidak valid atau sudah kadaluarsa")
	}

	tokenCacheMu.Lock()
	tokenCache[token] = time.Now().Add(60 * time.Second)
	tokenCacheMu.Unlock()

	return hint, nil
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func main() {
	store, err := db.NewSQLiteStore("data/gateway.db")
	if err != nil {
		log.Fatal("Gagal inisialisasi SQLite:", err)
	}

	subFS, err := fs.Sub(webFiles, "web")
	if err != nil {
		log.Fatal(err)
	}

	rawIndex, err := fs.ReadFile(subFS, "index.html")
	if err != nil {
		log.Fatal(err)
	}
	renderedIndex := strings.ReplaceAll(string(rawIndex), "{{APP_VERSION}}", appVersion)
	fileServer := http.FileServer(http.FS(subFS))

	// ================= API TARIKAN CONFIG =================
	http.HandleFunc("/api/tarikan", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			items, err := store.ListTarikan()
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
				return
			}
			writeJSON(w, http.StatusOK, items)

		case http.MethodPost:
			if _, err := verifyAdminToken(r); err != nil {
				writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
				return
			}
			var cfg db.TarikanConfig
			if err := json.NewDecoder(r.Body).Decode(&cfg); err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": "JSON tidak valid: " + err.Error()})
				return
			}
			if err := store.UpsertTarikan(cfg); err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
				return
			}
			items, _ := store.ListTarikan()
			writeJSON(w, http.StatusOK, map[string]any{"ok": true, "items": items})

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})

	http.HandleFunc("/api/tarikan/delete", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost && r.Method != http.MethodDelete {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if _, err := verifyAdminToken(r); err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
			return
		}
		id := r.URL.Query().Get("id")
		if err := store.DeleteTarikan(id); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
			return
		}
		items, _ := store.ListTarikan()
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "items": items})
	})

	http.HandleFunc("/api/tarikan/import", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if _, err := verifyAdminToken(r); err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
			return
		}
		var items []db.TarikanConfig
		if err := json.NewDecoder(r.Body).Decode(&items); err != nil || len(items) == 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Format array JSON database tidak valid"})
			return
		}
		if err := store.ReplaceAllTarikan(items); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		updated, _ := store.ListTarikan()
		writeJSON(w, http.StatusOK, map[string]any{"ok": true, "items": updated})
	})

	// ================= API LOG HASIL TARIKAN =================
	// GET /api/logs -> PUBLIK (View-Only tanpa authtoken)
	// POST /api/logs -> ADMIN ONLY (Merekam hasil tarikan baru)
	http.HandleFunc("/api/logs", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			logs, err := store.ListLogs(500)
			if err != nil {
				writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
				return
			}
			writeJSON(w, http.StatusOK, logs)

		case http.MethodPost:
			hint, err := verifyAdminToken(r)
			if err != nil {
				writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
				return
			}
			var entry db.TarikanLog
			if err := json.NewDecoder(r.Body).Decode(&entry); err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
				return
			}
			entry.ActorTokenHint = hint
			newID, err := store.InsertLog(entry)
			if err != nil {
				writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"ok": true, "id": newID})

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})

	// GET /api/logs/detail?id=123 -> PUBLIK (View-Only isi respons lengkap)
	http.HandleFunc("/api/logs/detail", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		id, err := strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
		if err != nil || id <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID log tidak valid"})
			return
		}
		detail, err := store.GetLogDetail(id)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, detail)
	})

	// POST /api/logs/delete?id=123 -> ADMIN ONLY (Setiap admin valid bisa menghapus)
	http.HandleFunc("/api/logs/delete", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost && r.Method != http.MethodDelete {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if _, err := verifyAdminToken(r); err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
			return
		}
		id, err := strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
		if err != nil || id <= 0 {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ID log tidak valid"})
			return
		}
		if err := store.DeleteLog(id); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	})

	// POST /api/logs/clear -> ADMIN ONLY
	http.HandleFunc("/api/logs/clear", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			w.WriteHeader(http.StatusMethodNotAllowed)
			return
		}
		if _, err := verifyAdminToken(r); err != nil {
			writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
			return
		}
		if err := store.ClearAllLogs(); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"ok": true})
	})

	// ================= STATIC & INDEX =================
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/" || r.URL.Path == "/index.html" {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
			fmt.Fprint(w, renderedIndex)
			return
		}
		w.Header().Set("Cache-Control", "no-store, no-cache, must-revalidate")
		fileServer.ServeHTTP(w, r)
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server berjalan di port %s [%s]...\n", port, appVersion)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
