# Cardstock demo (local)

```bash
cd web
npm install
npm run build
npm start
# in another shell
node scripts/record-demo.mjs
```

The recorder writes `videos/*.webm` and screenshots. Convert:

```bash
ffmpeg -i videos/<name>.webm -c:v libx264 -pix_fmt yuv420p -movflags +faststart videos/cardstock-demo.mp4
```

`NEXT_PUBLIC_DEMO_KEY` must be set in `.env.local` for the demo wallet button.