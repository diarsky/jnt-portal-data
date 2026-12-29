package db

import (
	"database/sql"
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"time"

	_ "modernc.org/sqlite"
)

const jmsGatewayBase = "https://jmsgw.jntexpress.id"

type FieldDef struct {
	Key         string `json:"key"`
	Label       string `json:"label"`
	Type        string `json:"type"` // "text", "textarea_list", "number"
	Default     string `json:"default"`
	Placeholder string `json:"placeholder"`
}

type TarikanConfig struct {
	ID              string            `json:"id"`
	Name            string            `json:"name"`
	Category        string            `json:"category"`
	Description     string            `json:"description"`
	Renderer        string            `json:"renderer"` // "auth_check", "jms_tracking", "monitoring_tiket", "universal"
	Method          string            `json:"method"`   // "GET", "POST"
	URL             string            `json:"url"`
	Headers         map[string]string `json:"headers"`
	PayloadTemplate any               `json:"payload_template"`
	Fields          []FieldDef        `json:"fields"`
	Protected       bool              `json:"protected"`
}

type TarikanLog struct {
	ID              int64  `json:"id"`
	TarikanID       string `json:"tarikan_id"`
	TarikanName     string `json:"tarikan_name"`
	Renderer        string `json:"renderer"`
	Method          string `json:"method"`
	URL             string `json:"url"`
	KeywordsSummary string `json:"keywords_summary"`
	RequestPayload  string `json:"request_payload"`
	HTTPStatus      int    `json:"http_status"`
	ElapsedMs       int64  `json:"elapsed_ms"`
	IsSuccess       bool   `json:"is_success"`
	ResponseJSON    string `json:"response_json,omitempty"`
	ActorTokenHint  string `json:"actor_token_hint"`
	CreatedAt       string `json:"created_at"`
}

type SQLiteStore struct {
	db  *sql.DB
	loc *time.Location
}

func NewSQLiteStore(dbPath string) (*SQLiteStore, error) {
	conn, err := openAndInitSQLite(dbPath)
	if err != nil {
		fallbackPath := filepath.Join(os.TempDir(), "gateway.db")
		conn, err = openAndInitSQLite(fallbackPath)
		if err != nil {
			return nil, err
		}
	}

	s := &SQLiteStore{
		db:  conn,
		loc: time.FixedZone("WIB", 7*3600),
	}

	if err := s.migrate(); err != nil {
		return nil, err
	}
	if err := s.ensureDefaultSeeds(); err != nil {
		return nil, err
	}
	return s, nil
}

func openAndInitSQLite(dbPath string) (*sql.DB, error) {
	if err := os.MkdirAll(filepath.Dir(dbPath), 0755); err != nil {
		return nil, err
	}
	dsn := dbPath + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)"
	conn, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	conn.SetMaxOpenConns(1)
	if err := conn.Ping(); err != nil {
		_ = conn.Close()
		return nil, err
	}
	return conn, nil
}

func (s *SQLiteStore) migrate() error {
	schema := `
	CREATE TABLE IF NOT EXISTS tarikan (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		category TEXT NOT NULL DEFAULT 'CUSTOM',
		description TEXT NOT NULL DEFAULT '',
		renderer TEXT NOT NULL DEFAULT 'universal',
		method TEXT NOT NULL DEFAULT 'POST',
		url TEXT NOT NULL,
		headers_json TEXT NOT NULL DEFAULT '{}',
		payload_template_json TEXT NOT NULL DEFAULT 'null',
		fields_json TEXT NOT NULL DEFAULT '[]',
		protected INTEGER NOT NULL DEFAULT 0,
		updated_at TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS tarikan_logs (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		tarikan_id TEXT NOT NULL,
		tarikan_name TEXT NOT NULL,
		renderer TEXT NOT NULL DEFAULT 'universal',
		method TEXT NOT NULL DEFAULT 'POST',
		url TEXT NOT NULL,
		keywords_summary TEXT NOT NULL DEFAULT '',
		request_payload TEXT NOT NULL DEFAULT '',
		http_status INTEGER NOT NULL DEFAULT 200,
		elapsed_ms INTEGER NOT NULL DEFAULT 0,
		is_success INTEGER NOT NULL DEFAULT 1,
		response_json TEXT NOT NULL,
		actor_token_hint TEXT NOT NULL DEFAULT '',
		created_at TEXT NOT NULL
	);

	CREATE INDEX IF NOT EXISTS idx_logs_created ON tarikan_logs(id DESC);
	CREATE INDEX IF NOT EXISTS idx_logs_tarikan ON tarikan_logs(tarikan_id);
	`
	_, err := s.db.Exec(schema)
	return err
}

