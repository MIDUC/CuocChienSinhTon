# GameQue

Game người que tiến hóa: mỗi người chơi nuôi các loài với bộ gene riêng trên lãnh thổ ô isometric.

```bash
pnpm install
pnpm test          # test công thức dùng chung
pnpm sim 1         # sinh một loài ngẫu nhiên, in chỉ số
pnpm dev:client    # http://localhost:5173
pnpm dev:server    # http://localhost:3000/health
docker compose up -d db
```

- Quy ước: [CLAUDE.md](CLAUDE.md)
- Kế hoạch: [docs/ke-hoach.md](docs/ke-hoach.md)
- Luật chơi và 1000 gene: `design/GameQue_QuyTac_Gene.xlsx`
