# Panduan Powers & Skills untuk Projek Buku

Semua powers yang terpasang di Kiro sudah dikonfigurasi dan siap digunakan di projek ini.

---

## Powers yang Terpasang (8)

### 1. 🎨 UI UX Pro Max
**Apa:** Intelligence desain UI/UX — 67 styles, 161 color palettes, 57 font pairings, 161 product types, 99 UX guidelines.

**Cara pakai:**
```
/ui-ux-pro-max Build a landing page for my SaaS product
```
Atau ketik `#ui-ux-pro-max` di chat untuk mengaktifkan manual steering.

**Design System Generator** (butuh Python 3):
```bash
python3 .kiro/skills/ui-ux-pro-max/scripts/search.py "beauty spa" --design-system -p "MyApp"
python3 .kiro/skills/ui-ux-pro-max/scripts/search.py "glassmorphism" --domain style
python3 .kiro/skills/ui-ux-pro-max/scripts/search.py "fintech" --design-system --persist -p "MyApp"
```

---

### 2. ⚡ Superpowers (Metodologi Development)
**Apa:** Metodologi development lengkap — brainstorming, TDD, debugging sistematis, code review, subagent-driven development.

**Cara pakai (ketik `#` di chat):**
| Steering | Kapan dipakai |
|----------|---------------|
| `#superpowers-brainstorming` | Sebelum mulai coding fitur baru |
| `#superpowers-tdd` | Saat implementasi fitur/bugfix |
| `#superpowers-debugging` | Saat menghadapi bug |

**Alur kerja dasar:**
1. `#superpowers-brainstorming` → desain dulu, baru kode
2. `#superpowers-tdd` → RED-GREEN-REFACTOR
3. `#superpowers-debugging` → root cause sebelum fix

---

### 3. 📋 Everything Kiro (Best Practices)
**Apa:** Steering rules production-ready — selalu aktif di setiap percakapan.

**Steering yang SELALU aktif (tidak perlu aktivasi):**
- `coding-style.md` — immutability, file size, error handling
- `security.md` — OWASP Top 10, secret management
- `testing.md` — TDD workflow, 80% coverage
- `git-workflow.md` — conventional commits, branching
- `performance.md` — lazy loading, N+1 prevention
- `patterns.md` — SOLID, composition, clean architecture
- `coding-best-practices.md` — TDD rules, property testing

**Steering CONDITIONAL (otomatis saat buka file):**
- `react-patterns.md` → aktif saat buka `*.jsx`, `*.tsx`
- `typescript-strict.md` → aktif saat buka `*.ts`, `*.tsx`
- `node-backend.md` → aktif saat buka file server/route/controller
- `python-patterns.md` → aktif saat buka `*.py`

**Steering MANUAL (ketik `#nama` di chat):**
| Command | Fungsi |
|---------|--------|
| `#tdd-workflow` | RED→GREEN→REFACTOR cycle lengkap |
| `#code-review` | Structured review CRITICAL→LOW |
| `#security-review` | OWASP audit lengkap |
| `#planning` | Implementation plan template |
| `#refactoring` | Safe refactoring patterns |
| `#e2e-testing` | Playwright + Page Object Model |

---

### 4. 🤖 Hooks Otomatis
Semua hook sudah aktif — berjalan otomatis tanpa perlu aktivasi.

| Hook | Trigger | Aksi |
|------|---------|------|
| **Security Check** | Sebelum write file | Scan secrets & dangerous patterns |
| **Validate API Changes** | Edit route/controller | Check breaking changes frontend |
| **Review Before Push** | Sebelum `git push` | Verify tests + secrets |
| **Lint on Save** | Simpan `.ts/.js` file | Auto-run ESLint |
| **Run Tests on Save** | Simpan `*.test.*` | Run related tests |
| **Commit Message** | Manual trigger | Generate conventional commit |
| **Post-Task Tests** | Selesai spec task | Run full test suite |

---

### 5. 🔬 Sample SpecShip
**Apa:** Spec-driven engineering workflow — RECON → PLAN → BUILD → VALIDATE → SHIP.

**Cara pakai:** Ketik request secara natural:
```
build me [fitur X]
plan this [ide Y]
validate [kode Z]
ship it
```

**Catatan:** Butuh superpowers skills terinstall sebagai companion.

---

### 6. 📚 Kiro (Spec-Driven Development Guide)
**Apa:** Panduan lengkap spec-driven development — Requirements → Design → Tasks.

**Cara pakai:** Power ini berisi dokumentasi dan panduan. Digunakan secara otomatis saat bekerja dengan spec di Kiro.

---

### 7. 🔧 Kiro-Config (AWS Well-Architected Scanner)
**Apa:** Scan dan validasi AWS account terhadap Well-Architected Framework.

**Cara pakai:** Butuh AWS credentials terlebih dahulu.
```
Run a well-architected scan
Scan my AWS account for best practices
```

---

### 8. 📖 Daniel Kreuzhofer Coding Best Practices
**Apa:** Standar coding tim — TDD, property-based testing, spec naming, diagram guidelines.

**Selalu aktif** via `coding-best-practices.md` steering file.

---

## Quick Start Workflow

### Mulai fitur baru:
1. Ketik `#superpowers-brainstorming` di chat
2. Jelaskan fitur yang ingin dibangun
3. Ikuti pertanyaan klarifikasi
4. Setujui design sebelum mulai kode
5. Gunakan `#superpowers-tdd` saat implementasi

### Review kode:
```
#code-review
```

### Debug bug:
```
#superpowers-debugging
```

### Buat UI:
```
/ui-ux-pro-max [deskripsi UI yang diinginkan]
```

### Security audit:
```
#security-review
```

---

## MCP Config

File: `.kiro/settings/mcp.json`

Server `fetch` sudah dikonfigurasi. Untuk tambah server lain (seperti `aws-docs`), edit file tersebut.

---

## Struktur File

```
.kiro/
├── steering/          # 22 steering rules
│   ├── (always)       # coding-style, security, testing, git-workflow, performance, patterns, coding-best-practices
│   ├── (fileMatch)    # react-patterns, typescript-strict, node-backend, python-patterns
│   └── (manual)       # tdd-workflow, code-review, security-review, planning, refactoring, e2e-testing,
│                      # ui-ux-pro-max, superpowers-brainstorming, superpowers-tdd, superpowers-debugging
├── hooks/             # 7 automated hooks
├── skills/            # UI UX Pro Max scripts & data
│   └── ui-ux-pro-max/
└── settings/
    └── mcp.json
```