func (s *SQLiteStore) nowWIB() string {
	return time.Now().In(s.loc).Format("2006-01-02 15:04:05") + " WIB"
}

func (s *SQLiteStore) ensureDefaultSeeds() error {
	for _, cfg := range defaultSeeds() {
		var exists int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM tarikan WHERE id = ?`, cfg.ID).Scan(&exists); err != nil {
			return err
		}
		if exists > 0 {
			continue
		}
		if err := s.upsertInternal(cfg, true); err != nil {
			return err
		}
	}
	return nil
}

// ================= CRUD TARIKAN =================

func (s *SQLiteStore) ListTarikan() ([]TarikanConfig, error) {
	rows, err := s.db.Query(`
		SELECT id, name, category, description, renderer, method, url,
		       headers_json, payload_template_json, fields_json, protected
		FROM tarikan
		ORDER BY protected DESC, rowid ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []TarikanConfig
	for rows.Next() {
		var cfg TarikanConfig
		var hJSON, pJSON, fJSON string
		var prot int
		if err := rows.Scan(
			&cfg.ID, &cfg.Name, &cfg.Category, &cfg.Description, &cfg.Renderer,
			&cfg.Method, &cfg.URL, &hJSON, &pJSON, &fJSON, &prot,
		); err != nil {
			return nil, err
		}
		cfg.Protected = prot == 1
		_ = json.Unmarshal([]byte(hJSON), &cfg.Headers)
		_ = json.Unmarshal([]byte(pJSON), &cfg.PayloadTemplate)
		_ = json.Unmarshal([]byte(fJSON), &cfg.Fields)
		if cfg.Headers == nil {
			cfg.Headers = map[string]string{}
		}
		if cfg.Fields == nil {
			cfg.Fields = []FieldDef{}
		}
		list = append(list, cfg)
	}
	return list, rows.Err()
}

func (s *SQLiteStore) UpsertTarikan(cfg TarikanConfig) error {
	if cfg.ID == "" || cfg.Name == "" || cfg.URL == "" {
		return errors.New("id, name, dan url wajib diisi")
	}
	if cfg.Method == "" {
		cfg.Method = "POST"
	}
	if cfg.Renderer == "" {
		cfg.Renderer = "universal"
	}
	return s.upsertInternal(cfg, false)
}

func (s *SQLiteStore) upsertInternal(cfg TarikanConfig, preserveProtected bool) error {
	hBytes, _ := json.Marshal(cfg.Headers)
	pBytes, _ := json.Marshal(cfg.PayloadTemplate)
	fBytes, _ := json.Marshal(cfg.Fields)

	protVal := 0
	if preserveProtected && cfg.Protected {
		protVal = 1
	}

	_, err := s.db.Exec(`
		INSERT INTO tarikan (
			id, name, category, description, renderer, method, url,
			headers_json, payload_template_json, fields_json, protected, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET
			name = excluded.name,
			category = excluded.category,
			description = excluded.description,
			renderer = excluded.renderer,
			method = excluded.method,
			url = excluded.url,
			headers_json = excluded.headers_json,
			payload_template_json = excluded.payload_template_json,
			fields_json = excluded.fields_json,
			updated_at = excluded.updated_at
	`, cfg.ID, cfg.Name, cfg.Category, cfg.Description, cfg.Renderer, cfg.Method, cfg.URL,
		string(hBytes), string(pBytes), string(fBytes), protVal, s.nowWIB())
	return err
}

func (s *SQLiteStore) DeleteTarikan(id string) error {
	var prot int
	err := s.db.QueryRow(`SELECT protected FROM tarikan WHERE id = ?`, id).Scan(&prot)
	if errors.Is(err, sql.ErrNoRows) {
		return errors.New("tarikan tidak ditemukan")
	}
	if err != nil {
		return err
	}
	if prot == 1 {
		return errors.New("tarikan bawaan sistem tidak dapat dihapus")
	}
	_, err = s.db.Exec(`DELETE FROM tarikan WHERE id = ?`, id)
	return err
}

func (s *SQLiteStore) ReplaceAllTarikan(items []TarikanConfig) error {
	tx, err := s.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if _, err := tx.Exec(`DELETE FROM tarikan`); err != nil {
		return err
	}

	stmt, err := tx.Prepare(`
		INSERT INTO tarikan (
			id, name, category, description, renderer, method, url,
			headers_json, payload_template_json, fields_json, protected, updated_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`)
	if err != nil {
		return err
	}
	defer stmt.Close()

	now := s.nowWIB()
	for _, cfg := range items {
		hBytes, _ := json.Marshal(cfg.Headers)
		pBytes, _ := json.Marshal(cfg.PayloadTemplate)
		fBytes, _ := json.Marshal(cfg.Fields)
		prot := 0
		if cfg.Protected {
			prot = 1
		}
		if _, err := stmt.Exec(
			cfg.ID, cfg.Name, cfg.Category, cfg.Description, cfg.Renderer, cfg.Method, cfg.URL,
			string(hBytes), string(pBytes), string(fBytes), prot, now,
		); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// ================= CRUD LOG HASIL TARIKAN =================

func (s *SQLiteStore) InsertLog(entry TarikanLog) (int64, error) {
	if entry.TarikanID == "" || entry.ResponseJSON == "" {
		return 0, errors.New("tarikan_id dan response_json wajib ada")
	}
	okInt := 0
	if entry.IsSuccess {
		okInt = 1
	}
	now := s.nowWIB()
	res, err := s.db.Exec(`
		INSERT INTO tarikan_logs (
			tarikan_id, tarikan_name, renderer, method, url,
			keywords_summary, request_payload, http_status, elapsed_ms,
			is_success, response_json, actor_token_hint, created_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, entry.TarikanID, entry.TarikanName, entry.Renderer, entry.Method, entry.URL,
		entry.KeywordsSummary, entry.RequestPayload, entry.HTTPStatus, entry.ElapsedMs,
		okInt, entry.ResponseJSON, entry.ActorTokenHint, now)
	if err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

func (s *SQLiteStore) ListLogs(limit int) ([]TarikanLog, error) {
	if limit <= 0 || limit > 1000 {
		limit = 300
	}
	rows, err := s.db.Query(`
		SELECT id, tarikan_id, tarikan_name, renderer, method, url,
		       keywords_summary, request_payload, http_status, elapsed_ms,
		       is_success, actor_token_hint, created_at
		FROM tarikan_logs
		ORDER BY id DESC
		LIMIT ?
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	logs := []TarikanLog{}
	for rows.Next() {
		var item TarikanLog
		var okInt int
		if err := rows.Scan(
			&item.ID, &item.TarikanID, &item.TarikanName, &item.Renderer, &item.Method, &item.URL,
			&item.KeywordsSummary, &item.RequestPayload, &item.HTTPStatus, &item.ElapsedMs,
			&okInt, &item.ActorTokenHint, &item.CreatedAt,
		); err != nil {
			return nil, err
		}
		item.IsSuccess = okInt == 1
		logs = append(logs, item)
	}
	return logs, rows.Err()
}

func (s *SQLiteStore) GetLogDetail(id int64) (*TarikanLog, error) {
	var item TarikanLog
	var okInt int
	err := s.db.QueryRow(`
		SELECT id, tarikan_id, tarikan_name, renderer, method, url,
		       keywords_summary, request_payload, http_status, elapsed_ms,
		       is_success, response_json, actor_token_hint, created_at
		FROM tarikan_logs
		WHERE id = ?
	`, id).Scan(
		&item.ID, &item.TarikanID, &item.TarikanName, &item.Renderer, &item.Method, &item.URL,
		&item.KeywordsSummary, &item.RequestPayload, &item.HTTPStatus, &item.ElapsedMs,
		&okInt, &item.ResponseJSON, &item.ActorTokenHint, &item.CreatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, errors.New("log tidak ditemukan")
	}
	if err != nil {
		return nil, err
	}
	item.IsSuccess = okInt == 1
	return &item, nil
}

func (s *SQLiteStore) DeleteLog(id int64) error {
	_, err := s.db.Exec(`DELETE FROM tarikan_logs WHERE id = ?`, id)
	return err
}

func (s *SQLiteStore) ClearAllLogs() error {
	_, err := s.db.Exec(`DELETE FROM tarikan_logs`)
	return err
}

func defaultSeeds() []TarikanConfig {
	return []TarikanConfig{
		{
			ID:          "check_authtoken",
			Name:        "Check AuthToken",
			Category:    "AUTH",
			Description: "Validasi keaktifan authtoken 32 karakter ke gateway JMS (/authn/checkToken).",
			Renderer:    "auth_check",
			Method:      "GET",
			URL:         jmsGatewayBase + "/authn/checkToken",
			Headers: map[string]string{
				"accept":    "application/json, text/plain, */*",
				"lang":      "ID",
				"langtype":  "ID",
				"routename": "checkToken",
				"timezone":  "GMT+0700",
			},
			PayloadTemplate: nil,
			Fields: []FieldDef{
				{
					Key:         "token",
					Label:       "AuthToken (32 Karakter)",
					Type:        "text",
					Default:     "",
					Placeholder: "Kosongkan untuk mengecek token sesi aktif, atau isi token lain...",
				},
			},
			Protected: true,
		},
		{
			ID:          "tracking_waybill",
			Name:        "Tracking Waybill (keywordList)",
			Category:    "POD TRACKING",
			Description: "Lacak alur scan, waktu upload, popup detail droppoint/sprinter, dan status TTD untuk banyak resi.",
			Renderer:    "jms_tracking",
			Method:      "POST",
			URL:         jmsGatewayBase + "/operatingplatform/podTrackingNew/inner/query/keywordList",
			Headers: map[string]string{
				"accept":         "application/json, text/plain, */*",
				"content-type":   "application/json;charset=UTF-8",
				"lang":           "ID",
				"langtype":       "ID",
				"routename":      "trackingExpress",
				"routernamelist": "%E6%93%8D%E4%BD%9C%E5%B9%B3%E5%8F%B0%3E%E5%BF%AB%E4%BB%B6%E6%9F%A5%E8%AF%A2%3E%E5%BF%AB%E4%BB%B6%E8%B7%9F%E8%B8%AA(New)",
				"timezone":       "GMT+0700",
			},
			PayloadTemplate: map[string]any{
				"keywordList":      "{{keywords}}",
				"trackingTypeEnum": "{{trackingTypeEnum}}",
				"countryId":        "{{countryId}}",
				"isAllPod":         1,
			},
			Fields: []FieldDef{
				{
					Key:         "keywords",
					Label:       "Nomor AWB / Waybill",
					Type:        "textarea_list",
					Default:     "",
					Placeholder: "JY2056098036",
				},
				{
					Key:         "trackingTypeEnum",
					Label:       "Tracking Type",
					Type:        "text",
					Default:     "WAYBILL",
					Placeholder: "WAYBILL",
				},
				{
					Key:         "countryId",
					Label:       "Country ID",
					Type:        "text",
					Default:     "1",
					Placeholder: "1",
				},
			},
			Protected: true,
		},
		{
			ID:          "monitoring_tiket",
			Name:        "Monitoring Tiket (workOrder/page)",
			Category:    "MONITORING",
			Description: "Monitoring Tiket workOrder/page dengan full pagination, default size 100, 99 field masking, filter kolom, badge status, dan countdown live.",
			Renderer:    "monitoring_tiket",
			Method:      "POST",
			URL:         jmsGatewayBase + "/servicequality/workOrder/page",
			Headers: map[string]string{
				"accept":         "application/json, text/plain, */*",
				"content-type":   "application/json;charset=UTF-8",
				"lang":           "ID",
				"langtype":       "ID",
				"routename":      "ordinaryOrder",
				"routernamelist": "%E6%9C%8D%E5%8A%A1%E8%B4%A8%E9%87%8F%3E%E5%AE%A2%E6%9C%8D%3E%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86%3E%E6%99%AE%E9%80%9A%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86",
				"timezone":       "GMT+0700",
			},
			PayloadTemplate: map[string]any{
				"current":                1,
				"size":                   "{{size}}",
				"otherType":              0,
				"orderNoList":            []any{},
				"timeType":               1,
				"searchTime":             []string{"{{startDate}} 00:00:00", "{{endDate}} 23:59:59"},
				"registrationStartTime":  "{{startDate}} 00:00:00",
				"registrationEndTime":    "{{endDate}} 23:59:59",
				"pickCustomerCode":       []any{},
				"orderSourceCodeList":    []any{},
				"orderSourceIncludeFlag": 1,
				"oderType":               1,
				"numberType":             1,
				"type":                   "1",
				"appealStatus":           []any{},
				"countryId":              "1",
			},
			Fields: []FieldDef{
				{
					Key:         "size",
					Label:       "Size per Halaman",
					Type:        "number",
					Default:     "100",
					Placeholder: "100",
				},
				{
					Key:         "startDate",
					Label:       "Tanggal Mulai",
					Type:        "text",
					Default:     "",
					Placeholder: "YYYY-MM-DD",
				},
				{
					Key:         "endDate",
					Label:       "Tanggal Selesai",
					Type:        "text",
					Default:     "",
					Placeholder: "YYYY-MM-DD",
				},
			},
			Protected: true,
		},
		{
			ID:          "monitoring_tiket_pending",
			Name:        "Monitoring Tiket Pending",
			Category:    "MONITORING",
			Description: "Monitoring Tiket khusus status Pending (statusList: [2]) dengan Filter Fixed OR untuk DP area Cilacap Timur & Agent.",
			Renderer:    "monitoring_tiket",
			Method:      "POST",
			URL:         jmsGatewayBase + "/servicequality/workOrder/page",
			Headers: map[string]string{
				"accept":         "application/json, text/plain, */*",
				"content-type":   "application/json;charset=UTF-8",
				"lang":           "ID",
				"langtype":       "ID",
				"routename":      "ordinaryOrder",
				"routernamelist": "%E6%9C%8D%E5%8A%A1%E8%B4%A8%E9%87%8F%3E%E5%AE%A2%E6%9C%8D%3E%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86%3E%E6%99%AE%E9%80%9A%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86",
				"timezone":       "GMT+0700",
			},
			PayloadTemplate: map[string]any{
				"current":                1,
				"size":                   "{{size}}",
				"statusList":             []int{2},
				"otherType":              0,
				"orderNoList":            []any{},
				"timeType":               1,
				"searchTime":             []string{"{{startDate}} 00:00:00", "{{endDate}} 23:59:59"},
				"registrationStartTime":  "{{startDate}} 00:00:00",
				"registrationEndTime":    "{{endDate}} 23:59:59",
				"pickCustomerCode":       []any{},
				"orderSourceCodeList":    []any{},
				"orderSourceIncludeFlag": 1,
				"oderType":               1,
				"numberType":             1,
				"type":                   "1",
				"appealStatus":           []any{},
				"countryId":              "1",
			},
			Fields: []FieldDef{
				{
					Key:         "size",
					Label:       "Size per Halaman",
					Type:        "number",
					Default:     "100",
					Placeholder: "100",
				},
				{
					Key:         "startDate",
					Label:       "Tanggal Mulai",
					Type:        "text",
					Default:     "",
					Placeholder: "YYYY-MM-DD",
				},
				{
					Key:         "endDate",
					Label:       "Tanggal Selesai",
					Type:        "text",
					Default:     "",
					Placeholder: "YYYY-MM-DD",
				},
			},
			Protected: true,
		},
	}
}
